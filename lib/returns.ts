import { prisma } from "@/lib/prisma";

let ready = false;
export async function ensureReturnsSchema() {
  if (ready) return;
  const isSqlite = process.env.DATABASE_URL?.startsWith("file:");
  const idDefinition = isSqlite ? "INTEGER PRIMARY KEY AUTOINCREMENT" : "SERIAL PRIMARY KEY";
  const saleForeignKey = isSqlite
    ? "INTEGER NOT NULL REFERENCES sales(id) ON DELETE RESTRICT"
    : "INTEGER NOT NULL REFERENCES sales(id) ON DELETE RESTRICT";
  const itemIdDefinition = isSqlite ? "INTEGER PRIMARY KEY AUTOINCREMENT" : "SERIAL PRIMARY KEY";
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS returns (
    id ${idDefinition},
    return_number TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL,
    sale_id ${saleForeignKey},
    reason TEXT NOT NULL,
    total INTEGER NOT NULL CHECK(total >= 0)
  )`);
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS return_items (
    id ${itemIdDefinition},
    return_id INTEGER NOT NULL REFERENCES returns(id) ON DELETE CASCADE,
    sale_item_id INTEGER NOT NULL REFERENCES sale_items(id) ON DELETE RESTRICT,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    unit_price INTEGER NOT NULL CHECK(unit_price >= 0),
    line_total INTEGER NOT NULL CHECK(line_total >= 0)
  )`);
  await prisma.$executeRawUnsafe("CREATE INDEX IF NOT EXISTS idx_returns_sale_id ON returns(sale_id)");
  await prisma.$executeRawUnsafe("CREATE INDEX IF NOT EXISTS idx_return_items_sale_item_id ON return_items(sale_item_id)");
  ready = true;
}
