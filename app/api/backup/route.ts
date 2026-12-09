import { readFile } from "node:fs/promises";
import path from "node:path";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

function databasePath() {
  const url = process.env.DATABASE_URL ?? "";
  if (!url.startsWith("file:")) throw new Error("DATABASE_URL harus menggunakan SQLite file URL.");
  return decodeURIComponent(url.slice(5));
}

export async function GET() {
  try { await requireRole("admin"); } catch { return new Response("Akses backup hanya untuk admin.", { status: 403 }); }
  const file = await readFile(path.normalize(databasePath()));
  return new Response(file, {
    headers: {
      "Content-Type": "application/x-sqlite3",
      "Content-Disposition": 'attachment; filename="sikelontong-backup.db"',
      "Cache-Control": "no-store",
    },
  });
}
