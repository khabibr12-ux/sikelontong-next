"use client";

import { useMemo, useRef, useState } from "react";
import { formatCurrency } from "@/lib/formatting";
import { CameraScanner } from "@/app/sales/camera-scanner";
import { createPurchase } from "./actions";

type Product = {
  id: number;
  name: string;
  sku: string;
  barcode: string | null;
  unit: string;
  stock: number;
  cost: number;
};
type Supplier = { id: number; name: string };

export function PurchaseForm({ products, suppliers }: { products: Product[]; suppliers: Supplier[] }) {
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [costs, setCosts] = useState(() => Object.fromEntries(products.map((product) => [product.id, product.cost])));
  const [scan, setScan] = useState("");
  const [message, setMessage] = useState("");
  const scanRef = useRef<HTMLInputElement>(null);
  const selected = useMemo(() => products.filter((product) => (quantities[product.id] ?? 0) > 0), [products, quantities]);
  const total = selected.reduce((sum, product) => sum + (costs[product.id] ?? 0) * quantities[product.id], 0);

  const scanProduct = (rawCode = scan) => {
    const code = rawCode.trim().toLowerCase();
    if (!code) return;
    const product = products.find((item) => item.sku.trim().toLowerCase() === code || item.barcode?.trim().toLowerCase() === code);
    if (!product) {
      setMessage("Barcode/SKU tidak ditemukan. Simpan barcode pada data barang terlebih dahulu.");
    } else {
      setQuantities((current) => ({ ...current, [product.id]: (current[product.id] ?? 0) + 1 }));
      setMessage(`${product.name} ditambahkan ke pembelian.`);
    }
    setScan("");
    scanRef.current?.focus();
  };

  return (
    <form action={createPurchase}>
      <div className="toolbar-row">
        <div className="form-group">
          <label htmlFor="supplierId">Supplier</label>
          <select className="field" id="supplierId" name="supplierId">
            <option value="">Tanpa supplier</option>
            {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="note">Catatan</label>
          <input className="field" id="note" name="note" placeholder="Contoh: stok mingguan" />
        </div>
      </div>
      <div className="scanner-box">
        <span className="scanner-icon">⌁</span>
        <div>
          <label htmlFor="purchase-barcode-scan">Scan barang pembelian</label>
          <small>Barcode produk atau SKU · scanner USB/Bluetooth tekan Enter</small>
        </div>
        <input
          ref={scanRef}
          className="field"
          id="purchase-barcode-scan"
          value={scan}
          onChange={(event) => setScan(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); scanProduct(); } }}
          placeholder="Arahkan scanner ke sini"
          autoComplete="off"
        />
      </div>
      <CameraScanner onScan={scanProduct} />
      {message && <p className="scan-message" role="status">{message}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Barang</th><th>Stok sekarang</th><th>Jumlah beli</th><th>Harga modal/unit</th></tr></thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>{product.name}<small className="muted">{product.sku}{product.barcode ? ` · ${product.barcode}` : ""}</small><input type="hidden" name="productId" value={product.id} /></td>
                <td>{product.stock} {product.unit}</td>
                <td><input className="field compact-field" name="quantity" type="number" min="0" value={quantities[product.id] ?? 0} onChange={(event) => setQuantities((current) => ({ ...current, [product.id]: Math.max(0, Number(event.target.value) || 0) }))} /></td>
                <td><input className="field compact-field" name="unitCost" type="number" min="0" value={costs[product.id] ?? 0} onChange={(event) => setCosts((current) => ({ ...current, [product.id]: Math.max(0, Number(event.target.value) || 0) }))} /></td>
              </tr>
            ))}
            {!products.length && <tr><td colSpan={4} className="muted">Belum ada barang untuk dibeli.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="form-actions">
        <strong>Total pembelian: {formatCurrency(total)}</strong>
        <button className="button button-primary" type="submit" disabled={!selected.length}>Simpan pembelian</button>
      </div>
    </form>
  );
}
