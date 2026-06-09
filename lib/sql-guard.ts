// Safety gate for model-generated SQL. The model is only ever allowed to read,
// so before anything touches the database we verify the statement is a single
// read-only query. This is defence in depth alongside opening the database
// connection itself as read-only.

const FORBIDDEN = [
  "insert", "update", "delete", "drop", "alter", "create", "replace",
  "truncate", "attach", "detach", "pragma", "vacuum", "reindex", "grant",
];

export class UnsafeSQLError extends Error {}

// stripComments removes -- line comments and /* */ block comments so they can't
// hide a forbidden keyword or a second statement.
function stripComments(sql: string): string {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ");
}

// guard returns a cleaned, single read-only statement or throws UnsafeSQLError.
export function guard(rawSql: string): string {
  const cleaned = stripComments(rawSql).trim().replace(/;\s*$/, "");

  if (cleaned === "") {
    throw new UnsafeSQLError("empty query");
  }

  // Reject anything with a statement separator left in the middle — no batches.
  if (cleaned.includes(";")) {
    throw new UnsafeSQLError("only a single statement is allowed");
  }

  const lower = cleaned.toLowerCase();
  if (!/^(select|with)\b/.test(lower)) {
    throw new UnsafeSQLError("only SELECT (or WITH ... SELECT) queries are allowed");
  }

  // Word-boundary match so columns like "created_at" don't trip "create".
  for (const word of FORBIDDEN) {
    if (new RegExp(`\\b${word}\\b`).test(lower)) {
      throw new UnsafeSQLError(`disallowed keyword: ${word}`);
    }
  }

  return cleaned;
}
