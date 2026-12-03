import type { Algorithm } from "./math";
export type Status = {
  architecture: string;
  compilers: Record<string, string>;
  tools: Record<string, boolean>;
  pilot: boolean;
};
export type Row = {
  algorithm: Algorithm;
  session: number;
  order: number;
  group: number;
  base: number;
  exponent: number;
  ns: number;
};
export type Summary = {
  algorithm: Algorithm;
  n: number[];
  mean: number[];
  median: number[];
  sd: number[];
  box: number[][];
  t: number | null;
  interval: number[] | null;
  mean_delta: number;
  median_delta: number;
  overhead: number | null;
  histogram: number[][];
  histogram_start: number;
  histogram_width: number;
  clipped: number[];
  cumulative: number[][];
  sessions: { session: number; delta: number; t: number | null }[];
};
export type Dataset = {
  schema: number;
  meta: {
    source: string;
    architecture: string;
    cpu: string;
    os: string;
    compiler_version: string;
    timestamp: string;
    opt: string;
    flags: string[];
    timer: string;
    timer_resolution_ns: number;
    seed: number;
    case: string;
    sessions: number;
    repetitions: number;
    class_definitions: string[];
    correctness: number;
  };
  rows: Row[];
  results: Summary[];
};
export type Job = {
  state: string;
  stage: string;
  done: number;
  error?: string;
};
export async function get<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(
    url,
    body === undefined
      ? undefined
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data as T;
}
export function download(name: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const fmt = (value: number | null, digits = 2) =>
  value === null
    ? "—"
    : value.toLocaleString(undefined, { maximumFractionDigits: digits });
