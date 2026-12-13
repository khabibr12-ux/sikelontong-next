import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureReturnsSchema } from "@/lib/returns";
import { formatCurrency } from "@/lib/formatting";
import { ReturnForm } from "./return-form";

export const dynamic = "force-dynamic";
type ReturnsProps = { searchParams: Promise<{ error?: string; success?: string }> };

export default async function ReturnsPage({ searchParams }: ReturnsProps) {
  await requireUser();
  await ensureReturnsSchema();
  const params = await searchParams;
  const [sales, returns] = await Promise.all([
    prisma.sale.findMany({ where: { status: { in: ["paid", "hutang"] } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50, include: { items: { orderBy: { id: "asc" } } } }),
    prisma.purchaseReturn.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 20, include: { sale: true } }),
  ]);
  const saleOptions = sales.map((sale) => ({ id: sale.id, saleNumber: sale.saleNumber, createdAt: sale.createdAt, items: sale.items.map((item) => ({ id: item.id, productName: item.productName, quantity: item.quantity, unitPrice: item.unitPrice })) }));
  return <div><div className="page-heading"><div><p className="eyebrow">Koreksi transaksi</p><h1>Retur Penjualan</h1><p className="muted">Kembalikan stok untuk barang yang dikembalikan pelanggan.</p></div></div>{params.error && <div className="error" role="alert">{params.error}</div>}{params.success && <div className="success" role="status">{params.success}</div>}<div className="return-layout"><div className="panel"><div className="section-heading"><div><p className="eyebrow">Transaksi baru</p><h2>Catat retur</h2></div></div><ReturnForm sales={saleOptions} /></div><div className="panel"><div className="section-heading"><div><p className="eyebrow">Riwayat</p><h2>Retur terbaru</h2></div><span className="count-pill">{returns.length} retur</span></div><div className="return-history">{returns.map((item) => <div className="return-history-row" key={item.id}><div><strong>{item.returnNumber}</strong><small>{item.sale.saleNumber} · {new Date(item.createdAt).toLocaleString("id-ID")}</small><small>{item.reason}</small></div><b>{formatCurrency(item.total)}</b></div>)}{!returns.length && <p className="muted empty-state">Belum ada retur.</p>}</div></div></div></div>;
}
