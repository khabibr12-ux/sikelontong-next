import { DatabaseSync } from "node:sqlite";
import { Client } from "pg";
import path from "node:path";

function sqlitePath() {
  const value = process.env.SQLITE_DATABASE_URL || "";
  if (!value.startsWith("file:")) throw new Error("SQLITE_DATABASE_URL harus menggunakan format file:...");
  return path.resolve(decodeURIComponent(value.slice(5)));
}

function quote(identifier) {
  return `"${identifier.replaceAll('"', '""')}"`;
}

const source = new DatabaseSync(sqlitePath(), { readOnly: true });
const target = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
const tables = ["categories", "products", "product_units", "customers", "held_sales", "store_settings", "suppliers", "sales", "sale_items", "purchases", "purchase_items", "incomes", "expenses", "users", "returns", "return_items", "audit_logs"];

if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:")) throw new Error("DATABASE_URL harus berisi connection string Neon PostgreSQL.");

await target.connect();
try {
  await target.query("BEGIN");
  for (const table of tables) {
    const exists = source.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table);
    if (!exists) { console.log(`${table}: tidak ada di SQLite, dilewati`); continue; }
    const columnsResult = await target.query("SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position", [table]);
    const columns = columnsResult.rows.map((row) => row.column_name);
    if (!columns.length) { console.log(`${table}: tabel target tidak ada, jalankan prisma db push terlebih dahulu`); continue; }
    const rows = source.prepare(`SELECT * FROM ${quote(table)}`).all();
    let migrated = 0;
    for (const row of rows) {
      const names = columns.filter((column) => Object.prototype.hasOwnProperty.call(row, column) && row[column] !== undefined);
      if (!names.length) continue;
      const values = names.map((name) => row[name] === undefined ? null : row[name]);
      const placeholders = values.map((_, index) => `$${index + 1}`).join(", ");
      await target.query(`INSERT INTO ${quote(table)} (${names.map(quote).join(", ")}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`, values);
      migrated += 1;
    }
    console.log(`${table}: ${migrated}/${rows.length} baris`);
  }
  for (const table of tables) {
    const hasId = await target.query("SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 AND column_name = 'id'", [table]);
    if (hasId.rowCount) await target.query(`SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE((SELECT MAX(id) FROM ${quote(table)}), 1), true)`, [table]);
  }
  await target.query("COMMIT");
  console.log("Migrasi selesai.");
} catch (error) {
  await target.query("ROLLBACK");
  throw error;
} finally {
  source.close();
  await target.end();
}
