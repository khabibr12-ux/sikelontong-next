import Link from "next/link";
import { formatCurrency } from "@/lib/formatting";
import { getReport, validateRange } from "@/lib/reports";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
type ReportsProps = { searchParams: Promise<{ start?: string; end?: string; error?: string }> };

export default async function ReportsPage({ searchParams }: ReportsProps) {
  await requireUser();
  const params = await searchParams;
  let range;
  try { range = validateRange(params.start, params.end); } catch { range = validateRange(undefined, undefined); }
  const report = await getReport(range);
  const metrics = [["Penjualan", report.summary.sales], ["HPP", report.summary.costOfGoods], ["Laba kotor", report.summary.grossProfit], ["Pemasukan lain", report.summary.incomes], ["Pengeluaran", report.summary.expenses], ["Laba bersih", report.summary.netProfit], ["Pembelian stok", report.summary.purchases], ["Arus kas", report.summary.cashFlow]] as const;
  return <div><div className="page-heading"><div><p className="eyebrow">Insight bisnis</p><h1>Laporan Keuangan</h1><p className="muted">Ringkasan performa toko berdasarkan periode pilihan.</p></div><a className="button button-secondary page-heading-action" href={`/api/reports/export?start=${range.start}&end=${range.end}`}>↓ Export CSV</a></div><div className="panel period-panel"><form method="get" className="period-form"><div className="form-group"><label htmlFor="start">Mulai</label><input className="field" id="start" name="start" type="date" defaultValue={range.start} /></div><div className="form-group"><label htmlFor="end">Sampai</label><input className="field" id="end" name="end" type="date" defaultValue={range.end} /></div><button className="button button-primary" type="submit">Terapkan periode</button></form></div><div className="report-metrics">{metrics.map(([label, value]) => <div className={`metric-card ${label === "Laba bersih" ? "highlight" : ""}`} key={label}><span>{label}</span><strong>{formatCurrency(value)}</strong></div>)}</div><div className="panel section-gap"><div className="section-heading"><div><p className="eyebrow">Detail arus</p><h2>Transaksi periode</h2></div><span className="count-pill">{report.summary.transactions} penjualan</span></div><div className="table-wrap"><table><thead><tr><th>Jenis</th><th>Tanggal</th><th>Nomor</th><th>Keterangan</th><th>Arus kas</th></tr></thead><tbody>{report.transactions.map((item, index) => <tr key={`${item.reference}-${index}`}><td><span className="transaction-type">{item.type}</span></td><td>{new Date(item.createdAt).toLocaleString("id-ID")}</td><td>{item.reference}</td><td>{item.description}</td><td className={item.direction < 0 ? "amount-negative" : "amount-positive"}>{item.direction < 0 ? "−" : "+"} {formatCurrency(item.amount)}</td></tr>)}{!report.transactions.length && <tr><td colSpan={5} className="muted">Tidak ada transaksi pada periode ini.</td></tr>}</tbody></table></div></div></div>;
}
