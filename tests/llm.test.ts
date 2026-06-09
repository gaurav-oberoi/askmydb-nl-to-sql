import { describe, expect, it } from "vitest";

import { buildPrompt, stripFences } from "../lib/llm";

describe("stripFences", () => {
  it("removes ```sql fences", () => {
    expect(stripFences("```sql\nSELECT 1\n```")).toBe("SELECT 1");
  });

  it("removes plain fences", () => {
    expect(stripFences("```\nSELECT 1\n```")).toBe("SELECT 1");
  });

  it("removes a leading sql label", () => {
    expect(stripFences("sql SELECT 1")).toBe("SELECT 1");
  });

  it("leaves a clean query untouched", () => {
    expect(stripFences("SELECT * FROM customers")).toBe("SELECT * FROM customers");
  });
});

describe("buildPrompt", () => {
  it("includes the schema and the question", () => {
    const prompt = buildPrompt("CREATE TABLE x (id INT)", "how many rows");
    expect(prompt).toContain("CREATE TABLE x");
    expect(prompt).toContain("how many rows");
  });
});
