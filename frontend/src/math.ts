export const keys = ["sm", "sma", "ladder"] as const;
export type Algorithm = (typeof keys)[number];
export const names: Record<Algorithm, string> = {
  sm: "Square-and-multiply",
  sma: "Square-and-multiply-always",
  ladder: "Montgomery ladder",
};
export const short = { sm: "S&M", sma: "S&MA", ladder: "Ladder" };
export const pseudocode = {
  sm: [
    "Initialize R ← 1 mod n",
    "R ← R² mod n",
    "If bit = 1: R ← R × base mod n",
  ],
  sma: [
    "Initialize R ← 1 mod n",
    "S ← R² mod n",
    "P ← S × base mod n",
    "R ← select(bit, P, S)",
  ],
  ladder: [
    "Initialize R₀ ← 1, R₁ ← base (mod n)",
    "Swap R₀ and R₁ if bit = 1",
    "R₁ ← R₀ × R₁ mod n",
    "R₀ ← R₀² mod n",
    "Swap back if bit = 1",
  ],
};
export const notes = {
  sm: "One square per bit. Each 1 adds a multiply, so the operation count depends on Hamming weight.",
  sma: "Every bit performs both arithmetic operations. A 0 discards the product. Masked selection also needs a machine-code check. Dummy operations motivate safe-error fault analysis.",
  ladder:
    "Both registers are useful. After each bit, R₀ = bᵖ and R₁ = bᵖ⁺¹ modulo n for the prefix p. The swap and arithmetic still need machine-code and timing checks.",
};
export type Step = {
  r0: bigint;
  r1: bigint;
  count: number;
  bit: number;
  line: number;
  title: string;
  equation: string;
  discarded?: boolean;
};
export function modpow(base: bigint, exponent: bigint, modulus: bigint) {
  let result = 1n % modulus;
  let power = base % modulus;
  for (let d = exponent; d > 0n; d >>= 1n) {
    if (d & 1n) result = (result * power) % modulus;
    power = (power * power) % modulus;
  }
  return result;
}

export function trace(
  algorithm: Algorithm,
  base: bigint,
  bits: string,
  n: bigint,
): Step[] {
  const b = base % n;
  let r0 = 1n % n,
    r1 = b,
    count = 0;
  const steps: Step[] = [];
  const put = (
    line: number,
    bit: number,
    title: string,
    equation = "",
    discarded = false,
  ) => steps.push({ r0, r1, count, bit, line, title, equation, discarded });
  put(
    0,
    -1,
    "Initialize the registers",
    "Process the exponent from left to right.",
  );
  for (const [i, char] of [...bits].entries()) {
    const one = char === "1";
    if (algorithm === "ladder") {
      if (one) [r0, r1] = [r1, r0];
      put(1, i, one ? "Swap the working registers" : "Keep the register order");
      let a = r0,
        c = r1;
      r1 = (a * c) % n;
      count++;
      put(2, i, "Multiply the registers", `${a} × ${c} mod ${n} = ${r1}`);
      a = r0;
      r0 = (a * a) % n;
      count++;
      put(3, i, "Square the first register", `${a}² mod ${n} = ${r0}`);
      if (one) [r0, r1] = [r1, r0];
      put(
        4,
        i,
        one ? "Swap back to restore register roles" : "Keep the register order",
      );
    } else {
      const old = r0;
      r0 = (old * old) % n;
      count++;
      put(1, i, "Square the accumulator", `${old}² mod ${n} = ${r0}`);
      const square = r0,
        product = (square * b) % n;
      if (algorithm === "sm") {
        if (one) {
          r0 = product;
          count++;
        }
        put(
          2,
          i,
          one ? "Multiply by the base" : "Skip the multiplication",
          one
            ? `${square} × ${b} mod ${n} = ${r0}`
            : "A 0 bit leaves the square in R.",
        );
      } else {
        r1 = product;
        count++;
        put(
          2,
          i,
          "Compute the candidate product",
          `${square} × ${b} mod ${n} = ${product}`,
        );
        if (one) r0 = product;
        put(
          3,
          i,
          one
            ? "Select the product"
            : "Select the square and discard the product",
          `R = ${r0}`,
          !one,
        );
      }
    }
  }
  return steps;
}
