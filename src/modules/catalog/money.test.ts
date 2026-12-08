import { describe, expect, it } from "vitest";

import { minorToDecimalString } from "./money";

describe("minorToDecimalString", () => {
  it("serializa importes exactos para datos estructurados sin usar float", () => {
    expect(minorToDecimalString("135075")).toBe("1350.75");
    expect(minorToDecimalString("199900")).toBe("1999.00");
    expect(minorToDecimalString("1")).toBe("0.01");
  });
});
