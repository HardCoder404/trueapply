import "server-only";

import { createCipheriv, createDecipheriv, createHash, createHmac } from "node:crypto";

// The talent pool is anonymous, so a candidate's address there must not be
// their user id, which public image addresses can carry. Each company gets
// its own sealed reference for the same person: AES-GCM over the id, bound to
// the company, with the nonce taken from both so links stay stable.
function key() {
  const secret = process.env.CLERK_SECRET_KEY || "local-development";
  return createHash("sha256").update(`trueapply-talent:${secret}`).digest();
}

function uuidBytes(id: string) {
  return Buffer.from(id.replace(/-/g, ""), "hex");
}

function uuidText(bytes: Buffer) {
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function talentRef(companyId: string, userId: string) {
  const k = key();
  const iv = createHmac("sha256", k)
    .update(`${companyId}:${userId}`)
    .digest()
    .subarray(0, 12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  cipher.setAAD(Buffer.from(companyId));
  const sealed = Buffer.concat([cipher.update(uuidBytes(userId)), cipher.final()]);
  return Buffer.concat([iv, sealed, cipher.getAuthTag()]).toString("base64url");
}

// The user id behind a reference, or null when it was not made for this
// company or was changed.
export function readTalentRef(companyId: string, ref: string) {
  try {
    const raw = Buffer.from(ref, "base64url");
    if (raw.length !== 44) return null;
    const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    decipher.setAAD(Buffer.from(companyId));
    decipher.setAuthTag(raw.subarray(28));
    return uuidText(
      Buffer.concat([decipher.update(raw.subarray(12, 28)), decipher.final()]),
    );
  } catch {
    return null;
  }
}
