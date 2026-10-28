import { NavLink, Route, Routes } from "react-router-dom";
import Personal from "./pages/Personal";
import History from "./pages/History";
import Trips from "./pages/Trips";
import Actions from "./pages/Actions";
import CampusPage from "./pages/Campus";
import Simulator from "./pages/Simulator";
import Plan from "./pages/Plan";
import Report from "./pages/Report";
import Methodology from "./pages/Methodology";

const LINKS = [
  { to: "/", label: "Footprint" },
  { to: "/history", label: "Progress" },
  { to: "/trips", label: "Trips" },
  { to: "/actions", label: "Actions" },
  { to: "/campus", label: "Campus" },
  { to: "/campus/simulator", label: "Simulator" },
  { to: "/campus/plan", label: "Plan" },
  { to: "/report", label: "Report" },
  { to: "/methodology", label: "Method" },
];

export default function App() {
  return (
    <>
      <div className="no-print border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <NavLink to="/" className="shrink-0 font-serif text-lg">CampusLedger</NavLink>
          <nav className="no-scrollbar flex gap-4 overflow-x-auto text-sm">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end
                className={({ isActive }) => (isActive ? "text-accent" : "text-muted hover:text-text")}>{l.label}</NavLink>
            ))}
          </nav>
        </div>
      </div>
      <Routes>
        <Route path="/history" element={<History />} />
        <Route path="/trips" element={<Trips />} />
        <Route path="/actions" element={<Actions />} />
        <Route path="/campus" element={<CampusPage />} />
        <Route path="/campus/simulator" element={<Simulator />} />
        <Route path="/campus/plan" element={<Plan />} />
        <Route path="/report" element={<Report />} />
        <Route path="/methodology" element={<Methodology />} />
        <Route path="*" element={<Personal />} />
      </Routes>
    </>
  );
}
