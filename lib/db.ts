// Sets up a small seeded e-commerce SQLite database and exposes a read-only
// query path. The schema text is shared with the prompt builder so the model
// always sees exactly the tables it can query.

import Database from "better-sqlite3";

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS customers (
  id        INTEGER PRIMARY KEY,
  name      TEXT NOT NULL,
  email     TEXT NOT NULL,
  country   TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id      INTEGER PRIMARY KEY,
  name    TEXT NOT NULL,
  category TEXT NOT NULL,
  price   REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id          INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  status      TEXT NOT NULL,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id        INTEGER PRIMARY KEY,
  order_id  INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity  INTEGER NOT NULL
);
`;

const CUSTOMERS = [
  [1, "Aanya Sharma", "aanya@example.com", "India", "2024-01-05"],
  [2, "Liam Smith", "liam@example.com", "USA", "2024-01-11"],
  [3, "Sofia Garcia", "sofia@example.com", "Spain", "2024-02-02"],
  [4, "Noah Patel", "noah@example.com", "India", "2024-02-18"],
  [5, "Emma Müller", "emma@example.com", "Germany", "2024-03-09"],
  [6, "Yuki Tanaka", "yuki@example.com", "Japan", "2024-03-22"],
];

const PRODUCTS = [
  [1, "Mechanical Keyboard", "Electronics", 89.99],
  [2, "Wireless Mouse", "Electronics", 39.5],
  [3, "Standing Desk", "Furniture", 329.0],
  [4, "Ergonomic Chair", "Furniture", 249.99],
  [5, "USB-C Hub", "Electronics", 45.0],
  [6, "Notebook Stand", "Accessories", 24.99],
  [7, "Desk Lamp", "Accessories", 34.5],
];

const ORDERS = [
  [1, 1, "delivered", "2024-03-01"],
  [2, 2, "delivered", "2024-03-04"],
  [3, 1, "shipped", "2024-03-15"],
  [4, 3, "delivered", "2024-03-18"],
  [5, 4, "cancelled", "2024-03-20"],
  [6, 5, "delivered", "2024-04-01"],
  [7, 6, "shipped", "2024-04-07"],
  [8, 2, "delivered", "2024-04-12"],
];

const ORDER_ITEMS = [
  [1, 1, 1, 1], [2, 1, 2, 2], [3, 2, 3, 1], [4, 3, 5, 3],
  [5, 4, 4, 1], [6, 4, 7, 2], [7, 5, 1, 1], [8, 6, 3, 1],
  [9, 6, 4, 1], [10, 7, 2, 1], [11, 8, 6, 4], [12, 8, 1, 1],
];

// seed creates the schema and fills it once. Safe to call repeatedly — it only
// inserts when a table is empty.
export function seed(db: Database.Database): void {
  db.exec(SCHEMA_SQL);
  const empty = (table: string) =>
    (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n === 0;

  const tx = db.transaction(() => {
    if (empty("customers")) {
      const stmt = db.prepare("INSERT INTO customers VALUES (?, ?, ?, ?, ?)");
      for (const row of CUSTOMERS) stmt.run(...row);
    }
    if (empty("products")) {
      const stmt = db.prepare("INSERT INTO products VALUES (?, ?, ?, ?)");
      for (const row of PRODUCTS) stmt.run(...row);
    }
    if (empty("orders")) {
      const stmt = db.prepare("INSERT INTO orders VALUES (?, ?, ?, ?)");
      for (const row of ORDERS) stmt.run(...row);
    }
    if (empty("order_items")) {
      const stmt = db.prepare("INSERT INTO order_items VALUES (?, ?, ?, ?)");
      for (const row of ORDER_ITEMS) stmt.run(...row);
    }
  });
  tx();
}

// createInMemoryDb returns a fresh seeded in-memory database (used by tests).
export function createInMemoryDb(): Database.Database {
  const db = new Database(":memory:");
  seed(db);
  return db;
}

export interface QueryResult {
  columns: string[];
  rows: Record<string, unknown>[];
}

// runReadOnly executes an already-guarded SELECT and shapes the result.
export function runReadOnly(db: Database.Database, sql: string): QueryResult {
  const stmt = db.prepare(sql);
  const rows = stmt.all() as Record<string, unknown>[];
  const columns = stmt.columns().map((c) => c.name);
  return { columns, rows };
}

// --- app singleton (in-memory, seeded once per server process) ---

let singleton: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!singleton) singleton = createInMemoryDb();
  return singleton;
}
