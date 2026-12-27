// The photo of a shop item. Staff choose a picture on /admin/shop-items/; their
// browser makes a small JPEG of it and sends that with the form, as text. It is
// kept in the item's row and shown to signed-in students and staff only
// (src/pages/api/students/shop-photo/[id].ts). The same way a video's still is
// kept (posterFromDataUrl in studentPosts.ts).

/** A photo is at most 80 KB: about 107 KB as text, inside the site's limit for a form (policy.mjs). */
export const SHOP_PHOTO_MAX_BYTES = 80 * 1024;

/**
 * A photo sent as a data URL ("data:image/jpeg;base64,..."), as bytes. Null
 * when it is missing, not a JPEG or too large: the item then has no photo.
 */
export function photoFromDataUrl(value: unknown): Buffer | null {
  if (typeof value !== 'string') return null;
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(value);
  if (!match) return null;
  const bytes = Buffer.from(match[1], 'base64');
  // Every JPEG starts FF D8 FF.
  if (bytes.length < 4 || bytes.length > SHOP_PHOTO_MAX_BYTES || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return null;
  return bytes;
}
