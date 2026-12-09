import Link from "next/link";
import { prisma } from "@/lib/prisma";import { formatCurrency } from "@/lib/formatting";
import { SaleCart } from "./sale-cart";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
type SalesPageProps = { searchParams: Promise<{ error?: string; success?: string }> };

export default async function SalesPage({ searchParams }: SalesPageProps) {
  await requireUser();
  const params = await searchParams;
  const [products, recentSales] = await Promise.all([prisma.product.findMany({ where: { stock: { gt: 0 } }, orderBy: { name: "asc" }, select: { id: true, name: true, sku: true, barcode: true, unit: true, price: true, stock: true } }), prisma.sale.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 15 })]);
  return <div><div className="page-heading"><div><p className="eyebrow">Point of sale</p><h1>Penjualan</h1><p className="muted">Pilih barang, tinjau keranjang, lalu selesaikan pembayaran.</p></div></div>{params.error && <div className="error" role="alert">{params.error}</div>}{params.success && <div className="success" role="status">{params.success}</div>}<SaleCart products={products} /><div className="panel section-gap"><div className="section-heading"><div><p className="eyebrow">Riwayat</p><h2>Penjualan terbaru</h2></div></div><div className="table-wrap"><table><thead><tr><th>Nomor</th><th>Waktu</th><th>Metode</th><th>Total</th><th>Kembalian</th></tr></thead><tbody>{recentSales.map((sale) => <tr key={sale.id}><td><Link className="text-link" href={`/sales/${sale.id}/receipt`}>{sale.saleNumber}</Link></td><td>{new Date(sale.createdAt).toLocaleString("id-ID")}</td><td>{sale.paymentMethod}</td><td>{formatCurrency(sale.subtotal)}</td><td>{formatCurrency(sale.changeAmount)}</td></tr>)}</tbody></table></div></div></div>;
}
