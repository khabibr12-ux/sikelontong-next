"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/formatting";
import { createReturn } from "./actions";

type Item = { id: number; productName: string; quantity: number; unitPrice: number };
type Sale = { id: number; saleNumber: string; createdAt: string; items: Item[] };
export function ReturnForm({ sales }: { sales: Sale[] }) {
  const [saleId, setSaleId] = useState(0);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const sale = sales.find((item) => item.id === saleId);
  const setSale = (value: number) => { setSaleId(value); setQuantities({}); };
  const total = sale?.items.reduce((sum, item) => sum + item.unitPrice * (quantities[item.id] || 0), 0) || 0;
  return <form action={createReturn} className="form-stack"><div className="form-group"><label htmlFor="saleId">Transaksi penjualan</label><select className="field" id="saleId" name="saleId" value={saleId || ""} onChange={(event) => setSale(Number(event.target.value))} required><option value="">Pilih transaksi</option>{sales.map((item) => <option key={item.id} value={item.id}>{item.saleNumber} · {new Date(item.createdAt).toLocaleString("id-ID")}</option>)}</select></div>{sale && <div className="return-items">{sale.items.map((item) => <div className="return-item" key={item.id}><div><strong>{item.productName}</strong><small>Terjual {item.quantity} · {formatCurrency(item.unitPrice)}</small><input type="hidden" name="saleItemId" value={item.id} /></div><input className="field quantity-field" name="quantity" type="number" min="0" max={item.quantity} step="0.001" value={quantities[item.id] || 0} onChange={(event) => setQuantities((current) => ({ ...current, [item.id]: Math.max(0, Math.min(item.quantity, Number(event.target.value) || 0)) }))} /></div>)}</div>}<div className="form-group"><label htmlFor="reason">Alasan retur</label><textarea className="field textarea" id="reason" name="reason" rows={3} placeholder="Contoh: barang rusak atau salah item" required /></div>{sale && <div className="return-total"><span>Nilai barang diretur</span><strong>{formatCurrency(total)}</strong></div>}<button className="button button-primary" type="submit" disabled={!sale || total <= 0}>Simpan retur</button></form>;
}
