import type { Example } from "./formulation";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Braces,
  RotateCcw,
} from "lucide-react";
import {
  keys,
  names,
  notes,
  pseudocode,
  trace,
  modpow,
  type Algorithm,
} from "./math";

const modes = [...keys, "compare"] as const;
export function Studio({ embedded = false, example }: { embedded?: boolean; example?: Example }) {
  const [base, B] = useState(example?.base ?? ""),
    [exponent, E] = useState(example?.exponent ?? ""),
    [modulus, M] = useState(example?.modulus ?? "");
  const [width, W] = useState("auto"),
    [mode, Mode] = useState<(typeof modes)[number]>("sm");
  const [cursor, C] = useState(0);
  const setup = useMemo(() => {
    if (![base, exponent, modulus].every((x) => /^\d{1,20}$/.test(x)))
      return null;
    const b = BigInt(base),
      d = BigInt(exponent),
      n = BigInt(modulus);
    const raw = d.toString(2);
    if (
      n === 0n ||
      raw.length > 32 ||
      (width !== "auto" && Number(width) < raw.length)
    )
      return null;
    const bits = raw.padStart(
      width === "auto" ? raw.length : Number(width),
      "0",
    );
    return {
      bits,
      expected: modpow(b, d, n),
      traces: {
        sm: trace("sm", b, bits, n),
        sma: trace("sma", b, bits, n),
        ladder: trace("ladder", b, bits, n),
      },
    };
  }, [base, exponent, modulus, width]);
  const max = setup
    ? mode === "compare"
      ? setup.bits.length
      : setup.traces[mode].length - 1
    : 0;
  const position = Math.min(max, cursor);
  function reset() { C(0); }
  const selected: Algorithm[] = mode === "compare" ? [...keys] : [mode];
  const roundSteps = { sm: 2, sma: 3, ladder: 4 };
  const bit = setup
    ? mode === "compare"
      ? position - 1
      : setup.traces[mode][position].bit
    : -1;
  const Container = embedded ? "section" : "main";
  return (
    <Container
      className={embedded ? "studio" : "work-area studio"}
      id={embedded ? undefined : "main"}
    >
      {!embedded && (
        <header className="section-heading">
          <p className="eyebrow">
            <Braces size={17} /> ALGORITHM STUDIO
          </p>
          <h1>Modular exponentiation trace</h1>
          <p>One modular exponentiation, three ways to compute it.</p>
        </header>
      )}
      <div className="card work-card">
        <div className="form-grid">
          <label>
            Base
            <input
              inputMode="numeric"
              value={base}
              onChange={(e) => {
                B(e.target.value);
                reset();
              }}
            />
          </label>
          <label>
            Exponent
            <input
              inputMode="numeric"
              value={exponent}
              onChange={(e) => {
                E(e.target.value);
                reset();
              }}
            />
          </label>
          <label>
            Modulus
            <input
              inputMode="numeric"
              value={modulus}
              onChange={(e) => {
                M(e.target.value);
                reset();
              }}
            />
          </label>
          <label>
            Bit width
            <select
              value={width}
              onChange={(e) => {
                W(e.target.value);
                reset();
              }}
            >
              <option value="auto">Natural width</option>
              {[4, 8, 16, 32].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="tabs" aria-label="Algorithm">
          {modes.map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => {
                Mode(m);
                reset();
              }}
            >
              {m === "compare" ? "Compare all" : names[m]}
            </button>
          ))}
        </div>
        {!setup ? (
          <p role="alert" className="error">
            Enter a base, an exponent that fits the selected width, and a positive modulus.
          </p>
        ) : (
          <>
            <div className="studio-status">
              <div>
                <p className="eyebrow">EXPONENT BITS</p>
                <div className="bits display">
                  {[...setup.bits].map((x, i) => (
                    <span
                      key={i}
                      aria-current={i === bit ? "step" : undefined}
                      className={i === bit ? "active" : i < bit ? "done" : ""}
                    >
                      {x}
                    </span>
                  ))}
                </div>
              </div>
              <div className="expected">
                Reference result <strong>{String(setup.expected)}</strong>
              </div>
            </div>
            <div
              className={`register-grid ${mode === "compare" ? "compare" : ""}`}
            >
              {selected.map((k) => {
                const step =
                  setup.traces[k][
                    mode === "compare" ? position * roundSteps[k] : position
                  ];
                return (
                  <article className="register-panel" key={k}>
                    <h3>{names[k]}</h3>
                    <div
                      className="registers"
                      key={`${k}-${position}`}
                    >
                      <span>
                        {k === "ladder" ? "R₀" : "R"} <b>{String(step.r0)}</b>
                      </span>
                      {k !== "sm" && (
                        <span>
                          {k === "ladder" ? "R₁" : "P"}{" "}
                          <b>
                            {k === "sma" && step.line < 2
                              ? "—"
                              : String(step.r1)}
                          </b>
                        </span>
                      )}
                      <span>
                        Modular ops <b>{step.count}</b>
                      </span>
                    </div>
                    <div
                      className={`equation ${step.discarded ? "coral" : "lavender"}`}
                      aria-live="polite"
                    >
                      <strong>{step.title}</strong>
                      <code>{step.equation}</code>
                      {position === max && (
                        <small>
                          {step.r0 === setup.expected
                            ? "✓ Matches independent reference"
                            : "Result mismatch"}
                        </small>
                      )}
                    </div>
                    <ol className="pseudocode">
                      {pseudocode[k].map((line, i) => (
                        <li
                          className={step.line === i ? "active" : ""}
                          key={line}
                        >
                          {line}
                        </li>
                      ))}
                    </ol>
                    <p className="muted">{notes[k]}</p>
                  </article>
                );
              })}
            </div>
            <div className="transport">
              <button
                className="btn paper icon"
                title="Reset"
                aria-label="Reset"
                onClick={reset}
              >
                <RotateCcw size={19} />
              </button>
              <button
                className="btn paper icon"
                title="Previous step"
                aria-label="Previous step"
                disabled={position === 0}
                onClick={() => C(position - 1)}
              >
                <ArrowLeft size={19} />
              </button>
              <button
                className="btn teal"
                disabled={position === max}
                onClick={() => C(position + 1)}
              >
                Next <ArrowRight size={18} />
              </button>
              <output>
                {mode === "compare" ? "Bit" : "Step"} {position} / {max}
              </output>
            </div>
          </>
        )}
      </div>
    </Container>
  );
}
