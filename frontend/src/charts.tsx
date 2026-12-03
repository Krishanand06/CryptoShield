import { useId, useRef, useState } from "react";
import { Download } from "lucide-react";
import { download, fmt, type Summary } from "./types";

const A = "#6346c7",
  B = "#bf483e",
  INK = "#171717",
  PAPER = "#fffefa";
type Plot = "Distribution" | "Mean & median" | "Box plot" | "Running Welch";
const plots: Plot[] = [
  "Distribution",
  "Mean & median",
  "Box plot",
  "Running Welch",
];
const groupColors = [A, B];

export function Charts({ row, labels }: { row: Summary; labels: string[] }) {
  const [view, V] = useState<Plot>("Distribution");
  const ref = useRef<SVGSVGElement>(null);
  const id = useId().replace(/:/g, "");
  const left = 65,
    right = 699,
    top = 24,
    bottom = 248;
  const hist = view === "Distribution",
    running = view === "Running Welch",
    center = view === "Mean & median";
  const extent = hist
    ? [row.histogram_start, row.histogram_start + 32 * row.histogram_width]
    : running
      ? [0, row.cumulative.at(-1)?.[0] ?? 1]
      : center
        ? [0, Math.max(...row.mean, ...row.median, 1) * 1.1]
        : [0, Math.max(...row.box.map((b) => b[4]), 1) * 1.05];
  const signed = running
    ? Math.max(4.5, ...row.cumulative.map((p) => Math.abs(p[1]))) * 1.12
    : 0;
  const vertical = hist
    ? [0, Math.max(1, ...row.histogram.flat())]
    : [-signed, signed];
  const sx = (v: number) =>
    left + ((v - extent[0]) / (extent[1] - extent[0])) * (right - left);
  const sy = (v: number) =>
    bottom -
    ((v - vertical[0]) / Math.max(1, vertical[1] - vertical[0])) *
      (bottom - top);
  const fraction = [0, 0.25, 0.5, 0.75, 1];
  function figure() {
    if (!ref.current) return;
    const svg = ref.current.cloneNode(true) as SVGSVGElement;
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.setAttribute("width", "760");
    svg.setAttribute("height", "340");
    download(
      `cryptoshield-${row.algorithm}-${view.replaceAll(" ", "-")}.svg`,
      new XMLSerializer().serializeToString(svg),
      "image/svg+xml",
    );
  }
  return (
    <div className="chart-block">
      <div className="chart-heading">
        <div className="tabs">
          {plots.map((p) => (
            <button aria-pressed={view === p} key={p} onClick={() => V(p)}>
              {p}
            </button>
          ))}
        </div>
        <button className="btn paper" onClick={figure}>
          <Download size={16} /> SVG
        </button>
      </div>
      <svg
        ref={ref}
        viewBox="0 0 760 340"
        role="img"
        aria-label={`${view} for ${row.algorithm}. Class A ${labels[0]}, class B ${labels[1]}.`}
        fontFamily="ui-monospace, monospace"
        fontSize="12"
        fill={INK}
      >
        <rect width="760" height="340" fill={PAPER} />
        <defs>
          <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill={B} />
            <path d="M0 6 L6 0" stroke="#fff" strokeWidth="1.3" />
          </pattern>
        </defs>
        {fraction.map((f) => {
          const val = extent[0] + (extent[1] - extent[0]) * f;
          return (
            <g key={f}>
              <line
                x1={sx(val)}
                x2={sx(val)}
                y1={top}
                y2={bottom}
                stroke="#ddd6c7"
              />
              <text x={sx(val)} y={bottom + 19} textAnchor="middle">
                {fmt(val, 1)}
              </text>
            </g>
          );
        })}
        {(hist || running) &&
          fraction.map((f) => {
            const v = vertical[0] + (vertical[1] - vertical[0]) * f;
            return (
              <g key={f}>
                <line
                  x1={left}
                  x2={right}
                  y1={sy(v)}
                  y2={sy(v)}
                  stroke="#ddd6c7"
                />
                <text x={left - 8} y={sy(v) + 4} textAnchor="end">
                  {fmt(v, 1)}
                </text>
              </g>
            );
          })}
        <path
          d={`M${left} ${top}V${bottom}H${right}`}
          fill="none"
          stroke={INK}
          strokeWidth="1.5"
        />
        {hist &&
          row.histogram.map((counts, i) =>
            counts.map((count, g) => {
              const x = sx(row.histogram_start + i * row.histogram_width),
                w = (right - left) / 64;
              return (
                <rect
                  key={`${i}-${g}`}
                  x={x + g * w}
                  y={sy(count)}
                  width={Math.max(1, w - 1)}
                  height={bottom - sy(count)}
                  fill={g ? `url(#${id})` : A}
                >
                  <title>{`Class ${g ? "B" : "A"} · ${fmt(row.histogram_start + i * row.histogram_width)}–${fmt(row.histogram_start + (i + 1) * row.histogram_width)} ns · ${count} observations`}</title>
                </rect>
              );
            }),
          )}
        {running && (
          <>
            {[4.5, -4.5, 0].map((y) => (
              <line
                key={y}
                x1={left}
                x2={right}
                y1={sy(y)}
                y2={sy(y)}
                stroke={INK}
                strokeDasharray="6 5"
              />
            ))}
            <polyline
              points={row.cumulative
                .map(([x, y]) => `${sx(x)},${sy(y)}`)
                .join(" ")}
              fill="none"
              stroke={A}
              strokeWidth="3"
            />
            {row.cumulative.map(([x, y]) => (
              <circle key={x} cx={sx(x)} cy={sy(y)} r="5" fill="transparent">
                <title>{`${x} observations · t=${fmt(y)}`}</title>
              </circle>
            ))}
          </>
        )}
        {center &&
          [row.mean, row.median].map((values, i) =>
            values.map((value, g) => {
              const y = top + 32 + i * 103 + g * 23;
              return (
                <g key={`${i}-${g}`}>
                  <rect
                    x={left}
                    y={y}
                    width={Math.max(0, sx(value) - left)}
                    height="19"
                    fill={g ? `url(#${id})` : A}
                  >
                    <title>{`${i ? "Median" : "Mean"} ${g ? "B" : "A"} · ${fmt(value)} ns`}</title>
                  </rect>
                  <text x={left + 4} y={y - 6}>
                    {g ? "" : i ? "Median" : "Mean"}
                  </text>
                </g>
              );
            }),
          )}
        {view === "Box plot" &&
          row.box.map(([lo, q1, med, q3, hi], g) => {
            const y = 85 + 102 * g;
            return (
              <g key={g} stroke={groupColors[g]} strokeWidth="2">
                <line x1={sx(lo)} x2={sx(hi)} y1={y} y2={y} />
                {[lo, hi].map((v, i) => (
                  <line key={i} x1={sx(v)} x2={sx(v)} y1={y - 13} y2={y + 13} />
                ))}
                <rect
                  x={sx(q1)}
                  y={y - 18}
                  width={Math.max(1, sx(q3) - sx(q1))}
                  height="36"
                  fill={PAPER}
                />
                <line x1={sx(med)} x2={sx(med)} y1={y - 18} y2={y + 18} />
                <title>
                  {[lo, q1, med, q3, hi].map((v) => fmt(v)).join(" / ")} ns ·
                  min, Q1, median, Q3, max
                </title>
              </g>
            );
          })}
        <text x={(left + right) / 2} y="292" textAnchor="middle">
          {running
            ? "Observations in acquisition order"
            : "Elapsed time per operation (ns)"}
        </text>
        {(hist || running) && (
          <text transform="translate(15 137) rotate(-90)" textAnchor="middle">
            {running ? "Welch t (B − A)" : "Observations per bin"}
          </text>
        )}
        {running ? (
          <text x="382" y="317" textAnchor="middle">
            Dashed guides at t = 0 and ±4.5
          </text>
        ) : (
          labels.map((label, g) => (
            <g key={g}>
              <rect
                x={165 + g * 245}
                y="307"
                width="14"
                height="14"
                fill={g ? `url(#${id})` : A}
              />
              <text x={187 + g * 245} y="319">
                {g ? "B" : "A"} · {label}
              </text>
            </g>
          ))
        )}
      </svg>
      <p className="muted chart-note">
        {hist
          ? `Histogram shows the central display range. Outside it: ${row.clipped[0]} A and ${row.clipped[1]} B. Statistics use every observation.`
          : running
            ? "Running t uses pooled observations in acquisition order. Treat the curve as diagnostic evidence rather than repeated independent tests."
            : center
              ? "Separate mean and median bars show how long-tail observations can move the mean."
              : "Boxes show Q1 to Q3 with a median line. Whiskers span the observed minimum and maximum."}
      </p>
    </div>
  );
}
