"use client";

import { useState } from "react";

interface QueryResponse {
  sql?: string;
  columns?: string[];
  rows?: Record<string, unknown>[];
  error?: string;
}

const EXAMPLES = [
  "top 3 customers by total amount spent",
  "how many delivered orders per country",
  "which products were never ordered",
];

export default function Home() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QueryResponse | null>(null);

  async function ask(q: string) {
    if (!q.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      setResult(await res.json());
    } catch (err) {
      setResult({ error: err instanceof Error ? err.message : "request failed" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="wrap">
      <h1>AskMyDB</h1>
      <p className="sub">
        Ask a sample e-commerce database questions in plain English. A local LLM writes the SQL; only
        read-only queries are ever run.
      </p>

      <div className="ask">
        <input
          className="q"
          value={question}
          placeholder="e.g. top 3 customers by total amount spent"
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ask(question)}
        />
        <button onClick={() => ask(question)} disabled={loading}>
          {loading ? "Asking…" : "Ask"}
        </button>
      </div>

      <div className="examples">
        Try:
        {EXAMPLES.map((ex) => (
          <a key={ex} onClick={() => { setQuestion(ex); ask(ex); }}>
            {ex}
          </a>
        ))}
      </div>

      {result?.error && <div className="err">{result.error}</div>}
      {result?.sql && <pre className="sql">{result.sql}</pre>}

      {result?.columns && result.rows && (
        <table>
          <thead>
            <tr>{result.columns.map((c) => <th key={c}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {result.rows.map((row, i) => (
              <tr key={i}>
                {result.columns!.map((c) => <td key={c}>{String(row[c] ?? "")}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {result?.rows && result.rows.length === 0 && <p className="sub">No rows returned.</p>}
    </main>
  );
}
