import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/formatting";
import { SaleCart } from "./sale-cart";
import { requireUser } from "@/lib/auth";
import { ensurePosSchema } from "@/lib/pos-schema";

export const dynamic = "force-dynamic";
type SalesPageProps = { searchParams: Promise<{ error?: string; success?: string }> };

export default async function SalesPage({ searchParams }: SalesPageProps) {
  await requireUser();
  await ensurePosSchema();
  const params = await searchParams;
  const [products, categories, recentSales, customers, heldSales, paymentSettings] = await Promise.all([
    prisma.product.findMany({
      where: { stock: { gt: 0 } },
      orderBy: { name: "asc" },
      include: { units: { where: { active: true }, orderBy: [{ conversion: "asc" }, { name: "asc" }] }, categoryRef: true },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.sale.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 15 }),
    prisma.customer.findMany({ orderBy: { name: "asc" } }),
    prisma.heldSale.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 20 }),
    prisma.storeSetting.findMany(),
  ]);
  return (
    <div className="pos-page">
      <div className="page-heading pos-heading">
        <div><p className="eyebrow">Point of sale</p><h1>Penjualan</h1><p className="muted">Pilih produk, satuan, dan selesaikan pembayaran.</p></div>
        <div className="pos-live"><span className="status-dot" /> Kasir aktif</div>
      </div>
      {params.error && <div className="error" role="alert">{params.error}</div>}
      {params.success && <div className="success" role="status">{params.success}</div>}
      <SaleCart products={products} categories={categories} customers={customers} heldSales={heldSales} paymentSettings={Object.fromEntries(paymentSettings.map((item) => [item.key, item.value]))} />
      <div className="panel section-gap">
        <div className="section-heading"><div><p className="eyebrow">Riwayat</p><h2>Penjualan terbaru</h2></div></div>
        <div className="table-wrap"><table><thead><tr><th>Nomor</th><th>Waktu</th><th>Kasir</th><th>Metode</th><th>Status</th><th>Total</th><th>Kembalian</th></tr></thead><tbody>
          {recentSales.map((sale) => <tr key={sale.id}><td><Link className="text-link" href={`/sales/${sale.id}/receipt`}>{sale.saleNumber}</Link></td><td>{new Date(sale.createdAt).toLocaleString("id-ID")}</td><td>{sale.cashierName || "-"}</td><td>{sale.paymentMethod}</td><td><span className={`count-pill ${sale.status}`}>{sale.status}</span></td><td>{formatCurrency(sale.subtotal)}</td><td>{formatCurrency(sale.changeAmount)}</td></tr>)}
        </tbody></table></div>
      </div>
    </div>
  );
}
