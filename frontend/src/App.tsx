import { lazy, Suspense, useState } from "react";
import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import { ErrorBoundary } from "./components/ErrorBoundary";

// Each page is its own chunk, so the first screen loads less JavaScript.
const Personal = lazy(() => import("./pages/Personal"));
const History = lazy(() => import("./pages/History"));
const Trips = lazy(() => import("./pages/Trips"));
const Actions = lazy(() => import("./pages/Actions"));
const CampusPage = lazy(() => import("./pages/Campus"));
const Simulator = lazy(() => import("./pages/Simulator"));
const Plan = lazy(() => import("./pages/Plan"));
const Report = lazy(() => import("./pages/Report"));
const Methodology = lazy(() => import("./pages/Methodology"));
const OrgOverview = lazy(() => import("./pages/org/OrgOverview"));
const OrgFacility = lazy(() => import("./pages/org/OrgFacility"));
const OrgCompare = lazy(() => import("./pages/org/OrgCompare"));
const BillScan = lazy(() => import("./pages/BillScan"));
const IotPlanner = lazy(() => import("./pages/IotPlanner"));

const LINKS = [
  { to: "/", label: "Footprint" },
  { to: "/history", label: "Progress" },
  { to: "/trips", label: "Trips" },
  { to: "/actions", label: "Actions" },
  { to: "/campus", label: "Campus" },
  { to: "/campus/simulator", label: "Simulator" },
  { to: "/campus/plan", label: "Plan" },
  { to: "/campus/iot", label: "IoT lab" },
  { to: "/org", label: "Organization" },
  { to: "/bill", label: "Bill scan" },
  { to: "/report", label: "Report" },
  { to: "/methodology", label: "Method" },
];

function ResetButton() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const reset = () => {
    if (!confirm("Reset all demo data? Saved months, measured wattages and added rooms will be replaced by the sample data.")) return;
    setState("busy");
    fetch("/api/demo/reset", { method: "POST" })
      .then((r) => { if (!r.ok) throw new Error(); setState("done"); setTimeout(() => location.reload(), 400); })
      .catch(() => setState("error"));
  };
  return (
    <button onClick={reset} disabled={state === "busy"} className="rounded-md border border-line px-3 py-1.5 text-xs hover:border-accent disabled:opacity-50">
      {state === "busy" ? "Resetting…" : state === "done" ? "Reset ✓" : state === "error" ? "Reset failed, try again" : "Reset demo data"}
    </button>
  );
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-panel focus:px-3 focus:py-2">Skip to content</a>
      <header className="no-print border-b border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <NavLink to="/" className="shrink-0 font-serif text-lg">CampusLedger</NavLink>
          <nav aria-label="Main" className="no-scrollbar -mx-4 flex w-full gap-4 overflow-x-auto px-4 text-sm sm:mx-0 sm:w-auto sm:flex-1 sm:px-0">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end
                className={({ isActive }) => `shrink-0 py-1 ${isActive ? "text-accent" : "text-muted hover:text-text"}`}>{l.label}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      <div id="main">
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<p className="p-8 text-center text-muted">Loading…</p>}>
            <Routes>
              <Route path="/history" element={<History />} />
              <Route path="/trips" element={<Trips />} />
              <Route path="/actions" element={<Actions />} />
              <Route path="/campus" element={<CampusPage />} />
              <Route path="/campus/simulator" element={<Simulator />} />
              <Route path="/campus/plan" element={<Plan />} />
              <Route path="/report" element={<Report />} />
              <Route path="/methodology" element={<Methodology />} />
              <Route path="/org" element={<OrgOverview />} />
              <Route path="/org/facility/:id" element={<OrgFacility />} />
              <Route path="/org/compare" element={<OrgCompare />} />
              <Route path="/bill" element={<BillScan />} />
              <Route path="/campus/iot" element={<IotPlanner />} />
              <Route path="*" element={<Personal />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </div>
      <footer className="no-print border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-muted">
          <p>Numbers come from a deterministic engine with sourced Indian factors. <NavLink to="/methodology" className="underline">How we calculate</NavLink></p>
          <ResetButton />
        </div>
      </footer>
    </>
  );
}
