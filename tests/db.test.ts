import { describe, expect, it } from "vitest";

import { createInMemoryDb, runReadOnly, seed } from "../lib/db";
import { guard } from "../lib/sql-guard";

describe("seeded database", () => {
  it("seeds all tables with data", () => {
    const db = createInMemoryDb();
    for (const table of ["customers", "products", "orders", "order_items"]) {
      const { n } = db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number };
      expect(n).toBeGreaterThan(0);
    }
  });

  it("answers a top-customers-by-spend query", () => {
    const db = createInMemoryDb();
    const sql = guard(`
      SELECT c.name, SUM(p.price * oi.quantity) AS spend
      FROM customers c
      JOIN orders o ON o.customer_id = c.id
      JOIN order_items oi ON oi.order_id = o.id
      JOIN products p ON p.id = oi.product_id
      GROUP BY c.id
      ORDER BY spend DESC
      LIMIT 3
    `);
    const { columns, rows } = runReadOnly(db, sql);
    expect(columns).toEqual(["name", "spend"]);
    expect(rows).toHaveLength(3);
    // Spend must be sorted descending.
    expect(Number(rows[0].spend)).toBeGreaterThanOrEqual(Number(rows[1].spend));
  });

  it("seed is idempotent (no duplicate rows on re-seed)", () => {
    const db = createInMemoryDb();
    const before = db.prepare("SELECT COUNT(*) AS n FROM customers").get() as { n: number };
    // Re-running seed should not double the rows.
    seed(db);
    const after = db.prepare("SELECT COUNT(*) AS n FROM customers").get() as { n: number };
    expect(after.n).toBe(before.n);
  });
});
