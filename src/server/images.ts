// Guard and cache for Astro's on-demand image endpoint (/_image).
//
// Pages render on the server, so photos are resized by sharp when first asked
// for. Left open, the endpoint resizes anything to any size and format on
// every request (a 4000 px AVIF took 12.5 s of CPU), and sharp shares Node's
// small thread pool with file reads, so a handful of such requests would stall
// the site for everyone. Two rules close that:
//
// 1. Only what the site itself emits is accepted: a photo from src/assets,
//    as WebP, at one of the widths the components ask for (or the photo's own
//    width, which Astro uses when the photo is narrower than the widest size
//    asked for), at the photo's own proportions, with no other options.
//    Everything else gets 400.
// 2. Each accepted variant is resized once and kept in memory. The set above
//    is small (about a dozen photos x a few widths, a few MB), so the cache
//    needs no eviction.
//
// When a component asks for a new width, add it to RENDER_WIDTHS. A refused
// request is logged as "[image] refused", so a missing width shows up in the
// log (and as a broken photo) the first time the page is opened.
import type { ImageMetadata } from 'astro';

/** Every width passed to <Image widths> or getImage() in src/components. */
export const RENDER_WIDTHS = [
  480, 800, 1200, // PhotoSlot
  720, // examples/VideoReveal poster
  1600, // examples/VideoHero poster (with 800)
] as const;

/** The only output format the site asks for. */
const FORMAT = 'webp';
const ALLOWED_PARAMS = new Set(['href', 'w', 'h', 'f']);

// Each photo's metadata, keyed by the URL Astro puts in `href`
// (/_astro/name.hash.jpg in a build; a /@fs/ path in dev).
const sources = new Map<string, ImageMetadata>(
  Object.values(
    import.meta.glob<ImageMetadata>('../assets/**/*.{jpg,jpeg,png,webp,avif}', { eager: true, import: 'default' }),
  ).map((image) => [image.src, image]),
);

/** Why a /_image URL is refused, or null when the site could have emitted it. */
export function refusal(params: URLSearchParams): string | null {
  for (const name of params.keys()) if (!ALLOWED_PARAMS.has(name)) return `unexpected parameter "${name}"`;
  const source = sources.get(params.get('href') ?? '');
  if (!source) return 'not a site photo';
  if (params.get('f') !== FORMAT) return `format must be ${FORMAT}`;

  const w = Number(params.get('w'));
  const widthOk = w === source.width || ((RENDER_WIDTHS as readonly number[]).includes(w) && w < source.width);
  if (!widthOk) return `width ${params.get('w')} is not one the site uses`;

  if (params.has('h')) {
    const h = Number(params.get('h'));
    // Astro rounds the height; allow one pixel either way.
    if (!(Math.abs(h - (w * source.height) / source.width) <= 1)) return 'height does not match the photo';
  }
  return null;
}

interface Cached {
  body: ArrayBuffer;
  headers: [string, string][];
}

const cache = new Map<string, Promise<Cached | null>>();

const fromCache = (kept: Cached) => new Response(kept.body, { status: 200, headers: kept.headers });

/**
 * Answers an accepted /_image request from memory, resizing it with `render`
 * the first time. Concurrent requests for the same variant share one resize.
 * A failed render is passed through and not kept, so it is retried next time.
 */
export async function cachedImage(key: string, render: () => Promise<Response>): Promise<Response> {
  const pending = cache.get(key);
  if (pending) {
    const kept = await pending;
    if (kept) return fromCache(kept);
  }
  const rendering = render();
  const entry = rendering
    .then(async (response) =>
      response.ok ? { body: await response.clone().arrayBuffer(), headers: [...response.headers.entries()] } : null,
    )
    .catch(() => null);
  cache.set(key, entry);
  const kept = await entry;
  if (kept) return fromCache(kept);
  if (cache.get(key) === entry) cache.delete(key);
  return rendering;
}
