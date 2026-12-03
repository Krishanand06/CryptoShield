import { useState } from "react";
import { Code2, Cpu, Download, FlaskConical } from "lucide-react";
import { keys, names, type Algorithm } from "./math";
import { download, get, fmt, type Status, type Dataset } from "./types";

type Assembly = {
  source: string;
  assembly: string;
  compiler: string;
  architecture: string;
  flags: string[];
};
type ToolResult = {
  state: string;
  output: string;
  compiler: string;
  opt: string;
};
export function Validation({
  status,
  data,
}: {
  status: Status | null;
  data: Dataset | null;
}) {
  const [tab, T] = useState("Compiler analysis"),
    [c, C] = useState(""),
    [opt, O] = useState("-O2"),
    [source, S] = useState("carry");
  const [asm, A] = useState<Assembly | null>(null),
    [highlight, H] = useState(true),
    [algorithm, G] = useState<Algorithm>("sm");
  const [outputs, U] = useState<Record<string, ToolResult>>({}),
    [busy, B] = useState(""),
    [error, E] = useState("");
  const cc = c || Object.keys(status?.compilers ?? {})[0] || "";
  const baseline = data?.results.find((r) => r.algorithm === "sm");
  async function compile() {
    E("");
    B("compiler");
    try {
      A(
        await get<Assembly>(
          "/api/assembly?" + new URLSearchParams({ compiler: cc, opt, source }),
        ),
      );
    } catch (e) {
      E(String(e));
    } finally {
      B("");
    }
  }
  function mark(line: string) {
    const mnemonic = line.trim().split(/\s+/)[0];
    if (
      /^(adc[sbwlq]?|sbb[bwlq]?|set[a-z]+|csel|csetm?|cmov[a-z]+|sltu|saltu)$/.test(
        mnemonic,
      )
    )
      return "carry";
    if (
      /^(b\.[a-z]+|cbn?z|tbn?z|j(?!mp)[a-z]+|bltu|bgeu|beq|bne|blt|bge)$/.test(
        mnemonic,
      )
    )
      return "branch";
    return "";
  }
  async function tool(id: string) {
    E("");
    B(id);
    try {
      const result = await get<ToolResult>("/api/tool", {
        tool: id,
        algorithm,
        compiler: cc,
        opt,
      });
      U({ ...outputs, [id]: result });
    } catch (e) {
      E(String(e));
    } finally {
      B("");
    }
  }
  return (
    <main id="main" className="work-area">
      <header className="section-heading">
        <p className="eyebrow">
          <Cpu size={17} /> VALIDATION LAB
        </p>
        <h1>Compiler and validation</h1>
        <p>
          Inspect the compiler output, validate execution properties, and
          compare platform evidence.
        </p>
      </header>
      <div className="tabs dark-tabs">
        {[
          "Compiler analysis",
          "Security tools",
          "Platforms",
          "Research findings",
        ].map((x) => (
          <button
            key={x}
            aria-pressed={x === tab}
            onClick={() => {
              T(x);
              E("");
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {["Compiler analysis", "Security tools"].includes(tab) && (
        <div className="card work-card">
          <div className="form-grid">
            <label>
              Compiler
              <select
                value={cc}
                onChange={(e) => C(e.target.value)}
                disabled={!!busy}
              >
                {!cc && <option value="">Unavailable</option>}
                {Object.keys(status?.compilers ?? {}).map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Optimization
              <select
                value={opt}
                onChange={(e) => O(e.target.value)}
                disabled={!!busy}
              >
                {["-O0", "-O2", "-O3"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            {tab === "Compiler analysis" ? (
              <label>
                C source
                <select
                  value={source}
                  onChange={(e) => S(e.target.value)}
                  disabled={!!busy}
                >
                  <option value="carry">64-bit addition / carry</option>
                  <option value="engine">Exponentiation kernels</option>
                </select>
              </label>
            ) : (
              <label>
                Algorithm
                <select
                  value={algorithm}
                  onChange={(e) => G(e.target.value as Algorithm)}
                  disabled={!!busy}
                >
                  {keys.map((x) => (
                    <option key={x} value={x}>
                      {names[x]}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {tab === "Compiler analysis" && (
            <button
              className="btn teal"
              disabled={!!busy || !cc}
              onClick={compile}
            >
              <Code2 size={17} /> {busy ? "Compiling…" : "Generate assembly"}
            </button>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {tab === "Compiler analysis" && (
            <>
              {asm && (
                <>
                  <p className="provenance">
                    {asm.compiler} · {asm.architecture} · {asm.flags.join(" ")}{" "}
                    · assembly evidence
                  </p>
                  <div className="data-actions">
                    <label>
                      <input
                        type="checkbox"
                        checked={highlight}
                        onChange={(e) => H(e.target.checked)}
                      />{" "}
                      Highlight candidate instructions
                    </label>
                    <button
                      className="btn paper"
                      onClick={() =>
                        download(
                          "cryptoshield-compiler.s",
                          asm.assembly,
                          "text/plain",
                        )
                      }
                    >
                      <Download size={16} /> Assembly
                    </button>
                  </div>
                  {highlight && (
                    <p className="muted">
                      Coral marks recognizable conditional branches. Teal marks
                      carry, comparison or select instructions. Follow the input
                      operands to reason about secret dependence.
                    </p>
                  )}
                  <div className="code-grid">
                    <div>
                      <h3>C source</h3>
                      <pre tabIndex={0}>{asm.source}</pre>
                    </div>
                    <div>
                      <h3>Generated assembly</h3>
                      <pre tabIndex={0}>
                        <code>
                          {asm.assembly.split("\n").map((line, i) => (
                            <span
                              key={i}
                              className={highlight ? mark(line) : ""}
                            >
                              {line}
                              {"\n"}
                            </span>
                          ))}
                        </code>
                      </pre>
                    </div>
                  </div>
                </>
              )}
              <div className="interpret">
                <h3>Cinal’s carry case</h3>
                <p>
                  The supplied paper studies Xtensa implementations where wide
                  arithmetic can use a conditional jump to propagate carry. The
                  local example compiles two ways to write 64-bit addition. A
                  direct native 64-bit add on this host tells us about this
                  build. Xtensa requires separate toolchain or board evidence.
                </p>
                <p>
                  Trace the operands feeding a conditional instruction. A branch
                  controlled by the public loop counter is expected. A branch
                  controlled by a secret-derived value deserves investigation.
                  Conditional selects and carry instructions can avoid a branch,
                  while timing can still depend on hardware behavior.
                </p>
              </div>
            </>
          )}
          {tab === "Security tools" && (
            <div className="tool-list">
              {[
                [
                  "dudect",
                  "dudect",
                  "Measures timing on supplied input classes using upstream statistical tests. The harness uses a fixed exponent versus random exponents.",
                  "On x86-64, place upstream src/dudect.h at native/vendor/dudect.h and restart the server.",
                ],
                [
                  "ctgrind",
                  "Valgrind / ctgrind method",
                  "Marks exponent bits undefined so Memcheck can report secret-derived branches or memory accesses during exercised paths.",
                  "On supported Linux or WSL, install Valgrind and its headers, then restart the server.",
                ],
                [
                  "binsec",
                  "Binsec / Rel",
                  "Compares symbolic executions at binary level under a modeled constant-time property. Coverage depends on the program model and exploration bounds.",
                  "Literature comparison only. This application does not invoke it.",
                ],
              ].map(([id, title, desc, setup]) => (
                <article key={id}>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                  <p className="muted">{setup}</p>
                  <span className="chip yellow">
                    {busy === id
                      ? "Running"
                      : (outputs[id]?.state ??
                        (id === "binsec"
                          ? "Literature only"
                          : status?.tools[id]
                            ? "Available · not run"
                            : "Unavailable on this host"))}
                  </span>
                  {status?.tools[id] && (
                    <button
                      className="btn paper"
                      disabled={!!busy || !cc}
                      onClick={() => tool(id)}
                    >
                      Run {title}
                    </button>
                  )}
                  {outputs[id] && (
                    <>
                      <p className="provenance">
                        {outputs[id].compiler} · {outputs[id].opt}
                      </p>
                      <pre tabIndex={0}>{outputs[id].output}</pre>
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
      {tab === "Platforms" && (
        <section className="card work-card">
          <h2>Platform evidence</h2>
          <p>
            This server runs on{" "}
            <strong>
              {status?.architecture ?? "an unconfirmed architecture"}
            </strong>
            . Compiler output and observed timings depend on instruction
            selection, CPU, OS, frequency and scheduler behavior.
          </p>
          {data && (
            <p className="interpret">
              Current dataset: <strong>{data.meta.source}</strong> ·{" "}
              {data.meta.cpu} · {data.meta.architecture} · {data.meta.os}.
            </p>
          )}
          <p>
            To compare a second physical CPU, run the same settings there,
            export JSON and import it in Experiment Lab. Record both datasets
            and compare matched compiler flags, classes and sessions. An
            assembly listing alone supplies no second-CPU timing measurements.
          </p>
          <a className="btn lavender" href="#formulation">
            <FlaskConical size={16} /> Return to live demo
          </a>
        </section>
      )}
      {tab === "Research findings" && (
        <section className="card work-card">
          <h2>From feedback to evidence</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Evidence to discuss</th>
                </tr>
              </thead>
              <tbody>
                {[
                  [
                    "Algorithm choice",
                    "Compare S&M, masked S&MA and the Montgomery powering ladder using identical arithmetic. Predict the schedule before collecting timings.",
                  ],
                  [
                    "Selection and faults",
                    "Inspect the compiled mask and swap. A discarded product motivates safe-error concerns. The ladder has no deliberate dummy product and still requires independent fault evaluation.",
                  ],
                  [
                    "Closer classes",
                    "Run HW 15 / 17 and equal-weight 16 / 16. Bit 30 differs in the latter, while both classes maintain weight 16. Compare these with the larger 8 / 24 contrast.",
                  ],
                  [
                    "Validation tools",
                    "Distinguish the lab’s single Welch statistic from upstream dudect, dynamic Memcheck taint tracking, and symbolic Binsec/Rel.",
                  ],
                  [
                    "Technical clarity",
                    "Report the timer, class generation, build flags, raw sample counts, effect sizes, uncertainty, and limitations in your own words.",
                  ],
                  [
                    "Platform transfer",
                    "Record which CPU produced each dataset. Repeat on another physical CPU when available.",
                  ],
                ].map(([k, v]) => (
                  <tr key={k}>
                    <th>{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data && (
            <>
              <h3>Current dataset · {data.meta.case}</h3>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Algorithm</th>
                      <th>Mean B − A</th>
                      <th>Welch t</th>
                      <th>Reduction in |mean difference|</th>
                      <th>Median overhead</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((r) => (
                      <tr key={r.algorithm}>
                        <th>{names[r.algorithm]}</th>
                        <td>{fmt(r.mean_delta)} ns</td>
                        <td>{fmt(r.t)}</td>
                        <td>
                          {baseline
                            ? fmt(
                                Math.abs(baseline.mean_delta) -
                                  Math.abs(r.mean_delta),
                              ) + " ns"
                            : "—"}
                        </td>
                        <td>
                          {r.overhead === null ? "—" : fmt(r.overhead) + "%"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <p className="interpret">
            A regular schedule is a testable mitigation. Compare timing evidence
            and overhead under matched conditions before making a claim about
            the trade-off. The difference between absolute mean shifts is
            descriptive. Compare independent runs before interpreting it as a
            repeatable mitigation effect.
          </p>
        </section>
      )}
    </main>
  );
}
