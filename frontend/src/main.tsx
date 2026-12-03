import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ShieldHalf } from "lucide-react";
import { Formulation, initialExample } from "./formulation";
import { Studio } from "./studio";
import { Validation } from "./validation";
import { get, type Dataset, type Status } from "./types";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/jetbrains-mono";
import "./style.css";

const routes = [
  ["formulation", "Prototype"],
  ["studio", "Algorithm trace"],
  ["validation", "Validation"],
];
function route() {
  const hash = location.hash.slice(1);
  return ["studio", "validation"].includes(hash)
    ? hash
    : "formulation";
}
function App() {
  const [page, Page] = useState(route),
    [status, S] = useState<Status | null>(null),
    [data, D] = useState<Dataset | null>(null);
  const [example, setExample] = useState(initialExample);
  useEffect(() => {
    let current = route();
    const update = () => {
      const next = route();
      Page(next);
      if (next !== current) {
        window.scrollTo(0, 0);
        requestAnimationFrame(() => {
          const main = document.querySelector<HTMLElement>(
            "[data-demo]:not([hidden]) #demo-main, #main",
          );
          main?.setAttribute("tabindex", "-1");
          main?.focus({ preventScroll: true });
        });
      }
      current = next;
    };
    window.addEventListener("hashchange", update);
    get<Status>("/api/status")
      .then(S)
      .catch(() => S(null));
    let cancelled = false;
    get<Dataset>("/api/data/saved-hw-15-vs-17")
      .then((saved) => {
        if (!cancelled) D((current) => current ?? {
          ...saved,
          meta: { ...saved.meta, source: "Saved measurement" },
        });
      })
      .catch(() => { /* A live run or import can still supply the dataset. */ });
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", update);
    };
  }, []);
  useEffect(() => {
    document.title =
      (page === "discover"
        ? "CryptoShield"
        : (routes.find(([id]) => id === page)?.[1] ?? "Prototype")) +
      " — The Timing Lab";
  }, [page]);
  return (
    <div className={page === "formulation" ? "shell prototype" : "shell dark prototype"}>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          const main =
            document.getElementById("main") ??
            document.getElementById("demo-main");
          main?.setAttribute("tabindex", "-1");
          main?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="topbar wrap">
        <nav className="nav" aria-label="Main navigation">
          <a className="brand" href="#formulation">
            <span className="brand-glyph">
              <ShieldHalf size={21} />
            </span>
            <span>
              <b>CryptoShield</b>
              <small>THE TIMING LAB</small>
            </span>
          </a>
          <div className="nav-links">
            {routes.map(([id, label]) => (
              <a
                key={id}
                className={page === id ? "current" : ""}
                aria-current={page === id ? "page" : undefined}
                href={"#" + id}
              >
                {label}
              </a>
            ))}
          </div>
        </nav>
      </header>
      <div data-demo hidden={page !== "formulation"}>
        <Formulation example={example} onExample={setExample} data={data} status={status} onData={D} />
      </div>
      {page === "studio" && <Studio example={example} />}
      {page === "validation" && <Validation status={status} data={data} />}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
