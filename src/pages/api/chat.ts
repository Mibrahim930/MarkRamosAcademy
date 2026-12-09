// Website chat assistant. JSON in, server-sent events out. Conversations are
// not stored and message text is never logged.
import Anthropic from '@anthropic-ai/sdk';
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { site } from '../../data/site';
import { isSameOrigin } from '../../server/auth';
import { formPayload, openSlots, validatePrefill } from '../../server/bookingForm';
import { describeChatError, isSpendLimitError, REFUSAL_REPLY, streamChatReply, type ChatTurn } from '../../server/chat';
import { config } from '../../server/config';
import type { Slot } from '../../server/types';
import { clientIp, RateLimiter } from '../../server/ratelimit';

export const prerender = false;

const MAX_BODY_BYTES = 64_000;
// The widget keeps 24 items and adds the new question.
const MAX_TURNS = 25;
const TURNS_SENT = 10;
// The widget caps what a visitor types at 1,000 characters and may put a
// short bracketed note about the booking form in front of it (see
// ChatWidget.astro), so a visitor turn can be a little longer than that.
const MAX_TYPED_CHARS = 1000;
const MAX_USER_CHARS = MAX_TYPED_CHARS + 300;
const MAX_ASSISTANT_CHARS = 4000;
const MAX_TOTAL_CHARS = 6000;
const HEARTBEAT_MS = 15_000;

// These counters live in process memory, so they reset whenever the service
// restarts or redeploys. They keep casual abuse and runaway scripts in check;
// the spend limit set on the Anthropic workspace is the hard backstop on cost.
const perIpShort = new RateLimiter(12, 5 * 60 * 1000);
const perIpDaily = new RateLimiter(60, 24 * 60 * 60 * 1000);
const siteDaily = new RateLimiter(300, 24 * 60 * 60 * 1000);
const SITE_KEY = 'site';

// After a spend cap is hit, answer "offline" for a while instead of calling
// the API again for every visitor message.
const SPEND_PAUSE_MS = 60 * 60 * 1000;
let pausedUntil = 0;

const contactLine = `call us on ${site.phone.display} or email ${site.email}`;

const json = (status: number, body: object, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });

const NO_FORM_REPLY = `Online booking is not available right now. Please call us on ${site.phone.display} and we will book you in.`;

const offline = (error: string) => json(503, { error, offline: true });

// Control characters other than tab and line feed, plus the Unicode line and
// paragraph separators. Carriage returns are folded into line feeds first.
const CONTROL_CHARS = /(?![\n\t])[\p{Cc}\p{Zl}\p{Zp}]/gu;
const clean = (s: string) => s.replace(/\r\n?/g, '\n').replace(CONTROL_CHARS, '').trim();

const requestSchema = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          content: z.string().transform(clean),
        }),
      )
      .min(1, 'That conversation could not be read.')
      .max(MAX_TURNS, 'This conversation is getting long. Please start a new one.'),
  })
  .superRefine(({ messages }, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    for (const [i, m] of messages.entries()) {
      if (m.role === 'user' && (m.content.length < 1 || m.content.length > MAX_USER_CHARS)) {
        return fail(`Please keep each message between 1 and ${MAX_TYPED_CHARS} characters.`);
      }
      if (m.role === 'assistant' && m.content.length > MAX_ASSISTANT_CHARS) {
        return fail('That conversation could not be read.');
      }
      if (m.role === 'assistant' && messages[i - 1]?.role === 'assistant') {
        return fail('That conversation could not be read.');
      }
    }
    if (messages.at(-1)!.role !== 'user') return fail('That conversation could not be read.');
  });

/**
 * What the model sees: the most recent turns that fit in MAX_TOTAL_CHARS,
 * always opening with a visitor message, and without empty assistant turns
 * (a reply that failed part way). Older turns are dropped rather than refused
 * so a long conversation keeps working while each request stays small.
 */
function turnsForModel(messages: ChatTurn[]): ChatTurn[] {
  const turns = messages.filter((m) => m.role === 'user' || m.content.length > 0).slice(-TURNS_SENT);
  let total = turns.reduce((sum, m) => sum + m.content.length, 0);
  while (turns.length > 1 && (total > MAX_TOTAL_CHARS || turns[0].role === 'assistant')) {
    total -= turns.shift()!.content.length;
  }
  return turns;
}

