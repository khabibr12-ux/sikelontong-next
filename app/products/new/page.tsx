import Link from "next/link";
import { createProduct } from "./actions";
import { prisma } from "@/lib/prisma";

type NewProductPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function NewProductPage({ searchParams }: NewProductPageProps) {
  const error = (await searchParams).error;
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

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
            <div className="form-group"><label htmlFor="category">Kategori</label><select className="field" id="category" name="category" defaultValue={categories[0]?.name ?? "Umum"} required>{categories.length === 0 && <option value="Umum">Umum</option>} {categories.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}</select></div>
            <div className="form-group"><label htmlFor="unit">Satuan</label><input className="field" id="unit" name="unit" defaultValue="pcs" /></div>
            <div className="form-group"><label htmlFor="cost">Harga modal (Rp) *</label><input className="field" id="cost" name="cost" type="number" min="0" required /></div>
            <div className="form-group"><label htmlFor="price">Harga jual (Rp) *</label><input className="field" id="price" name="price" type="number" min="0" required /></div>
            <div className="form-group"><label htmlFor="stock">Stok satuan dasar *</label><input className="field" id="stock" name="stock" type="number" min="0" step="0.001" defaultValue="0" required /></div>
            <div className="form-group"><label htmlFor="minStock">Batas minimum stok *</label><input className="field" id="minStock" name="minStock" type="number" min="0" step="0.001" defaultValue="5" required /></div>
            <div className="form-group full"><label>Satuan penjualan</label><div className="unit-admin-list">{[0, 1, 2].map((index) => <div className="unit-admin-row" key={index}><input className="field" name="unitName" defaultValue={index === 0 ? "pcs" : ""} placeholder={`Nama satuan ${index + 1}`} /><input className="field" name="unitPrice" type="number" min="0" placeholder="Harga jual" /><input className="field" name="unitConversion" type="number" min="0.001" step="0.001" defaultValue={index === 0 ? "1" : ""} placeholder="Konversi dasar" /></div>)}</div><small className="field-help">Isi satu atau beberapa satuan. Konversi kardus 40 berarti satu kardus = 40 satuan dasar.</small></div>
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
