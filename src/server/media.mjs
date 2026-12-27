// Where the student area's videos are kept, and the signed addresses a
// browser uses to send one in and to play one back. Plain JavaScript because
// the production server's wrapper (nodeListener.mjs) loads it without a build.
//
// Two stores, chosen by the environment:
// - a bucket (Railway Storage Buckets, or anything that speaks the S3 API):
//   VIDEO_BUCKET, VIDEO_BUCKET_ENDPOINT, VIDEO_BUCKET_ACCESS_KEY_ID and
//   VIDEO_BUCKET_SECRET_ACCESS_KEY. The browser uploads straight to the
//   bucket and plays straight from it, through addresses signed here that stop
//   working after a few hours. The video never passes through this server.
// - a folder on this machine (VIDEO_DIR): for development, tests and a
//   Railway volume. The same kind of signed address, served by this file.
// With neither set, video upload is off and posts are text only.
//
// Nothing here checks who is asking. The pages do that, and only then hand out
// a signed address (src/pages/api/students/video/[id].ts).
import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readdir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';

/** How long an upload address works. A phone on a slow connection needs a while. */
export const UPLOAD_TTL_SECONDS = 3 * 60 * 60;
/**
 * How long a playback address works. It is also how long a video can go on
 * playing for someone who has it open after its post was deleted, so it is kept
 * short: an hour (it was six). A student who leaves a video paused for longer
 * opens the page again.
 */
export const PLAYBACK_TTL_SECONDS = 60 * 60;

/** The video types accepted, and the file ending each is stored under. */
export const VIDEO_TYPES = {
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/x-m4v': 'm4v',
};
const TYPE_OF_EXTENSION = Object.fromEntries(Object.entries(VIDEO_TYPES).map(([type, ext]) => [ext, type]));

/** A storage key: videos/<uuid>.<ext>. Nothing else is ever read or written. */
export const KEY_PATTERN = /^videos\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp4|mov|webm|m4v)$/;

const env = (name) => {
  const value = process.env[name];
  return value && value.trim() !== '' ? value.trim() : undefined;
};

/**
 * The store in use. Railway's own variable names for a bucket are accepted as
 * well as ours, so "Add to service" in the bucket's Credentials tab is enough.
 * @returns {{ kind: 'bucket', bucket: string, endpoint: string, region: string, accessKeyId: string, secretAccessKey: string, pathStyle: boolean }
 *   | { kind: 'disk', dir: string } | { kind: 'none' }}
 */
export function mediaStore() {
  const bucket = env('VIDEO_BUCKET') ?? env('AWS_S3_BUCKET_NAME');
  const endpoint = env('VIDEO_BUCKET_ENDPOINT') ?? env('AWS_ENDPOINT_URL');
  const accessKeyId = env('VIDEO_BUCKET_ACCESS_KEY_ID') ?? env('AWS_ACCESS_KEY_ID');
  const secretAccessKey = env('VIDEO_BUCKET_SECRET_ACCESS_KEY') ?? env('AWS_SECRET_ACCESS_KEY');
  if (bucket && endpoint && accessKeyId && secretAccessKey) {
    return {
      kind: 'bucket',
      bucket,
      endpoint: endpoint.replace(/\/+$/, ''),
      region: env('VIDEO_BUCKET_REGION') ?? env('AWS_DEFAULT_REGION') ?? 'auto',
      accessKeyId,
      secretAccessKey,
      pathStyle: env('VIDEO_BUCKET_PATH_STYLE') === 'true',
    };
  }
  const dir = env('VIDEO_DIR');
  // The folder's addresses are signed with SESSION_SECRET; without it there is no store.
  if (dir && env('SESSION_SECRET')) return { kind: 'disk', dir: path.resolve(dir) };
  return { kind: 'none' };
}

/** The largest video accepted, in bytes (VIDEO_MAX_MB, 2048 MB unless set). */
export function maxVideoBytes() {
  const mb = Number(env('VIDEO_MAX_MB'));
  return (Number.isFinite(mb) && mb > 0 ? Math.min(mb, 5000) : 2048) * 1024 * 1024;
}

