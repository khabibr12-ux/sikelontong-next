"use client";

import { useMemo, useState } from "react";
import { formatCurrency } from "@/lib/formatting";
import { createSale, deleteHeldSale, holdSale } from "./actions";
import { CameraScanner } from "./camera-scanner";

type Unit = { id: number; name: string; price: number; conversion: number };
type Product = { id: number; name: string; sku: string; barcode: string | null; unit: string; price: number; stock: number; imagePath: string; category: string; categoryId: number | null; categoryRef?: { name: string } | null; units: Unit[] };
type Category = { id: number; name: string };
type Customer = { id: number; name: string; phone: string; creditLimit: number };
type HeldSale = { id: number; holdNumber: string; createdAt: string; payload: string; total: number };
type CartRow = { productId: number; unitId: number; unitName: string; name: string; imagePath: string; quantity: number; price: number; conversion: number; stock: number };

export function SaleCart({ products, categories, customers, heldSales, paymentSettings }: { products: Product[]; categories: Category[]; customers: Customer[]; heldSales: HeldSale[]; paymentSettings: Record<string, string> }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const [cart, setCart] = useState<CartRow[]>([]);
  const [discount, setDiscount] = useState(0);
  const [note, setNote] = useState("");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [method, setMethod] = useState("Tunai");
  const [payment, setPayment] = useState(0);
  const [customerId, setCustomerId] = useState("");
  const [unitProduct, setUnitProduct] = useState<Product | null>(null);
  const [unitId, setUnitId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [heldOpen, setHeldOpen] = useState(false);
  const [idempotencyKey] = useState(() => `TRX-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const filtered = useMemo(() => products.filter((product) => {
    const matchesSearch = `${product.name} ${product.sku} ${product.barcode ?? ""}`.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === "Semua" || product.categoryRef?.name === category || product.category === category;
    return matchesSearch && matchesCategory;
  }), [products, search, category]);

  const subtotal = cart.reduce((sum, row) => sum + row.price * row.quantity, 0);
  const total = Math.max(0, subtotal - discount);
  const change = Math.max(0, payment - total);

  const unitsFor = (product: Product): Unit[] => product.units.length
    ? product.units
    : [{ id: -product.id, name: product.unit || "pcs", price: product.price, conversion: 1 }];

  const openUnitPicker = (product: Product) => {
    const units = unitsFor(product);
    setUnitProduct(product);
    setUnitId(String(units[0].id));
    setQuantity("1");
  };

  const addUnitToCart = () => {
    if (!unitProduct) return;
    const unit = unitsFor(unitProduct).find((item) => String(item.id) === unitId);
    const value = Number(quantity);
    if (!unit || !Number.isFinite(value) || value <= 0) return;
    const baseQuantity = value * unit.conversion;
    const existingProductBase = cart
      .filter((row) => row.productId === unitProduct.id)
      .reduce((sum, row) => sum + row.quantity * row.conversion, 0);
    const existing = cart.find((row) => row.productId === unitProduct.id && row.unitId === unit.id);
    if (unitProduct.stock < existingProductBase + baseQuantity) return;
    setCart((current) => existing
      ? current.map((row) => row.productId === unitProduct.id && row.unitId === unit.id ? { ...row, quantity: row.quantity + value } : row)
      : [...current, { productId: unitProduct.id, unitId: unit.id, unitName: unit.name, name: unitProduct.name, imagePath: unitProduct.imagePath, quantity: value, price: unit.price, conversion: unit.conversion, stock: unitProduct.stock }]);
    setUnitProduct(null);
  };

  const adjustCart = (index: number, delta: number) => setCart((current) => current.map((row, rowIndex) => {
    if (rowIndex !== index) return row;
    const next = row.quantity + delta;
    if (next <= 0) return row;
    const otherUnitsBase = current.reduce((sum, candidate, candidateIndex) => (
      candidateIndex !== index && candidate.productId === row.productId
        ? sum + candidate.quantity * candidate.conversion
        : sum
    ), 0);
    if (otherUnitsBase + next * row.conversion > row.stock) return row;
    return { ...row, quantity: next };
  }));

  const removeCart = (index: number) => setCart((current) => current.filter((_, rowIndex) => rowIndex !== index));

  const scanProduct = (rawCode: string) => {
    const code = rawCode.trim().toLowerCase();
    const product = products.find((item) => item.sku.toLowerCase() === code || item.barcode?.trim().toLowerCase() === code);
    if (product) openUnitPicker(product);
  };

  const cartJson = JSON.stringify(cart.map(({ productId, unitId, quantity }) => ({ productId, unitId, quantity })));
  const holdPayload = JSON.stringify({ cart, discount, note });

  const restoreHeld = (held: HeldSale) => {
    try {
      const payload = JSON.parse(held.payload) as { cart?: CartRow[]; discount?: number; note?: string };
      if (Array.isArray(payload.cart)) setCart(payload.cart);
      setDiscount(payload.discount ?? 0);
      setNote(payload.note ?? "");
      setHeldOpen(false);
    } catch {
      setHeldOpen(false);
    }
  };

  return (
    <div className="pos-layout">
      <aside className="pos-categories">
        <div className="pos-sidebar-title"><span>Menu</span><strong>Kategori</strong></div>
        <button className={category === "Semua" ? "category-item active" : "category-item"} onClick={() => setCategory("Semua")}>Semua produk</button>
        {categories.map((item) => <button key={item.id} className={category === item.name ? "category-item active" : "category-item"} onClick={() => setCategory(item.name)}>{item.name}</button>)}
        {!categories.length && ["Beras", "Minyak dan gula", "Makanan dan minuman", "Bahan dapur", "Kebutuhan rumah tangga", "Produk lainnya"].map((name) => <button key={name} className="category-item" onClick={() => setCategory(name)}>{name}</button>)}
      </aside>

      <main className="pos-catalog">
        <div className="pos-search-row">
          <div className="pos-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, SKU, atau barcode…" /></div>
          <CameraScanner onScan={scanProduct} />
          <button type="button" className="hold-list-button" onClick={() => setHeldOpen(true)}>Tertunda <b>{heldSales.length}</b></button>
        </div>
        <div className="pos-product-grid">
          {filtered.map((product) => {
            const units = unitsFor(product);
            return (
              <button type="button" className="pos-product-card" key={product.id} onClick={() => openUnitPicker(product)}>
                <div className="pos-product-image">
                  {product.imagePath ? <img src={`/api/products/${product.id}/image`} alt={product.name} /> : <span>{product.name.slice(0, 1).toUpperCase()}</span>}
                  <b>{units.length > 1 ? `${units.length} satuan` : units[0].name}</b>
                </div>
                <div className="pos-product-info"><strong>{product.name}</strong><div><b>{formatCurrency(units[0].price)}</b><span>Stok {product.stock} {product.unit}</span></div></div>
              </button>
            );
          })}
          {filtered.length === 0 && <div className="pos-empty"><strong>Produk tidak ditemukan</strong><span>Coba kata kunci atau kategori lain.</span></div>}
        </div>
      </main>

      <aside className="pos-cart">
        <div className="pos-cart-head"><div><span>Pesanan</span><strong>Keranjang</strong></div><button type="button" onClick={() => setCart([])}>Hapus</button></div>
        <div className="pos-cart-items">
          {cart.map((row, index) => (
            <div className="pos-cart-row" key={`${row.productId}-${row.unitId}`}>
              <div className="pos-cart-thumb">{row.imagePath ? <img src={`/api/products/${row.productId}/image`} alt="" /> : <span>{row.name.slice(0, 1)}</span>}</div>
              <div className="pos-cart-detail"><strong>{row.name}</strong><span>{row.quantity} {row.unitName} × {formatCurrency(row.price)}</span><div className="pos-cart-controls"><button type="button" onClick={() => adjustCart(index, -1)}>−</button><b>{row.quantity}</b><button type="button" onClick={() => adjustCart(index, 1)}>+</button><button type="button" className="remove" onClick={() => removeCart(index)}>Hapus</button></div></div>
              <b className="pos-line-total">{formatCurrency(row.price * row.quantity)}</b>
            </div>
          ))}
          {cart.length === 0 && <div className="pos-empty cart"><strong>Keranjang kosong</strong><span>Pilih produk untuk memulai transaksi.</span></div>}
        </div>
        <div className="pos-cart-footer">
          <div className="pos-summary-row"><span>Subtotal</span><b>{formatCurrency(subtotal)}</b></div>
          <div className="pos-summary-row discount"><label>Diskon (Rp)</label><input type="number" min="0" value={discount || ""} onChange={(event) => setDiscount(Math.max(0, Number(event.target.value) || 0))} /></div>
          <textarea className="pos-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Catatan transaksi…" />
          <div className="pos-summary-total"><span>Total</span><strong>{formatCurrency(total)}</strong></div>
          <div className="pos-cart-actions">
            <form action={holdSale}><input type="hidden" name="payload" value={holdPayload} /><input type="hidden" name="total" value={total} /><button type="submit" className="hold-button" disabled={!cart.length}>Tunda</button></form>
            <button type="button" className="pay-button" disabled={!cart.length} onClick={() => { setPayment(total); setPaymentOpen(true); }}>Bayar</button>
          </div>
        </div>
      </aside>

      {unitProduct && <div className="pos-modal-backdrop" role="presentation" onMouseDown={() => setUnitProduct(null)}><div className="pos-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><div className="pos-modal-head"><div><span>Pilih satuan</span><strong>{unitProduct.name}</strong></div><button type="button" onClick={() => setUnitProduct(null)}>×</button></div><div className="form-grid pos-unit-grid">{unitsFor(unitProduct).map((unit) => <button type="button" key={unit.id} className={String(unit.id) === unitId ? "unit-option active" : "unit-option"} onClick={() => setUnitId(String(unit.id))}><strong>{unit.name}</strong><span>{formatCurrency(unit.price)}</span><small>Konversi {unit.conversion} satuan dasar</small></button>)}</div><div className="form-group"><label htmlFor="pos-unit-qty">Kuantitas</label><input id="pos-unit-qty" className="field" type="number" min="0.001" step="0.001" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></div><button type="button" className="button button-primary pos-add-button" onClick={addUnitToCart}>Tambah ke keranjang</button></div></div>}

      {paymentOpen && <div className="pos-modal-backdrop" role="presentation" onMouseDown={() => setPaymentOpen(false)}><form action={createSale} className="pos-modal payment-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><div className="pos-modal-head"><div><span>Pembayaran</span><strong>{formatCurrency(total)}</strong></div><button type="button" onClick={() => setPaymentOpen(false)}>×</button></div><input type="hidden" name="cart" value={cartJson} /><input type="hidden" name="discount" value={discount} /><input type="hidden" name="note" value={note} /><input type="hidden" name="idempotencyKey" value={idempotencyKey} /><div className="payment-methods">{["Tunai", ...(paymentSettings.qris_enabled !== "false" ? ["QRIS"] : []), "Transfer", "Hutang"].map((item) => <button type="button" key={item} className={method === item ? "active" : ""} onClick={() => setMethod(item)}>{item}</button>)}</div><input type="hidden" name="paymentMethod" value={method} />
        {method === "Tunai" && <><div className="form-group"><label htmlFor="payment-cash">Uang diterima</label><input id="payment-cash" className="field" name="payment" type="number" min="0" value={payment || ""} onChange={(event) => setPayment(Number(event.target.value) || 0)} /></div><div className="payment-change"><span>Kembalian</span><strong>{formatCurrency(change)}</strong></div></>}
        {method === "QRIS" && <><input type="hidden" name="payment" value={total} /><div className="qris-demo">{paymentSettings.qris_image ? <img className="qris-setting-preview" src="/api/settings/qris" alt="QRIS toko" /> : <div className="qris-box"><span>QRIS</span><b>Belum diatur</b></div>}<strong>{formatCurrency(total)}</strong><p>Gunakan QRIS toko atau konfirmasi pembayaran sesuai prosedur.</p></div></>}
        {method === "Transfer" && <><input type="hidden" name="payment" value={total} /><div className="transfer-info"><span>Rekening toko</span><strong>{paymentSettings.bank_name || "Bank belum diatur"} • {paymentSettings.bank_account || "-"}</strong><small>Atas nama {paymentSettings.account_name || "SIKELONTONG"}</small></div><div className="form-group"><label>Jumlah transfer</label><input className="field" value={formatCurrency(total)} readOnly /></div><p className="field-help">Status transaksi akan menunggu verifikasi kasir/admin.</p></>}
        {method === "Hutang" && <><input type="hidden" name="payment" value={total} /><input type="hidden" name="customerId" value={customerId} /><div className="form-group"><label htmlFor="customer">Pelanggan</label><select id="customer" className="field" value={customerId} onChange={(event) => setCustomerId(event.target.value)} required><option value="">Pilih pelanggan</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}{customer.creditLimit ? ` · Limit ${formatCurrency(customer.creditLimit)}` : ""}</option>)}</select></div><p className="field-help">Pelanggan baru dapat ditambahkan melalui modul pengguna/database sebelum transaksi hutang.</p></>}
        <button type="submit" className="button button-primary pos-pay-submit" disabled={(method === "Tunai" && payment < total) || (method === "Hutang" && !customerId)}>{method === "Transfer" ? "Simpan menunggu verifikasi" : "Selesaikan transaksi"}</button>
      </form></div>}

      {heldOpen && <div className="pos-modal-backdrop" role="presentation" onMouseDown={() => setHeldOpen(false)}><div className="pos-modal held-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><div className="pos-modal-head"><div><span>Transaksi</span><strong>Tertunda</strong></div><button type="button" onClick={() => setHeldOpen(false)}>×</button></div><div className="held-list">{heldSales.map((held) => <div className="held-row" key={held.id}><div><strong>{held.holdNumber}</strong><span>{new Date(held.createdAt).toLocaleString("id-ID")}</span></div><b>{formatCurrency(held.total)}</b><button type="button" onClick={() => restoreHeld(held)}>Buka</button><form action={deleteHeldSale}><input type="hidden" name="id" value={held.id} /><button type="submit">Hapus</button></form></div>)}{heldSales.length === 0 && <p className="muted">Belum ada transaksi tertunda.</p>}</div></div></div>}
    </div>
  );
}
