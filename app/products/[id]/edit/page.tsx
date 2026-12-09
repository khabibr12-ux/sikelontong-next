import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateProduct } from "./actions";

type EditProductPageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

export default async function EditProductPage({ params, searchParams }: EditProductPageProps) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) notFound();
  const error = (await searchParams).error;

  return (
    <div>
      <div className="page-heading"><div><h1>Edit Barang</h1><p className="muted">Perbarui data harga dan stok.</p></div></div>
      {error && <div className="error" role="alert">{error}</div>}
      <div className="panel">
        <form action={updateProduct} encType="multipart/form-data">
          <input type="hidden" name="id" value={product.id} />
          <div className="form-grid">
            <div className="form-group"><label htmlFor="sku">SKU *</label><input className="field" id="sku" name="sku" defaultValue={product.sku} required /></div>
            <div className="form-group"><label htmlFor="barcode">Barcode</label><input className="field" id="barcode" name="barcode" defaultValue={product.barcode ?? ""} inputMode="numeric" autoComplete="off" placeholder="Scan atau masukkan barcode produk" /></div>
            <div className="form-group"><label htmlFor="name">Nama *</label><input className="field" id="name" name="name" defaultValue={product.name} required /></div>
            <div className="form-group"><label htmlFor="category">Kategori</label><input className="field" id="category" name="category" defaultValue={product.category} required /></div>
            <div className="form-group"><label htmlFor="unit">Satuan</label><input className="field" id="unit" name="unit" defaultValue={product.unit} required /></div>
            <div className="form-group"><label htmlFor="cost">Harga modal (Rp)</label><input className="field" id="cost" name="cost" type="number" min="0" defaultValue={product.cost} required /></div>
            <div className="form-group"><label htmlFor="price">Harga jual (Rp)</label><input className="field" id="price" name="price" type="number" min="0" defaultValue={product.price} required /></div>
            <div className="form-group"><label htmlFor="stock">Stok</label><input className="field" id="stock" name="stock" type="number" min="0" defaultValue={product.stock} required /></div>
            <div className="form-group"><label htmlFor="minStock">Batas minimum stok</label><input className="field" id="minStock" name="minStock" type="number" min="0" defaultValue={product.minStock} required /></div>
            <div className="form-group full"><label htmlFor="image">Ganti foto produk (PNG, JPG, WEBP — maksimal 5 MB)</label><input className="field" id="image" name="image" type="file" accept="image/png,image/jpeg,image/webp" /></div>
          </div>
          <div className="form-actions"><Link className="button button-secondary" href="/products">Batal</Link><button className="button button-primary" type="submit">Simpan perubahan</button></div>
        </form>
      </div>
    </div>
  );
}
