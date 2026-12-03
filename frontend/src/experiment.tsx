import { useEffect, useState } from "react";
import {
  Activity,
  Download,
  Upload,
} from "lucide-react";
import { Charts } from "./charts";
import { keys, names, short, type Algorithm } from "./math";
import {
  get,
  download,
  fmt,
  type Status,
  type Dataset,
  type Job,
} from "./types";

export function ResultView({ data }: { data: Dataset }) {
  const [active, S] = useState<Algorithm>(data.results[0].algorithm);
  const row =
    data.results.find((x) => x.algorithm === active) ?? data.results[0];
  const signal =
    row.t === null
      ? "Inconclusive · zero estimated variance"
      : Math.abs(row.t) >= 4.5
        ? "Screening signal detected"
        : "No signal above the screening threshold";
  const meta = data.meta;
  function csv() {
    const columns = [
      "algorithm",
      "session",
      "order",
      "group",
      "base",
      "exponent",
      "ns",
    ] as const;
    download(
      "cryptoshield-raw.csv",
      [...columns.slice(0, -1), "batch_elapsed_ns"].join(",") +
        "\n" +
        data.rows.map((r) => columns.map((k) => r[k]).join(",")).join("\n") +
        "\n",
      "text/csv",
    );
  }
  return (
    <section className="card work-card results">
      <div className="result-head">
        <div>
          <p className="eyebrow">
            <Activity size={16} /> {meta.source}
          </p>
          <h2>Timing evidence</h2>
        </div>
        <div className="actions">
          <button className="btn paper" onClick={csv}>
            <Download size={17} /> Raw CSV
          </button>
          <button
            className="btn paper"
            onClick={() =>
              download(
                "cryptoshield-dataset.json",
                JSON.stringify(data),
                "application/json",
              )
            }
          >
            <Download size={17} /> Dataset JSON
          </button>
        </div>
      </div>
      <p className="provenance">
        {meta.cpu} · {meta.opt}
      </p>
      <div className="tabs" aria-label="Result algorithm">
        {data.results.map((x) => (
          <button
            key={x.algorithm}
            aria-pressed={row.algorithm === x.algorithm}
            onClick={() => S(x.algorithm)}
          >
            {names[x.algorithm]}
          </button>
        ))}
      </div>
      <div className="result-explanation">
        <h3>{names[row.algorithm]}</h3>
        <p>Class A ({meta.class_definitions[0]}) averaged <b>{fmt(row.mean[0])} ns</b> per call. Class B ({meta.class_definitions[1]}) averaged <b>{fmt(row.mean[1])} ns</b>. The signed difference (B minus A) was <b>{fmt(row.mean_delta)} ns</b>.</p>
        <p><strong>{signal}.</strong> This is a statistical screen for the two classes on this run. Small timing gaps can still be present.</p>
      </div>
      <details className="secondary-panel"><summary>Graphs and statistical details</summary>
      <div className="metrics">
        <div className="lavender">
          <span>Welch t (B − A)</span>
          <strong>{fmt(row.t)}</strong>
        </div>
        <div className="teal">
          <span>Mean difference</span>
          <strong>{fmt(row.mean_delta)} ns</strong>
          <small>Absolute {fmt(Math.abs(row.mean_delta))} ns</small>
        </div>
        <div className="yellow">
          <span>Median difference</span>
          <strong>{fmt(row.median_delta)} ns</strong>
          <small>Absolute {fmt(Math.abs(row.median_delta))} ns</small>
        </div>
        <div className="paper">
          <span>Median overhead vs S&amp;M</span>
          <strong>
            {row.overhead === null ? "—" : `${fmt(row.overhead)}%`}
          </strong>
        </div>
      </div>
      <Charts row={row} labels={meta.class_definitions} />
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Class</th>
              <th>Observations</th>
              <th>Mean (ns)</th>
              <th>Median (ns)</th>
              <th>SD (ns)</th>
            </tr>
          </thead>
          <tbody>
            {meta.class_definitions.map((label, g) => (
              <tr key={label}>
                <th>
                  {g ? "B" : "A"} · {label}
                </th>
                <td>{fmt(row.n[g], 0)}</td>
                <td>{fmt(row.mean[g])}</td>
                <td>{fmt(row.median[g])}</td>
                <td>{fmt(row.sd[g])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="interpret">
        <strong>{signal}</strong>
        <p>
          Using |t| ≥ 4.5 as an exploratory flag. The statistic scales the
          observed difference in means by its estimated standard error. A small
          value leaves timing differences possible under other inputs or
          conditions.
        </p>
        <p>
          Approximate 95% interval for B − A:{" "}
          <b>
            {row.interval
              ? `[${fmt(row.interval[0])}, ${fmt(row.interval[1])}] ns`
              : "unavailable"}
          </b>
          . The Welch–Satterthwaite interval assumes independent observations.
          Scheduling, matched inputs and temporal dependence may change
          uncertainty.
        </p>
      </div>
      </details>
    </section>
  );
}

export function Experiment({
  status,
  onData,
}: {
  status: Status | null;
  onData: (d: Dataset) => void;
}) {
  const [samples, N] = useState(1000),
    [sessions, S] = useState(2),
    [seed, D] = useState(20261203);
  const [weightA, setWeightA] = useState("");
  const [weightB, setWeightB] = useState("");
  const [compiler, C] = useState(""),
    [opt, O] = useState("-O2"),
    [algorithms, A] = useState<Algorithm[]>([...keys]);
  const [job, J] = useState(""),
    [progress, P] = useState<Job | null>(null),
    [error, E] = useState(""),
    [loading, L] = useState(false);
  const cc = compiler || Object.keys(status?.compilers ?? {})[0] || "";
  const total = 2 * samples * sessions * algorithms.length;
  useEffect(() => {
    if (!job) return;
    let cancelled = false,
      timer = 0;
    async function poll() {
      try {
        const state = await get<Job>("/api/jobs/" + job);
        if (cancelled) return;
        P(state);
        if (state.state === "running") {
          timer = window.setTimeout(poll, 250);
          return;
        }
        if (state.state === "failed")
          throw Error(state.error || "Native run failed.");
        const result = await get<Dataset>("/api/data/" + job);
        if (!cancelled) {
          onData(result);
          J("");
          L(false);
        }
      } catch (e) {
        if (!cancelled) {
          E(String(e));
          J("");
          L(false);
        }
      }
    }
    void poll();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [job, onData]);
  async function run() {
    E("");
    const caseName = `${Number(weightA)}/${Number(weightB)}`;
    if (Number(weightA) === Number(weightB) && caseName !== "16/16") {
      E("Enter different weights, or enter 16 and 16 for the equal-weight test.");
      return;
    }
    L(true);
    P({ state: "running", stage: "Submitting experiment", done: 0 });
    try {
      J(
        (
          await get<{ job: string }>("/api/run", {
            case: caseName,
            count: samples,
            sessions,
            seed,
            compiler: cc,
            opt,
            algorithms,
          })
        ).job,
      );
    } catch (e) {
      E(String(e));
      L(false);
      P(null);
    }
  }
  async function upload(file?: File) {
    if (!file) return;
    E("");
    L(true);
    P(null);
    try {
      if (file.size > 48_000_000)
        throw Error("Choose a JSON dataset under 48 MB.");
      onData(await get<Dataset>("/api/import", JSON.parse(await file.text())));
    } catch (e) {
      E(String(e));
    } finally {
      L(false);
    }
  }
  return (
    <section className="walk-section experiment-setup" aria-labelledby="benchmark-title">
        <h2 id="benchmark-title">Native timing comparison</h2>
        <p>Choose two groups by the number of 1 bits in their exponents.</p>
        <form
          onInvalidCapture={(e) => {
            if (e.target instanceof HTMLElement) {
              const panel = e.target.closest("details");
              if (panel) panel.open = true;
            }
          }}
          onSubmit={(e) => {
            e.preventDefault();
            void run();
          }}
        >
          <fieldset disabled={loading}>
            <div className="form-grid experiment-fields basic-fields">
              <label>Group A number of 1 bits<input type="number" min="1" max="32" step="1" required value={weightA} onChange={(event) => setWeightA(event.target.value)} /></label>
              <label>Group B number of 1 bits<input type="number" min="1" max="32" step="1" required value={weightB} onChange={(event) => setWeightB(event.target.value)} /></label>
              <label>
                Samples per group
                <input
                  type="number"
                  min="100"
                  max="10000"
                  required
                  value={samples || ""}
                  onChange={(e) => N(Number(e.target.value))}
                />
              </label>
              <label>
                Sessions
                <input
                  type="number"
                  min="1"
                  max="5"
                  required
                  value={sessions || ""}
                  onChange={(e) => S(Number(e.target.value))}
                />
              </label>
            </div>
            {weightA === "16" && weightB === "16" && <p>Equal weight: group A has bit 30 clear, group B has it set.</p>}
            <details className="secondary-panel">
              <summary>Advanced settings</summary>
              <div className="form-grid experiment-fields">
                <label>Random seed<input type="number" min="0" max="4294967295" required value={seed} onChange={(e) => D(Number(e.target.value))} /></label>
                <label>Compiler<select value={cc} onChange={(e) => C(e.target.value)}>
                  {!cc && <option value="">Unavailable</option>}
                  {Object.keys(status?.compilers ?? {}).map((c) => <option key={c}>{c}</option>)}
                </select></label>
                <label>Optimization<select value={opt} onChange={(e) => O(e.target.value)}>
                  {["-O0", "-O2", "-O3"].map((o) => <option key={o}>{o}</option>)}
                </select></label>
              </div>
              <div className="check-row">{keys.map((k) => <label key={k}>
                <input type="checkbox" checked={algorithms.includes(k)} onChange={(e) => A(e.target.checked ? [...algorithms, k] : algorithms.filter((x) => x !== k))} />
                {short[k]}
              </label>)}</div>
            </details>
            <p>
              {total.toLocaleString()} timed observations planned. Both groups use the same public bases and fixed modulus.
            </p>
            <button className="btn teal" disabled={!cc || !algorithms.length}>
              <Activity size={18} /> Run native experiment
            </button>
          </fieldset>
        </form>
        <div className="data-actions">
          <label className={`btn paper file ${loading ? "disabled" : ""}`}>
            <Upload size={17} /> Import dataset
            <input
              aria-label="Import dataset"
              type="file"
              accept=".json,application/json"
              disabled={loading}
              onChange={(e) => {
                void upload(e.target.files?.[0]);
                e.currentTarget.value = "";
              }}
            />
          </label>
        </div>
        {progress && (
          <div className="run-status" role="status">
            <b>{progress.stage}</b>
            <progress value={progress.done} max={Math.max(1, total)} />
            <span>{progress.done.toLocaleString()} timed observations</span>
          </div>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {!status && (
          <p className="muted">
            Waiting for the local compiler status. Check that the Python server
            is running.
          </p>
        )}
    </section>
  );
}
