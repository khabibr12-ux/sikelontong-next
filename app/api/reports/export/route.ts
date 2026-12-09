import { requireUser } from "@/lib/auth";
import { getReport, validateRange } from "@/lib/reports";

export const dynamic = "force-dynamic";
function csvCell(value: string | number) { return `"${String(value).replaceAll('"', '""')}"`; }

export async function GET(request: Request) {
  try { await requireUser(); } catch { return new Response("Akses ditolak.", { status: 401 }); }
  const url = new URL(request.url);
  let range;
  try { range = validateRange(url.searchParams.get("start") || undefined, url.searchParams.get("end") || undefined); } catch { return new Response("Periode tanggal tidak valid.", { status: 400 }); }
  const report = await getReport(range);
  const rows: (string | number)[][] = [["Ringkasan", "Jumlah (Rp)"], ["Penjualan", report.summary.sales], ["HPP", report.summary.costOfGoods], ["Laba kotor", report.summary.grossProfit], ["Pemasukan lain", report.summary.incomes], ["Pengeluaran", report.summary.expenses], ["Laba bersih", report.summary.netProfit], ["Pembelian stok", report.summary.purchases], ["Arus kas", report.summary.cashFlow], [], ["Jenis", "Tanggal", "Nomor", "Keterangan", "Arus kas (Rp)"]];
  rows.push(...report.transactions.map((item) => [item.type, item.createdAt, item.reference, item.description, item.amount * item.direction]));
  const content = "﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  return new Response(content, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="laporan-${range.start}-sampai-${range.end}.csv"`, "Cache-Control": "no-store" } });
}
