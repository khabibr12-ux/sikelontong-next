import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/formatting";
import Link from "next/link";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function StockPage() {
  await requireUser();
  const products = await prisma.product.findMany({ orderBy: [{ stock: "asc" }, { name: "asc" }] });
  const lowStock = products.filter((product) => product.stock <= product.minStock);

  return (
    <div>
      <div className="page-heading"><div><h1>Stok Barang</h1><p className="muted">Pantau stok minimum dan nilai persediaan.</p></div><Link className="button button-primary page-heading-action" href="/products/new">Tambah barang</Link></div>
      <div className="stats-grid"><div className="panel"><div className="muted">Total produk</div><strong>{products.length}</strong></div><div className="panel"><div className="muted">Perlu restock</div><strong>{lowStock.length}</strong></div><div className="panel"><div className="muted">Nilai modal stok</div><strong>{formatCurrency(products.reduce((sum, product) => sum + product.stock * product.cost, 0))}</strong></div></div>
      <div className="panel"><div className="table-wrap"><table><thead><tr><th>SKU</th><th>Barang</th><th>Stok</th><th>Minimum</th><th>Harga modal</th><th>Status</th><th></th></tr></thead><tbody>{products.map((product) => <tr key={product.id}><td>{product.sku}</td><td>{product.name}</td><td>{product.stock} {product.unit}</td><td>{product.minStock}</td><td>{formatCurrency(product.cost)}</td><td>{product.stock <= product.minStock ? "Perlu restock" : "Aman"}</td><td><Link href={`/products/${product.id}/edit`}>Edit</Link></td></tr>)}{products.length === 0 && <tr><td colSpan={7} className="muted">Belum ada data stok.</td></tr>}</tbody></table></div></div>
    </div>
  );
}
