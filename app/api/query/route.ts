import { NextResponse } from "next/server";

import { getDb, runReadOnly, SCHEMA_SQL } from "../../../lib/db";
import { generateSQL } from "../../../lib/llm";
import { guard, UnsafeSQLError } from "../../../lib/sql-guard";

// better-sqlite3 is native, so this route must run on the Node.js runtime.
export const runtime = "nodejs";

export async function POST(request: Request) {
  let question: string;
  try {
    ({ question } = await request.json());
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  if (!question || typeof question !== "string") {
    return NextResponse.json({ error: "question is required" }, { status: 400 });
  }

  let sql: string;
  try {
    const raw = await generateSQL(SCHEMA_SQL, question);
    sql = guard(raw);
  } catch (err) {
    if (err instanceof UnsafeSQLError) {
      return NextResponse.json({ error: `unsafe query rejected: ${err.message}` }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "failed to generate SQL";
    // A connection refused here almost always means Ollama isn't running.
    return NextResponse.json({ error: message }, { status: 502 });
  }

  try {
    const result = runReadOnly(getDb(), sql);
    return NextResponse.json({ sql, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "query failed";
    return NextResponse.json({ sql, error: `query failed: ${message}` }, { status: 400 });
  }
}
