# AskMyDB — natural language to SQL

Ask a database questions in plain English and get answers back as a table. A local LLM writes the
SQL; a safety layer guarantees only **read-only** queries ever reach the database. Runs offline
against [Ollama](https://ollama.com) by default — no API key, no cloud — and works with any
OpenAI-compatible endpoint if you prefer.

![next](https://img.shields.io/badge/Next.js-14-black) ![local](https://img.shields.io/badge/LLM-local%20%2F%20BYOK-38bdf8)

```
Question:  top 3 customers by total amount spent
Generated: SELECT c.name, SUM(p.price * oi.quantity) AS spend
           FROM customers c JOIN orders o ON o.customer_id = c.id ...
           GROUP BY c.id ORDER BY spend DESC LIMIT 3
```

## How it works

1. The schema (a seeded e-commerce SQLite database) is sent to the model with the question
   ([`lib/llm.ts`](lib/llm.ts)).
2. The model returns a single `SELECT`; the reply is stripped of any markdown fences.
3. **A safety guard** ([`lib/sql-guard.ts`](lib/sql-guard.ts)) strips comments, rejects multiple
   statements, requires the query to start with `SELECT`/`WITH`, and blocks every write keyword
   (`INSERT`, `UPDATE`, `DROP`, `PRAGMA`, `ATTACH`, …) with word-boundary matching so columns like
   `created_at` don't trip the `create` rule.
4. The query runs against the in-memory seeded database and the rows render as a table
   ([`lib/db.ts`](lib/db.ts)).

The sample database has `customers`, `products`, `orders`, and `order_items` with realistic data, so
the app is useful the moment it starts — nothing to import.

## Run it

```bash
# one-time: a local model (use a capable one for good SQL)
ollama pull llama3.2        # or qwen2.5 for stronger SQL
ollama serve

npm install
npm run dev                 # http://localhost:3000
```

Configure the model via env (see [`.env.example`](.env.example)): `OPENAI_BASE_URL`,
`OPENAI_MODEL`, `OPENAI_API_KEY`.

> Tip: small models (e.g. `llama3.2:1b`) handle simple questions but struggle with multi-join
> aggregates. A 3B+ model writes much better SQL.

## Tests

```bash
npm test          # safety guard, DB seeding/queries, prompt + reply cleanup
npm run typecheck
```

The test suite never calls a model — it exercises the guard (including injection-style inputs), the
seeded queries, and the prompt/parse helpers, so CI is fast and offline.

## Docker

```bash
docker build -t askmydb .
docker run --rm -p 3000:3000 --network host \
  -e OPENAI_BASE_URL=http://localhost:11434/v1 askmydb
```

## License

MIT
