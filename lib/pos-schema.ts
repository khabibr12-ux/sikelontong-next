import { prisma } from "@/lib/prisma";

export async function ensurePosSchema() {
  const postgres = process.env.DATABASE_URL?.startsWith("postgres") ?? false;
  if (!postgres) {
    await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS product_units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      price INTEGER NOT NULL,
      conversion REAL NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      UNIQUE(product_id, name)
    )`);
    await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      credit_limit INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`);
    await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS held_sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hold_number TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      payload TEXT NOT NULL,
      total INTEGER NOT NULL DEFAULT 0
    )`);
    await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT ''
    )`);
    const saleColumns = await prisma.$queryRawUnsafe<{ name: string }[]>(`PRAGMA table_info(sales)`);
    const saleNames = new Set(saleColumns.map((column) => column.name));
    if (!saleNames.has("discount")) await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN discount INTEGER NOT NULL DEFAULT 0`);
    if (!saleNames.has("note")) await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN note TEXT NOT NULL DEFAULT ''`);
    if (!saleNames.has("status")) await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN status TEXT NOT NULL DEFAULT 'paid'`);
    if (!saleNames.has("customer_id")) await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN customer_id INTEGER`);
    if (!saleNames.has("customer_name")) await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN customer_name TEXT NOT NULL DEFAULT ''`);
    if (!saleNames.has("cashier_id")) await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN cashier_id INTEGER`);
    if (!saleNames.has("cashier_name")) await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN cashier_name TEXT NOT NULL DEFAULT ''`);
    const saleItemColumns = await prisma.$queryRawUnsafe<{ name: string }[]>(`PRAGMA table_info(sale_items)`);
    const saleItemNames = new Set(saleItemColumns.map((column) => column.name));
    if (!saleItemNames.has("unit_name")) await prisma.$executeRawUnsafe(`ALTER TABLE sale_items ADD COLUMN unit_name TEXT NOT NULL DEFAULT ''`);
    if (!saleItemNames.has("base_quantity")) await prisma.$executeRawUnsafe(`ALTER TABLE sale_items ADD COLUMN base_quantity REAL NOT NULL DEFAULT 0`);
  } else {
    await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS product_units (
      id SERIAL PRIMARY KEY, product_id INTEGER NOT NULL, name TEXT NOT NULL, price INTEGER NOT NULL,
      conversion DOUBLE PRECISION NOT NULL DEFAULT 1, active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TEXT NOT NULL, UNIQUE(product_id, name)
    )`);
    await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS customers (
      id SERIAL PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '',
      credit_limit INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
    )`);
    await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS held_sales (
      id SERIAL PRIMARY KEY, hold_number TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL,
      payload TEXT NOT NULL, total INTEGER NOT NULL DEFAULT 0
    )`);
    await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NOT NULL DEFAULT ''
    )`);
    await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN IF NOT EXISTS discount INTEGER NOT NULL DEFAULT 0`);
    await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN IF NOT EXISTS note TEXT NOT NULL DEFAULT ''`);
    await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'paid'`);
    await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN IF NOT EXISTS customer_id INTEGER`);
    await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN IF NOT EXISTS customer_name TEXT NOT NULL DEFAULT ''`);
    await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN IF NOT EXISTS cashier_id INTEGER`);
    await prisma.$executeRawUnsafe(`ALTER TABLE sales ADD COLUMN IF NOT EXISTS cashier_name TEXT NOT NULL DEFAULT ''`);
    await prisma.$executeRawUnsafe(`ALTER TABLE sale_items ADD COLUMN IF NOT EXISTS unit_name TEXT NOT NULL DEFAULT ''`);
    await prisma.$executeRawUnsafe(`ALTER TABLE sale_items ADD COLUMN IF NOT EXISTS base_quantity DOUBLE PRECISION NOT NULL DEFAULT 0`);
    await prisma.$executeRawUnsafe(`ALTER TABLE sale_items ALTER COLUMN quantity TYPE DOUBLE PRECISION`);
    await prisma.$executeRawUnsafe(`ALTER TABLE products ALTER COLUMN stock TYPE DOUBLE PRECISION`);
    await prisma.$executeRawUnsafe(`ALTER TABLE products ALTER COLUMN min_stock TYPE DOUBLE PRECISION`);
  }
}