/* ---------------------------------------------------------------
   Bucket: AWS Signature Version 4, in the query string ("presigned").
---------------------------------------------------------------- */
const hmac = (key, text) => createHmac('sha256', key).update(text, 'utf8').digest();
const sha256Hex = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
// RFC 3986: everything but the unreserved characters is percent-encoded.
const encode = (text) => encodeURIComponent(text).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/**
 * A presigned address for one object.
 * @param {{ bucket: string, endpoint: string, region: string, accessKeyId: string, secretAccessKey: string, pathStyle?: boolean }} store
 * @param {'GET' | 'PUT' | 'HEAD' | 'DELETE'} method
 * @param {string} key
 * @param {number} expiresSeconds
 * @param {Date} [now]
 */
export function presign(store, method, key, expiresSeconds, now = new Date()) {
  const endpoint = new URL(store.endpoint);
  const host = store.pathStyle ? endpoint.host : `${store.bucket}.${endpoint.host}`;
  const objectPath = `${store.pathStyle ? `/${encode(store.bucket)}` : ''}/${key.split('/').map(encode).join('/')}`;
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, ''); // 20261225T101500Z
  const day = stamp.slice(0, 8);
  const scope = `${day}/${store.region}/s3/aws4_request`;
  const query = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', `${store.accessKeyId}/${scope}`],
    ['X-Amz-Date', stamp],
    ['X-Amz-Expires', String(expiresSeconds)],
    ['X-Amz-SignedHeaders', 'host'],
  ]
    .map(([name, value]) => `${encode(name)}=${encode(value)}`)
    .join('&');
  const request = [method, objectPath, query, `host:${host}\n`, 'host', 'UNSIGNED-PAYLOAD'].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', stamp, scope, sha256Hex(request)].join('\n');
  const signingKey = hmac(hmac(hmac(hmac(`AWS4${store.secretAccessKey}`, day), store.region), 's3'), 'aws4_request');
  const signature = hmac(signingKey, toSign).toString('hex');
  return `${endpoint.protocol}//${host}${objectPath}?${query}&X-Amz-Signature=${signature}`;
}

/**
 * A request to the bucket itself (not to one object), signed in its headers.
 * Used once, to tell the bucket which sites may upload to it.
 * @param {{ bucket: string, endpoint: string, region: string, accessKeyId: string, secretAccessKey: string, pathStyle?: boolean }} store
 * @param {string} method
 * @param {string} subresource e.g. 'cors'
 * @param {string} body
 * @param {Record<string, string>} [extraHeaders] signed along with the standard ones
 * @param {Date} [now]
 * @returns {{ url: string, headers: Record<string, string> }}
 */
export function signedBucketRequest(store, method, subresource, body = '', extraHeaders = {}, now = new Date()) {
  const endpoint = new URL(store.endpoint);
  const host = store.pathStyle ? endpoint.host : `${store.bucket}.${endpoint.host}`;
  const bucketPath = store.pathStyle ? `/${encode(store.bucket)}` : '/';
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const day = stamp.slice(0, 8);
  const scope = `${day}/${store.region}/s3/aws4_request`;
  const payloadHash = sha256Hex(body);
  const headers = { ...extraHeaders, host, 'x-amz-content-sha256': payloadHash, 'x-amz-date': stamp };
  const names = Object.keys(headers).map((name) => name.toLowerCase()).sort();
  const lower = Object.fromEntries(Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]));
  const request = [
    method,
    bucketPath,
    `${encode(subresource)}=`,
    names.map((name) => `${name}:${String(lower[name]).trim()}\n`).join(''),
    names.join(';'),
    payloadHash,
  ].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', stamp, scope, sha256Hex(request)].join('\n');
  const signingKey = hmac(hmac(hmac(hmac(`AWS4${store.secretAccessKey}`, day), store.region), 's3'), 'aws4_request');
  const signature = hmac(signingKey, toSign).toString('hex');
  const { host: _host, ...sent } = lower;
  return {
    url: `${endpoint.protocol}//${host}${bucketPath}?${encode(subresource)}`,
    headers: {
      ...sent,
      Authorization: `AWS4-HMAC-SHA256 Credential=${store.accessKeyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`,
    },
  };
}

