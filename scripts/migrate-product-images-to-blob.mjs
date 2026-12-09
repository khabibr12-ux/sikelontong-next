import { put } from "@vercel/blob";
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Client } from "pg";

function sqlitePath() {
  const value = process.env.SQLITE_DATABASE_URL || "";
  if (!value.startsWith("file:")) throw new Error("SQLITE_DATABASE_URL harus menggunakan format file:...");
  return path.resolve(decodeURIComponent(value.slice(5)));
}
function contentType(filePath) {
  if (filePath.toLowerCase().endsWith(".png")) return "image/png";
  if (filePath.toLowerCase().endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}
if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:")) throw new Error("DATABASE_URL harus berisi connection string Neon PostgreSQL.");
if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error("BLOB_READ_WRITE_TOKEN wajib diisi untuk memindahkan foto produk.");
const dbPath = sqlitePath();
const source = new DatabaseSync(dbPath, { readOnly: true });
const target = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await target.connect();
try {
  const rows = source.prepare("SELECT id, image_path FROM products WHERE image_path IS NOT NULL AND image_path <> ''").all();
  const defaultDirectory = path.join(path.dirname(dbPath), "product_images");
  for (const row of rows) {
    if (String(row.image_path).startsWith("http://") || String(row.image_path).startsWith("https://")) continue;
    const filePath = path.isAbsolute(String(row.image_path)) ? String(row.image_path) : path.join(defaultDirectory, path.basename(String(row.image_path)));
    try {
      const bytes = await readFile(filePath);
      const blob = await put(`product-images/migrated-${row.id}${path.extname(filePath).toLowerCase() || ".jpg"}`, new File([bytes], path.basename(filePath), { type: contentType(filePath) }), { access: "public", addRandomSuffix: true });
      await target.query("UPDATE products SET image_path = $1 WHERE id = $2", [blob.url, row.id]);
      console.log(`produk ${row.id}: foto dipindahkan`);
    } catch (error) {
      console.warn(`produk ${row.id}: foto dilewati (${error instanceof Error ? error.message : "file tidak ditemukan"})`);
    }
  }
} finally {
  source.close();
  await target.end();
}
console.log("Migrasi foto selesai.");
