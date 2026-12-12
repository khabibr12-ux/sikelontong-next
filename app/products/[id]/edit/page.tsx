import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateProduct } from "./actions";

type EditProductPageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

export default async function EditProductPage({ params, searchParams }: EditProductPageProps) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const product = await prisma.product.findUnique({ where: { id }, include: { units: true } });
  if (!product) notFound();
  const error = (await searchParams).error;
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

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
            <div className="form-group"><label htmlFor="category">Kategori</label><select className="field" id="category" name="category" defaultValue={product.category} required>{categories.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}</select></div>
            <div className="form-group"><label htmlFor="unit">Satuan</label><input className="field" id="unit" name="unit" defaultValue={product.unit} required /></div>
            <div className="form-group"><label htmlFor="cost">Harga modal (Rp)</label><input className="field" id="cost" name="cost" type="number" min="0" defaultValue={product.cost} required /></div>
            <div className="form-group"><label htmlFor="price">Harga jual (Rp)</label><input className="field" id="price" name="price" type="number" min="0" defaultValue={product.price} required /></div>
            <div className="form-group"><label htmlFor="stock">Stok (satuan dasar)</label><input className="field" id="stock" name="stock" type="number" min="0" step="0.001" defaultValue={product.stock} required /></div>
            <div className="form-group"><label htmlFor="minStock">Batas minimum stok</label><input className="field" id="minStock" name="minStock" type="number" min="0" step="0.001" defaultValue={product.minStock} required /></div>
            <div className="form-group full"><label>Satuan penjualan</label><div className="unit-admin-list">{product.units.map((unit) => <div className="unit-admin-row" key={unit.id}><input type="hidden" name="unitId" value={unit.id} /><input className="field" name="unitName" defaultValue={unit.name} placeholder="Nama satuan" required /><input className="field" name="unitPrice" type="number" min="0" defaultValue={unit.price} placeholder="Harga" required /><input className="field" name="unitConversion" type="number" min="0.001" step="0.001" defaultValue={unit.conversion} placeholder="Konversi" required /></div>)}
              {[0, 1, 2].map((index) => <div className="unit-admin-row" key={`new-${index}`}><input type="hidden" name="unitId" value="0" /><input className="field" name="unitName" placeholder={`Satuan tambahan ${index + 1}`} /><input className="field" name="unitPrice" type="number" min="0" placeholder="Harga" /><input className="field" name="unitConversion" type="number" min="0.001" step="0.001" placeholder="Konversi dasar" /></div>)}
            </div><small className="field-help">Contoh: kardus = 40, liter = 1, setengah kilogram = 0.5.</small></div>
            <div className="form-group full"><label htmlFor="image">Ganti foto produk (PNG, JPG, WEBP — maksimal 5 MB)</label><input className="field" id="image" name="image" type="file" accept="image/png,image/jpeg,image/webp" /></div>
          </div>
          <div className="form-actions"><Link className="button button-secondary" href="/products">Batal</Link><button className="button button-primary" type="submit">Simpan perubahan</button></div>
        </form>
      </div>
    </div>
  );
}