export const POST: APIRoute = async (context) => {
  const { request, url } = context;

  if (!config.chatEnabled || !config.anthropicApiKey) {
    return offline(`The assistant is offline right now. Please ${contactLine}.`);
  }
  if (!isSameOrigin(request, url)) {
    return json(403, { error: 'Please use the chat on our website.' });
  }

  if (!request.headers.get('content-type')?.includes('application/json')) {
    return json(400, { error: 'Please send your message from the chat on our website.' });
  }
  // Checked before the body is read so an oversized upload is never buffered.
  // Browsers always declare the length of a string body, and Node stops
  // reading at the declared length.
  const declared = request.headers.get('content-length');
  const length = declared === null ? NaN : Number(declared);
  if (!Number.isFinite(length) || length > MAX_BODY_BYTES) {
    return json(400, { error: 'This conversation is getting long. Please start a new one.' });
  }

  // Read lazily: Astro throws if the adapter cannot supply an address.
  const ip = clientIp(request, () => context.clientAddress);
  const now = Date.now();
  const wait = Math.max(perIpShort.retryAfter(ip, now), perIpDaily.retryAfter(ip, now));
  if (wait) {
    return json(
      429,
      { error: `You have sent a lot of messages in a short time. Please wait a little and try again, or ${contactLine}.` },
      { 'retry-after': String(wait) },
    );
  }
  if (now < pausedUntil || siteDaily.retryAfter(SITE_KEY, now)) {
    return offline(`The assistant has been busy today and is taking a break. Please ${contactLine}.`);
  }

  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) {
    return json(400, { error: 'This conversation is getting long. Please start a new one.' });
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json(400, { error: 'We could not read that message. Please refresh the page and try again.' });
  }
  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) {
    return json(400, { error: parsed.error.issues[0]?.message ?? 'That conversation could not be read.' });
  }
  const turns = turnsForModel(parsed.data.messages);

  // The open classes decide whether the booking tool is offered at all. A
  // database hiccup here must not take the chat down with it.
  let slots: Slot[] = [];
  try {
    slots = await openSlots();
  } catch (err) {
    console.error('[chat] could not read open classes:', err instanceof Error ? err.constructor.name : typeof err);
  }

  perIpShort.record(ip, now);
  perIpDaily.record(ip, now);
  siteDaily.record(SITE_KEY, now);

  const upstream = new AbortController();
  const abortUpstream = () => upstream.abort();
  request.signal.addEventListener('abort', abortUpstream, { once: true });

  const encoder = new TextEncoder();
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let closed = false;

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
        }
      };
      const send = (event: string, data: object) => write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

      // A comment line now gets the headers through the proxy, and one every
      // few seconds keeps an idle connection open while the model thinks.
      write(': connected\n\n');
      heartbeat = setInterval(() => write(': keep-alive\n\n'), HEARTBEAT_MS);

      let sentText = false;
      try {
        const reply = await streamChatReply(turns, slots, upstream.signal, (piece) => {
          sentText = true;
          send('delta', { text: piece });
        });
        let { stopReason } = reply;
        if (stopReason === 'refusal') {
          send('delta', { text: sentText ? `\n\n${REFUSAL_REPLY}` : REFUSAL_REPLY });
        }
        if (stopReason === 'tool_use') {
          // Re-read the classes: the reply may have taken a while, and a class
          // that has just passed the booking cut-off must not be offered.
          const now = new Date();
          let fresh: Slot[] = [];
          try {
            fresh = await openSlots(now);
          } catch (err) {
            console.error('[chat] could not read open classes:', err instanceof Error ? err.constructor.name : typeof err);
          }
          if (fresh.length) {
            send('form', formPayload(fresh, validatePrefill(reply.toolInput, fresh), now));
          } else {
            stopReason = 'end_turn';
            send('delta', { text: `${sentText ? '\n\n' : ''}${NO_FORM_REPLY}` });
          }
        }
        send('done', { stopReason });
      } catch (err) {
        if (isSpendLimitError(err)) pausedUntil = Date.now() + SPEND_PAUSE_MS;
        if (!(err instanceof Anthropic.APIUserAbortError) && !upstream.signal.aborted) {
          send('error', { message: describeChatError(err) });
        }
      } finally {
        clearInterval(heartbeat);
        request.signal.removeEventListener('abort', abortUpstream);
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // Already closed by the client going away.
          }
        }
      }
    },
    cancel() {
      closed = true;
      clearInterval(heartbeat);
      upstream.abort();
    },
  });

  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-store, no-transform',
      'x-accel-buffering': 'no',
      connection: 'keep-alive',
    },
  });
};
