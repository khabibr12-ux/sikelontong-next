import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/formatting";
import { PurchaseForm } from "./purchase-form";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
type PurchaseProps = { searchParams: Promise<{ error?: string; success?: string }> };

export default async function PurchasesPage({ searchParams }: PurchaseProps) {
  await requireUser();
  const params = await searchParams;
  const [products, suppliers, purchases] = await Promise.all([prisma.product.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, sku: true, barcode: true, unit: true, stock: true, cost: true } }), prisma.supplier.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }), prisma.purchase.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 15 })]);
  return <div><div className="page-heading"><div><p className="eyebrow">Inventaris masuk</p><h1>Pembelian Barang</h1><p className="muted">Scan barcode untuk menambah barang ke pembelian dan perbarui stok secara otomatis.</p></div></div>{params.error && <div className="error" role="alert">{params.error}</div>}{params.success && <div className="success" role="status">{params.success}</div>}<div className="panel"><PurchaseForm products={products} suppliers={suppliers} /></div><div className="panel section-gap"><div className="section-heading"><div><p className="eyebrow">Riwayat</p><h2>Pembelian terbaru</h2></div></div><div className="table-wrap"><table><thead><tr><th>Nomor</th><th>Waktu</th><th>Supplier</th><th>Total</th></tr></thead><tbody>{purchases.map((purchase) => <tr key={purchase.id}><td>{purchase.purchaseNumber}</td><td>{new Date(purchase.createdAt).toLocaleString("id-ID")}</td><td>{purchase.supplierName || "Tanpa supplier"}</td><td>{formatCurrency(purchase.total)}</td></tr>)}</tbody></table></div></div></div>;
}
