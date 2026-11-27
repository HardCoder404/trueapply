// What an uploaded cover image may be. The picker resizes it in the browser
// first, so anything outside these limits did not come through the picker.
export const coverTypes = ["image/jpeg", "image/png", "image/webp"] as const;
export const coverMaxBytes = 600_000;
// The size the picker draws the image to before sending it.
export const coverSize = { width: 1600, height: 400 };

const startsWith = (bytes: Uint8Array, signature: number[], at = 0) =>
  signature.every((byte, index) => bytes[at + index] === byte);

// The first bytes of a real JPEG, PNG or WebP file. The type a browser sends
// is only a claim.
function matchesType(type: string, bytes: Uint8Array) {
  if (type === "image/jpeg") return startsWith(bytes, [0xff, 0xd8, 0xff]);
  if (type === "image/png") return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47]);
  return (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  );
}

// Null when the upload is fine, otherwise what to tell the person.
export function checkCover(type: string, bytes: Uint8Array) {
  if (!coverTypes.some((allowed) => allowed === type))
    return "Use a JPEG, PNG or WebP image.";
  if (bytes.length > coverMaxBytes) return "That image is too large. Pick another one.";
  if (!matchesType(type, bytes)) return "That file is not an image we can read.";
  return null;
}

// The address carries the upload time: a new cover gets a new address, so the
// old one can be cached for good.
export function coverUrl(userId: string, updatedAt: Date | null | undefined) {
  return updatedAt ? `/api/cover/${userId}/${updatedAt.getTime()}` : null;
}
