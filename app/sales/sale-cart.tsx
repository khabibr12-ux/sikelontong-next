"use client";

import { useMemo, useRef, useState } from "react";
import { formatCurrency } from "@/lib/formatting";
import { createSale } from "./actions";
import { CameraScanner } from "./camera-scanner";

type Product = { id: number; name: string; sku: string; barcode: string | null; unit: string; price: number; stock: number };
export function SaleCart({ products }: { products: Product[] }) {
  const [search, setSearch] = useState("");
  const [scan, setScan] = useState("");
  const [scanMessage, setScanMessage] = useState("");
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [payment, setPayment] = useState(0);
  const [method, setMethod] = useState("Tunai");
  const scanRef = useRef<HTMLInputElement>(null);
  const filtered = products.filter((product) => `${product.name} ${product.sku} ${product.barcode ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  const selected = useMemo(() => products.filter((product) => (quantities[product.id] || 0) > 0), [products, quantities]);
  const total = selected.reduce((sum, product) => sum + product.price * (quantities[product.id] || 0), 0);
  const change = Math.max(0, payment - total);
  const setQuantity = (id: number, value: number, max: number) => setQuantities((current) => ({ ...current, [id]: Math.max(0, Math.min(max, Number.isFinite(value) ? value : 0)) }));
  const scanProduct = (rawCode = scan) => { const code = rawCode.trim().toLowerCase(); const product = products.find((item) => item.sku.toLowerCase() === code || item.barcode?.trim().toLowerCase() === code); if (!product) { setScanMessage("Barcode/SKU tidak ditemukan. Pastikan barcode sudah disimpan pada data barang."); return; } if ((quantities[product.id] || 0) >= product.stock) { setScanMessage("Stok produk sudah maksimal"); return; } setQuantity(product.id, (quantities[product.id] || 0) + 1, product.stock); setScan(""); setScanMessage(`${product.name} ditambahkan`); scanRef.current?.focus(); };

  return <form action={createSale} className="cart-layout">
    <div className="cart-products"><div className="cart-toolbar"><div><p className="eyebrow">Kasir</p><h2>Pilih barang</h2></div><input className="field" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, SKU, atau barcode…" /></div><div className="scanner-box"><span className="scanner-icon">⌁</span><div><label htmlFor="barcode-scan">Scan barcode / SKU</label><small>Gunakan scanner USB/Bluetooth, lalu tekan Enter</small></div><input ref={scanRef} className="field" id="barcode-scan" value={scan} onChange={(event) => setScan(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); scanProduct(); } }} placeholder="Arahkan scanner ke sini" autoComplete="off" /></div><CameraScanner onScan={scanProduct} />{scanMessage && <p className="scan-message">{scanMessage}</p>}<div className="product-picker">{filtered.map((product) => <div className={`picker-row ${(quantities[product.id] || 0) > 0 ? "selected" : ""}`} key={product.id}><div className="picker-info"><span className="product-initial product-thumb">{product.name.slice(0, 1).toUpperCase()}</span><div><strong>{product.name}</strong><small>{product.sku}{product.barcode ? ` · ${product.barcode}` : ""} · {product.stock} {product.unit} tersedia</small></div></div><div className="picker-price">{formatCurrency(product.price)}</div><input type="hidden" name="productId" value={product.id} /><input className="field quantity-field" name="quantity" type="number" min="0" max={product.stock} value={quantities[product.id] || 0} onChange={(event) => setQuantity(product.id, Number(event.target.value), product.stock)} /></div>)}{filtered.length === 0 && <p className="muted empty-state">Produk tidak ditemukan.</p>}</div></div>
    <aside className="cart-summary"><div className="summary-heading"><p className="eyebrow">Ringkasan</p><h2>Keranjang</h2></div><div className="cart-items">{selected.length ? selected.map((product) => <div className="cart-item" key={product.id}><span>{product.name} × {quantities[product.id]}</span><strong>{formatCurrency(product.price * quantities[product.id])}</strong></div>) : <p className="muted">Belum ada barang dipilih.</p>}</div><div className="summary-total"><span>Total belanja</span><strong>{formatCurrency(total)}</strong></div><div className="form-group"><label htmlFor="payment">Nominal pembayaran</label><input className="field" id="payment" name="payment" type="number" min="0" value={payment || ""} onChange={(event) => setPayment(Number(event.target.value))} required /></div><div className="form-group"><label htmlFor="paymentMethod">Metode pembayaran</label><select className="field" id="paymentMethod" name="paymentMethod" value={method} onChange={(event) => setMethod(event.target.value)}><option>Tunai</option><option>Transfer</option><option>QRIS</option></select></div><div className="change-row"><span>Kembalian</span><strong>{formatCurrency(change)}</strong></div><button className="button button-primary" type="submit" disabled={!selected.length || payment < total}>Simpan transaksi</button></aside>
  </form>;
}
