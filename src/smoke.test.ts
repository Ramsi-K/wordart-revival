import { describe, expect, it } from "vitest";
import fc from "fast-check";

describe("test tooling", () => {
  it("vitest runs", () => expect(1 + 1).toBe(2));
  it("fast-check runs", () =>
    fc.assert(fc.property(fc.integer(), (n) => n + 0 === n)));
});
