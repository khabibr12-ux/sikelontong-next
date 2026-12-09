import Link from "next/link";
import { createProduct } from "./actions";

type NewProductPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function NewProductPage({ searchParams }: NewProductPageProps) {
  const error = (await searchParams).error;

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Tambah Barang</h1>
          <p className="muted">Tambahkan produk baru ke inventaris.</p>
        </div>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      <div className="panel">
        <form action={createProduct} encType="multipart/form-data">
          <div className="form-grid">
            <div className="form-group"><label htmlFor="sku">Kode barang / SKU *</label><input className="field" id="sku" name="sku" required /></div>
            <div className="form-group"><label htmlFor="barcode">Barcode</label><input className="field" id="barcode" name="barcode" inputMode="numeric" autoComplete="off" placeholder="Scan atau masukkan barcode produk" /></div>
            <div className="form-group"><label htmlFor="name">Nama barang *</label><input className="field" id="name" name="name" required /></div>
            <div className="form-group"><label htmlFor="category">Kategori</label><input className="field" id="category" name="category" defaultValue="Umum" /></div>
            <div className="form-group"><label htmlFor="unit">Satuan</label><input className="field" id="unit" name="unit" defaultValue="pcs" /></div>
            <div className="form-group"><label htmlFor="cost">Harga modal (Rp) *</label><input className="field" id="cost" name="cost" type="number" min="0" required /></div>
            <div className="form-group"><label htmlFor="price">Harga jual (Rp) *</label><input className="field" id="price" name="price" type="number" min="0" required /></div>
            <div className="form-group"><label htmlFor="stock">Stok *</label><input className="field" id="stock" name="stock" type="number" min="0" defaultValue="0" required /></div>
            <div className="form-group"><label htmlFor="minStock">Batas minimum stok *</label><input className="field" id="minStock" name="minStock" type="number" min="0" defaultValue="5" required /></div>
            <div className="form-group full"><label htmlFor="image">Foto produk (PNG, JPG, WEBP — maksimal 5 MB)</label><input className="field" id="image" name="image" type="file" accept="image/png,image/jpeg,image/webp" /></div>
          </div>
          <div className="form-actions">
            <Link className="button button-secondary" href="/products">Batal</Link>
            <button className="button button-primary" type="submit">Simpan barang</button>
          </div>
        </form>
      </div>
    </div>
  );
}
