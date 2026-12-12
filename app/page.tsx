import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/formatting";
import { requireUser } from "@/lib/auth";
import { ensurePosSchema } from "@/lib/pos-schema";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await requireUser();
  await ensurePosSchema();
  const [products, sales] = await Promise.all([
    prisma.product.findMany({ orderBy: { name: "asc" } }),
    prisma.sale.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 5 }),
  ]);
  const lowStock = products.filter((product) => product.stock <= product.minStock);
  const inventoryValue = products.reduce((sum, product) => sum + product.stock * product.cost, 0);
  const salesValue = sales.reduce((sum, sale) => sum + sale.subtotal, 0);

  return <div>
    <div className="page-heading"><div><p className="eyebrow">Ringkasan toko</p><h1>Selamat datang kembali, {user.displayName}</h1><p className="muted">Pantau operasional toko Anda dari satu tempat.</p></div><Link className="button button-primary page-heading-action" href="/sales">+ Transaksi baru</Link></div>
    <div className="stats-grid">
      <div className="panel"><div className="muted">Total produk</div><strong>{products.length}</strong><span className="stat-note">Item terdaftar</span></div>
      <div className="panel"><div className="muted">Perlu restock</div><strong>{lowStock.length}</strong><span className="stat-note warning-text">Perlu perhatian</span></div>
      <div className="panel"><div className="muted">Nilai persediaan</div><strong>{formatCurrency(inventoryValue)}</strong><span className="stat-note">Harga modal stok</span></div>
    </div>
    <div className="dashboard-grid">
      <div className="panel"><div className="section-heading"><div><p className="eyebrow">Aktivitas terbaru</p><h2>Penjualan terbaru</h2></div><Link className="text-link" href="/sales">Lihat semua →</Link></div>{sales.length ? <div className="activity-list">{sales.map((sale) => <div className="activity-row" key={sale.id}><span className="activity-icon">↗</span><div className="activity-main"><strong>{sale.saleNumber}</strong><span>{sale.paymentMethod}</span></div><strong className="activity-value">{formatCurrency(sale.subtotal)}</strong></div>)}</div> : <p className="muted empty-state">Belum ada transaksi penjualan.</p>}</div>
      <div className="panel"><div className="section-heading"><div><p className="eyebrow">Inventaris</p><h2>Stok perlu perhatian</h2></div><Link className="text-link" href="/stock">Kelola stok →</Link></div>{lowStock.length ? <div className="stock-alert-list">{lowStock.slice(0, 5).map((product) => <div className="stock-alert" key={product.id}><div><strong>{product.name}</strong><span>{product.sku}</span></div><b>{product.stock} <small>/ {product.minStock} {product.unit}</small></b></div>)}</div> : <p className="muted empty-state">Semua stok berada pada tingkat aman.</p>}</div>
    </div>
    <div className="quick-actions"><Link href="/products/new"><span>＋</span><div><strong>Tambah barang</strong><small>Daftarkan produk baru</small></div></Link><Link href="/stock"><span>◒</span><div><strong>Cek stok</strong><small>Lihat persediaan toko</small></div></Link><a href="/api/backup"><span>↓</span><div><strong>Backup database</strong><small>Simpan salinan data</small></div></a></div>
  </div>;
}
