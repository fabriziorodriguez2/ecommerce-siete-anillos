import { describe, expect, it } from "vitest";

import { clientIpFromHeaders, securityKey } from "./request-security";

describe("request security", () => {
  it("normaliza la primera IP válida del proxy y rechaza valores arbitrarios", () => {
    expect(clientIpFromHeaders(new Headers({ "x-forwarded-for": "203.0.113.8, 10.0.0.1" }))).toBe("203.0.113.8");
    expect(clientIpFromHeaders(new Headers({ "x-forwarded-for": "not-an-ip" }))).toBe("unknown");
  });

  it("separa claves por alcance sin persistir la identidad", () => {
    const secret = "a-secure-test-secret-with-at-least-32-characters";
    const first = securityKey("auth-ip", "203.0.113.8", secret);
    const second = securityKey("public-order", "203.0.113.8", secret);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(first).not.toBe(second);
    expect(first).not.toContain("203.0.113.8");
  });
});
