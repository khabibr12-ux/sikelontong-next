import { readFile } from "node:fs/promises";
import path from "node:path";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function databasePath() {
  const url = process.env.DATABASE_URL ?? "";
  if (!url.startsWith("file:")) throw new Error("DATABASE_URL harus menggunakan SQLite file URL.");
  return decodeURIComponent(url.slice(5));
}

export async function GET() {
  try { await requireRole("admin"); } catch { return new Response("Akses backup hanya untuk admin.", { status: 403 }); }
  const url = process.env.DATABASE_URL ?? "";
  if (url.startsWith("file:")) {
    const file = await readFile(path.normalize(databasePath()));
    return new Response(file, {
      headers: {
        "Content-Type": "application/x-sqlite3",
        "Content-Disposition": 'attachment; filename="sikelontong-backup.db"',
        "Cache-Control": "no-store",
      },
    });
  }

  const backup = await prisma.$transaction([
    prisma.category.findMany(),
    prisma.product.findMany(),
    prisma.supplier.findMany(),
    prisma.sale.findMany({ include: { items: true } }),
    prisma.purchase.findMany({ include: { items: true } }),
    prisma.purchaseReturn.findMany({ include: { items: true } }),
    prisma.income.findMany(),
    prisma.expense.findMany(),
    prisma.user.findMany(),
    prisma.auditLog.findMany(),
  ]);
  const [categories, products, suppliers, sales, purchases, returns, incomes, expenses, users, auditLogs] = backup;
  const body = JSON.stringify({
    exportedAt: new Date().toISOString(),
    categories,
    products,
    suppliers,
    sales,
    purchases,
    returns,
    incomes,
    expenses,
    users,
    auditLogs,
  }, null, 2);
  return new Response(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="sikelontong-backup.json"',
      "Cache-Control": "no-store",
    },
  });
}
