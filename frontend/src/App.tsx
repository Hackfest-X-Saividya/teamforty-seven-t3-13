import { Link, Route, Routes } from "react-router-dom";
import Personal from "./pages/Personal";

export default function App() {
  return (
    <>
      <div className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link to="/" className="font-serif text-lg">CampusLedger</Link>
          <span className="hidden text-xs text-muted sm:inline">Indian emission factors, shown with their sources</span>
        </div>
      </div>
      <Routes>
        <Route path="*" element={<Personal />} />
      </Routes>
    </>
  );
}