const xmlEscape = (text) => text.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** The bucket's cross-origin rule: these sites' pages may PUT (upload) to it. */
export function corsRulesXml(origins) {
  return (
    '<CORSConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><CORSRule>' +
    origins.map((origin) => `<AllowedOrigin>${xmlEscape(origin)}</AllowedOrigin>`).join('') +
    '<AllowedMethod>PUT</AllowedMethod><AllowedHeader>*</AllowedHeader><MaxAgeSeconds>3600</MaxAgeSeconds>' +
    '</CORSRule></CORSConfiguration>'
  );
}

/** The origins a stored cross-origin rule names (read back from the bucket's own XML). */
export function originsInCorsXml(xml) {
  return [...xml.matchAll(/<AllowedOrigin>([^<]*)<\/AllowedOrigin>/g)].map((match) =>
    match[1].replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code))).replace(/&amp;/g, '&'),
  );
}

/** Asks the bucket what a browser on `origin` would ask before uploading: may I PUT here? */
async function uploadAllowed(store, origin) {
  const address = presign(store, 'PUT', 'videos/upload-check', 60).split('?')[0];
  const res = await fetch(address, {
    method: 'OPTIONS',
    headers: { Origin: origin, 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'content-type' },
    signal: AbortSignal.timeout(10_000),
  });
  await res.body?.cancel();
  const allowed = res.headers.get('access-control-allow-origin');
  return res.ok && (allowed === origin || allowed === '*');
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// The sites known to be allowed since this server started.
const allowedOrigins = new Set();

/**
 * A browser on our site uploads straight to the bucket, which is another
 * site to it: the bucket has to say that is allowed. Checked the first time
 * staff upload from an address (once per server start) and set when missing,
 * keeping any address already in the rule, so it follows the site from the
 * preview address to the real domain with nothing to set by hand. A new rule
 * takes the bucket a moment to apply, so this waits until the bucket answers
 * yes. A failure is logged and the upload is tried anyway.
 * @param {string[]} origins e.g. ['https://www.markramosacademy.com']
 */
export async function allowUploadsFrom(origins) {
  const store = mediaStore();
  if (store.kind !== 'bucket') return;
  const asked = origins.filter((origin) => /^https?:\/\/[^/\s<>]+$/.test(origin) && !allowedOrigins.has(origin));
  if (asked.length === 0) return;
  try {
    const missing = [];
    for (const origin of asked) {
      if (await uploadAllowed(store, origin)) allowedOrigins.add(origin);
      else missing.push(origin);
    }
    if (missing.length === 0) return;

    const current = signedBucketRequest(store, 'GET', 'cors');
    const existing = await fetch(current.url, { headers: current.headers, signal: AbortSignal.timeout(10_000) });
    const kept = existing.ok ? originsInCorsXml(await existing.text()) : [];
    const body = corsRulesXml([...new Set([...kept, ...allowedOrigins, ...missing])]);
    const { url, headers } = signedBucketRequest(store, 'PUT', 'cors', body, {
      'content-md5': createHash('md5').update(body, 'utf8').digest('base64'),
      'content-type': 'application/xml',
    });
    const res = await fetch(url, { method: 'PUT', headers, body, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`the video store answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
    for (let attempt = 0; attempt < 10; attempt++) {
      if (await uploadAllowed(store, missing[0])) {
        missing.forEach((origin) => allowedOrigins.add(origin));
        return;
      }
      await pause(1000);
    }
    throw new Error('the rule was accepted but is not in force yet');
  } catch (err) {
    console.error('[media] could not set the upload rule on the bucket:', err instanceof Error ? err.message : err);
  }
}

/* ---------------------------------------------------------------
   Folder: addresses on this site, /media/<key>?e=<expiry>&s=<signature>.
---------------------------------------------------------------- */
const LOCAL_PREFIX = '/media/';

function localSignature(method, key, expires, size) {
  const message = `mra-media.v1.${method}.${key}.${expires}.${size ?? ''}`;
  return createHmac('sha256', env('SESSION_SECRET') ?? '').update(message, 'utf8').digest('base64url');
}

/** A signed address on this site. An upload address is tied to the file's exact size. */
export function localUrl(method, key, expiresSeconds, size, now = Date.now()) {
  const expires = Math.floor(now / 1000) + expiresSeconds;
  const sized = size === undefined ? '' : `&n=${size}`;
  return `${LOCAL_PREFIX}${key}?e=${expires}${sized}&s=${localSignature(method, key, expires, size)}`;
}

/**
 * Checks a signed address. GET and HEAD share a signature.
 * @returns {{ key: string, size: number | undefined } | null}
 */
export function checkLocalUrl(method, url, now = Date.now()) {
  const parsed = new URL(url, 'http://local');
  if (!parsed.pathname.startsWith(LOCAL_PREFIX)) return null;
  const key = parsed.pathname.slice(LOCAL_PREFIX.length);
  if (!KEY_PATTERN.test(key) || !env('SESSION_SECRET')) return null;
  const expires = Number(parsed.searchParams.get('e'));
  if (!Number.isSafeInteger(expires) || expires * 1000 <= now) return null;
  const sizeParam = parsed.searchParams.get('n');
  const size = sizeParam === null ? undefined : Number(sizeParam);
  if (size !== undefined && (!Number.isSafeInteger(size) || size < 0)) return null;
  const expected = Buffer.from(localSignature(method === 'HEAD' ? 'GET' : method, key, expires, size));
  const given = Buffer.from(parsed.searchParams.get('s') ?? '');
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return { key, size };
}

/**
 * The part of a file a Range header asks for. Only the single-range forms
 * browsers send for video ("bytes=0-", "bytes=100-199", "bytes=-500").
 * @returns {{ start: number, end: number } | 'invalid' | null} null: no usable header, send the whole file.
 */
export function parseRange(header, size) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (match[1] === '' && match[2] === '')) return null;
  if (match[1] === '') {
    const tail = Number(match[2]);
    if (tail === 0) return 'invalid';
    return { start: Math.max(0, size - tail), end: size - 1 };
  }
  const start = Number(match[1]);
  const end = match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1);
  if (start >= size || start > end) return 'invalid';
  return { start, end };
}

const fileFor = (dir, key) => path.join(dir, ...key.split('/'));

function reply(res, status, text, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(text);
}

/**
 * Serves the folder store's signed addresses. Called by nodeListener.mjs (and
 * the dev server) for every request; answers true when it took the request.
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @returns {Promise<boolean>}
 */
export async function handleLocalMedia(req, res) {
  if (!(req.url ?? '').startsWith(LOCAL_PREFIX)) return false;
  const store = mediaStore();
  const method = req.method ?? 'GET';
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (store.kind !== 'disk') return reply(res, 404, 'Not found'), true;
  if (method !== 'GET' && method !== 'HEAD' && method !== 'PUT') {
    return reply(res, 405, 'Method not allowed', { Allow: 'GET, HEAD, PUT' }), true;
  }
  const signed = checkLocalUrl(method, req.url ?? '');
  if (!signed) return reply(res, 403, 'This link has expired or is not valid.'), true;
  const file = fileFor(store.dir, signed.key);

  if (method === 'PUT') {
    await receive(req, res, file, signed.size);
    return true;
  }

  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return reply(res, 404, 'Not found'), true;
  const range = parseRange(req.headers.range, info.size);
  const headers = {
    'Content-Type': TYPE_OF_EXTENSION[path.extname(file).slice(1)] ?? 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    // The address itself is the permission, and it expires: a browser may keep
    // what it has played, a shared cache may not.
    'Cache-Control': 'private, max-age=3600',
  };
  if (range === 'invalid') {
    return reply(res, 416, 'Range not satisfiable', { 'Content-Range': `bytes */${info.size}` }), true;
  }
  const start = range ? range.start : 0;
  const end = range ? range.end : info.size - 1;
  if (range) headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
  headers['Content-Length'] = String(info.size === 0 ? 0 : end - start + 1);
  res.writeHead(range ? 206 : 200, headers);
  if (method === 'HEAD' || info.size === 0) return res.end(), true;
  const stream = createReadStream(file, { start, end });
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
  return true;
}

/** Writes an upload to disk: exactly the signed number of bytes, or nothing. */
async function receive(req, res, file, size) {
  if (size === undefined || size > maxVideoBytes()) return reply(res, 403, 'This link is not valid.');
  if (Number(req.headers['content-length']) !== size) {
    return reply(res, 400, 'The file is not the size that was announced.');
  }
  // An address works for hours. Once its video has been accepted, the same
  // address must not put another one in its place.
  const taken = () => stat(file).then(() => true, () => false);
  if (await taken()) return reply(res, 409, 'This video has already arrived.');
  // A name of its own: a second try can start before the server has noticed
  // that the first connection is dead, and the two must not write to one file.
  const partial = `${file}.${randomUUID()}.part`;
  try {
    await mkdir(path.dirname(file), { recursive: true });
    await new Promise((resolve, reject) => {
      let received = 0;
      const out = createWriteStream(partial);
      req.on('data', (chunk) => {
        received += chunk.length;
        if (received > size) req.destroy(new Error('more bytes than announced'));
      });
      req.on('error', reject);
      req.on('aborted', () => reject(new Error('upload cut off')));
      out.on('error', reject);
      out.on('finish', () => (received === size ? resolve(undefined) : reject(new Error('upload cut off'))));
      req.pipe(out);
    });
    if (await taken()) {
      await rm(partial, { force: true });
      return reply(res, 409, 'This video has already arrived.');
    }
    await rename(partial, file);
    reply(res, 200, 'Saved');
  } catch (err) {
    await rm(partial, { force: true }).catch(() => {});
    console.warn(`[media] upload failed: ${err instanceof Error ? err.message : err}`);
    if (!res.headersSent) reply(res, 400, 'The upload did not finish.');
    else res.destroy();
  }
}

/* ---------------------------------------------------------------
   What the rest of the site calls.
---------------------------------------------------------------- */

/** True when videos can be uploaded. */
export const mediaEnabled = () => mediaStore().kind !== 'none';

/** Where the browser sends a new video's bytes (an HTTP PUT). */
export function uploadUrl(key, size) {
  const store = mediaStore();
  if (store.kind === 'bucket') return presign(store, 'PUT', key, UPLOAD_TTL_SECONDS);
  if (store.kind === 'disk') return localUrl('PUT', key, UPLOAD_TTL_SECONDS, size);
  throw new Error('Video storage is not set up');
}

/** Where a signed-in viewer's browser plays the video from. */
export function playbackUrl(key) {
  const store = mediaStore();
  if (store.kind === 'bucket') return presign(store, 'GET', key, PLAYBACK_TTL_SECONDS);
  if (store.kind === 'disk') return localUrl('GET', key, PLAYBACK_TTL_SECONDS);
  throw new Error('Video storage is not set up');
}

/** The stored size of a video in bytes, or null when it is not there. */
export async function storedSize(key) {
  const store = mediaStore();
  if (store.kind === 'disk') {
    const info = await stat(fileFor(store.dir, key)).catch(() => null);
    return info?.isFile() ? info.size : null;
  }
  if (store.kind === 'bucket') {
    const res = await fetch(presign(store, 'HEAD', key, 60), { method: 'HEAD', signal: AbortSignal.timeout(15_000) });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`The video store answered ${res.status}`);
    const length = Number(res.headers.get('content-length'));
    return Number.isFinite(length) ? length : null;
  }
  return null;
}

/**
 * Deletes a stored video. A video that is already gone is not an error; a
 * store that refuses, does not answer or is not set up (any more) is.
 */
export async function deleteStored(key) {
  const store = mediaStore();
  if (!KEY_PATTERN.test(key)) return;
  if (store.kind === 'disk') {
    const file = fileFor(store.dir, key);
    await rm(file, { force: true });
    // Pieces of uploads that were cut off by a restart.
    const names = await readdir(path.dirname(file)).catch(() => []);
    for (const name of names) {
      if (name.startsWith(`${path.basename(file)}.`) && name.endsWith('.part')) await rm(path.join(path.dirname(file), name), { force: true });
    }
  } else if (store.kind === 'bucket') {
    const res = await fetch(presign(store, 'DELETE', key, 60), { method: 'DELETE', signal: AbortSignal.timeout(15_000) });
    if (!res.ok && res.status !== 404) throw new Error(`The video store answered ${res.status}`);
  } else {
    throw new Error('Video storage is not set up');
  }
}
