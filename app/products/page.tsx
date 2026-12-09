import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/formatting";
import { DeleteProductButton } from "@/app/components/delete-product-button";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
type ProductsPageProps = { searchParams: Promise<{ q?: string; error?: string }> };

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  await requireUser();
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const products = await prisma.product.findMany({
    where: query ? { OR: [{ sku: { contains: query } }, { barcode: { contains: query } }, { name: { contains: query } }, { category: { contains: query } }] } : undefined,
    orderBy: { name: "asc" }, include: { categoryRef: true },
  });
  return (
    <div>
      <div className="page-heading"><div><h1>Data Barang</h1><p className="muted">Kelola produk, harga, dan stok toko.</p></div><Link className="button button-primary page-heading-action" href="/products/new">Tambah barang</Link></div>
      {params.error && <div className="error" role="alert">{params.error}</div>}
      <div className="panel">
        <form method="get" className="product-toolbar"><input className="field" name="q" defaultValue={query} placeholder="Cari SKU, barcode, nama, atau kategori" /><button className="button button-secondary" type="submit">Cari</button></form>
        <div className="table-wrap"><table><thead><tr><th>Produk</th><th>SKU / Barcode</th><th>Kategori</th><th>Harga modal</th><th>Harga jual</th><th>Stok</th><th>Satuan</th><th>Aksi</th></tr></thead><tbody>
          {products.map((product) => <tr key={product.id}><td><div className="product-cell">{product.imagePath ? <img className="product-thumb" src={`/api/products/${product.id}/image`} alt="" /> : <span className="product-thumb product-initial">{product.name.slice(0, 1).toUpperCase()}</span>}<strong>{product.name}</strong></div></td><td>{product.sku}{product.barcode && <small className="muted" style={{ display: "block" }}>{product.barcode}</small>}</td><td>{product.categoryRef?.name ?? product.category}</td><td>{formatCurrency(product.cost)}</td><td>{formatCurrency(product.price)}</td><td>{product.stock}{product.stock <= product.minStock ? " ⚠" : ""}</td><td>{product.unit}</td><td><div className="product-actions"><Link href={`/products/${product.id}/edit`}>Edit</Link><DeleteProductButton id={product.id} name={product.name} /></div></td></tr>)}
          {products.length === 0 && <tr><td colSpan={8} className="muted">Belum ada barang yang cocok.</td></tr>}
        </tbody></table></div>
      </div>
    </div>
  );
}
