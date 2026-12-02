import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { isAddress } from "./market";
import type { BriefSnapshot } from "./proof-brief";

const limit = 900;

function signature(payload: string) {
  const credential = process.env.SILICON_BRIEF_SECRET?.trim() || process.env.COINGECKO_API_KEY?.trim();
  if (!credential) return null;
  // Derive a separate purpose-specific key when using the provider credential as the seed.
  const signingKey = createHmac("sha256", credential).update("silicon:pool-proof:v1").digest();
  return createHmac("sha256", signingKey).update(payload).digest("base64url");
}

export function signProof(snapshot: BriefSnapshot) {
  const payload = Buffer.from(JSON.stringify(snapshot)).toString("base64url");
  if (payload.length > limit) return;
  const mac = signature(payload);
  return mac ? `${payload}.${mac}` : undefined;
}

export function verifyProof(value: string): BriefSnapshot | null {
  if (value.length > limit + 44 || !/^[\w-]+\.[\w-]{43}$/.test(value)) return null;
  const [payload, mac] = value.split(".");
  const expected = signature(payload);
  if (!expected || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as BriefSnapshot;
    return data.version === 1 && Number.isSafeInteger(data.checkedAt) && data.checkedAt > 0
      && typeof data.id === "string" && isAddress(data.id) && typeof data.address === "string" && isAddress(data.address) ? data : null;
  } catch {
    return null;
  }
}
