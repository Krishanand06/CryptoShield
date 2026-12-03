import test from "node:test";
import assert from "node:assert/strict";
import { trace, modpow, keys } from "../src/math.ts";

test("three computed traces agree with direct powers and theoretical counts", () => {
  for (let b = 0n; b < 11n; b++)
    for (let d = 0n; d < 24n; d++)
      for (const n of [1n, 7n, 21n, 991n]) {
        const bits = d.toString(2).padStart(6, "0");
        const expected = b ** d % n;
        assert.equal(modpow(b, d, n), expected);
        for (const key of keys) {
          const steps = trace(key, b, bits, n);
          assert.equal(steps.at(-1).r0, expected);
          assert.equal(
            steps.at(-1).count,
            key === "sm"
              ? bits.length + bits.replaceAll("0", "").length
              : 2 * bits.length,
          );
          if (key === "ladder")
            for (let i = 1; i < steps.length; i += 4) {
              const p = BigInt("0b" + bits.slice(0, (i + 3) / 4));
              assert.equal(steps[i + 3].r0, b ** p % n);
              assert.equal(steps[i + 3].r1, b ** (p + 1n) % n);
            }
        }
      }
});
