import { Experiment, ResultView } from "./experiment";
import { useState } from "react";
import { keys, modpow, names, trace } from "./math";
import { fmt, type Dataset, type Status } from "./types";

export const initialExample = { base: "", exponent: "", modulus: "" };
export type Example = typeof initialExample;

export function exampleValues(example: Example) {
  if (!Object.values(example).every((value) => /^\d{1,20}$/.test(value))) return null;
  const b = BigInt(example.base), d = BigInt(example.exponent), n = BigInt(example.modulus);
  if (n < 1n || d > 0xffffffffn) return null;
  return { b, d, n, bits: d.toString(2) };
}

export function Formulation({ example, onExample, data, status, onData }: {
  example: Example;
  onExample: (example: Example) => void;
  data: Dataset | null;
  status: Status | null;
  onData: (dataset: Dataset) => void;
}) {
  const [draft, setDraft] = useState(example);
  const [message, setMessage] = useState("");
  const values = exampleValues(example);
  const { b, d, n, bits } = values ?? { b: 0n, d: 0n, n: 1n, bits: "" };
  const weight = [...bits].filter((bit) => bit === "1").length;
  const answer = String(modpow(b, d, n));
  const schedules = keys.map((key) => {
    const last = trace(key, b, bits, n).at(-1)!;
    return { key, result: String(last.r0), operations: last.count };
  });
  return <main className="work-area walkthrough" id="demo-main">
    <header className="walk-heading">
      <h1><span className="headline coral">Timing</span> <span className="headline violet">leakage.</span></h1>
      <p>Modular exponentiation: same result, different operation counts.</p>
    </header>

    <div className="demo-grid">
    <section className="walk-section math-panel" aria-labelledby="example-heading">
      <h2 id="example-heading">Modular exponentiation</h2>
      <form onSubmit={(event) => {
        event.preventDefault();
        if (!exampleValues(draft)) {
          setMessage("Use whole numbers, a modulus of at least 1, and an exponent from 0 to 4,294,967,295.");
          return;
        }
        onExample(draft);
        setMessage("");
      }}>
        <div className="form-grid walk-inputs">
          {(["base", "exponent", "modulus"] as const).map((field) =>
            <label key={field}>{field[0].toUpperCase() + field.slice(1)}
              <input inputMode="numeric" required maxLength={20} value={draft[field]} onChange={(event) => {
                setDraft({ ...draft, [field]: event.target.value });
                setMessage("");
              }} />
            </label>)}
        </div>
        <button className="btn ink" type="submit">Calculate and compare</button>
        <p className="form-message" role="status">{message}</p>
      </form>
      {values && <>
      <div className="calculation" aria-live="polite">
        <p><strong>{String(b)}<sup>{String(d)}</sup> mod {String(n)} = {answer}</strong></p>
        <p>Exponent in binary: <code>{bits}</code>. It has <b>{weight}</b> {weight === 1 ? "one" : "ones"} (its Hamming weight).</p>
      </div>
      <div className="table-scroll"><table>
        <thead><tr><th scope="col">Algorithm</th><th scope="col">Answer</th><th scope="col">Modular operations</th></tr></thead>
        <tbody>{schedules.map(({ key, result, operations }) =>
          <tr key={key}><th scope="row">{names[key]}</th><td>{result}</td><td>{operations}</td></tr>)}</tbody>
      </table></div>
      <a href="#studio" className="quiet-link">Step through this example</a>
      </>}
    </section>

      <Experiment status={status} onData={onData} />
    </div>
    {data && <div className="demo-evidence">
      <section className="walk-section" aria-labelledby="comparison-heading">
        <div className="result-head">
          <h2 id="comparison-heading">Measured comparison</h2>
          <div className="actions">
            <a className="btn paper" href="#validation">Inspect compiler output</a>
          </div>
        </div>
        <p className="provenance">{data.meta.cpu} · {data.meta.opt} · {data.rows.length.toLocaleString()} observations</p>
        <p>Class A: {data.meta.class_definitions[0]}. Class B: {data.meta.class_definitions[1]}.</p>
        <div className="table-scroll"><table>
          <thead><tr><th scope="col">Algorithm</th><th scope="col">Mean gap (B − A)</th><th scope="col">Welch t</th><th scope="col">Median overhead vs S&amp;M</th></tr></thead>
          <tbody>{data.results.map((row) => <tr key={row.algorithm}>
            <th scope="row">{names[row.algorithm]}</th>
            <td>{fmt(row.mean_delta)} ns</td><td>{fmt(row.t)}</td>
            <td>{row.overhead === null ? "—" : fmt(row.overhead) + "%"}</td>
          </tr>)}</tbody>
        </table></div>
      </section>
      <details className="results-panel"><summary>Charts and raw data</summary><ResultView data={data} /></details>
    </div>}
  </main>;
}
