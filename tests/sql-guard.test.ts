import { describe, expect, it } from "vitest";

import { guard, UnsafeSQLError } from "../lib/sql-guard";

describe("guard", () => {
  it("allows a plain SELECT", () => {
    expect(guard("SELECT * FROM customers")).toBe("SELECT * FROM customers");
  });

  it("allows a WITH ... SELECT (CTE)", () => {
    const q = "WITH t AS (SELECT 1 AS x) SELECT x FROM t";
    expect(guard(q)).toBe(q);
  });

  it("strips a trailing semicolon", () => {
    expect(guard("SELECT 1;")).toBe("SELECT 1");
  });

  it("does not trip on column names containing keywords", () => {
    // created_at contains 'create' as a substring but not as a word.
    expect(() => guard("SELECT created_at FROM orders")).not.toThrow();
  });

  for (const bad of [
    "DELETE FROM customers",
    "UPDATE customers SET name = 'x'",
    "INSERT INTO customers VALUES (1)",
    "DROP TABLE orders",
    "PRAGMA table_info(customers)",
    "ATTACH DATABASE 'x' AS y",
  ]) {
    it(`rejects: ${bad}`, () => {
      expect(() => guard(bad)).toThrow(UnsafeSQLError);
    });
  }

  it("rejects stacked statements", () => {
    expect(() => guard("SELECT 1; DROP TABLE orders")).toThrow(UnsafeSQLError);
  });

  it("rejects a forbidden keyword hidden in a comment-stripped query", () => {
    expect(() => guard("SELECT 1 /* sneaky */ ; DELETE FROM orders")).toThrow(UnsafeSQLError);
  });

  it("rejects empty input", () => {
    expect(() => guard("   ")).toThrow(UnsafeSQLError);
  });
});
