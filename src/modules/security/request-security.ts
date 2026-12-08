import { createHmac } from "node:crypto";
import { isIP } from "node:net";

function clientIpFromHeaders(headers: Headers) {
  const candidates = [
    headers.get("cf-connecting-ip"),
    headers.get("x-real-ip"),
    headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
  ];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const normalized = candidate.startsWith("[")
      ? candidate.slice(1, candidate.indexOf("]"))
      : candidate.replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/, "$1");
    if (isIP(normalized)) return normalized;
  }
  return "unknown";
}

function securityKey(scope: string, identity: string, secret: string) {
  return createHmac("sha256", secret).update(`${scope}\u0000${identity}`).digest("hex");
}

export { clientIpFromHeaders, securityKey };
