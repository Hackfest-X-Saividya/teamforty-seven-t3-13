import { useEffect, useState } from "react";

export default function App() {
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/factors")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((body: { count: number }) => setCount(body.count))
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="font-serif text-4xl">CampusLedger</h1>
      <p className="mt-6 text-muted">
        {error
          ? `Could not load factors: ${error}`
          : count === null
            ? "Loading emission factors…"
            : <><span data-testid="factor-count" className="text-accent text-2xl">{count}</span> emission factors loaded</>}
      </p>
    </main>
  );
}
