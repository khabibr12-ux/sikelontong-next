import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/formatting";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";
type ReceiptProps = { params: Promise<{ id: string }> };

export default async function ReceiptPage({ params }: ReceiptProps) {
  await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sale = await prisma.sale.findUnique({ where: { id }, include: { items: true } });
  if (!sale) notFound();
  return <div className="receipt-page"><div className="page-heading no-print"><div><p className="eyebrow">Transaksi selesai</p><h1>Struk Penjualan</h1><p className="muted">Struk siap dicetak untuk pelanggan.</p></div><PrintButton /></div><div className="receipt-card"><div className="receipt-head"><div className="receipt-logo">S</div><div><h2>SIKELONTONG</h2><span>Toko Cerdas, Usaha Lebih Maju</span></div></div><div className="receipt-meta"><span>{sale.saleNumber}</span><span>{new Date(sale.createdAt).toLocaleString("id-ID")}</span></div><div className="receipt-items">{sale.items.map((item) => <div className="receipt-item" key={item.id}><div><strong>{item.productName}</strong><span>{item.quantity} × {formatCurrency(item.unitPrice)}</span></div><b>{formatCurrency(item.lineTotal)}</b></div>)}</div><div className="receipt-totals"><div><span>Total</span><strong>{formatCurrency(sale.subtotal)}</strong></div><div><span>Pembayaran ({sale.paymentMethod})</span><strong>{formatCurrency(sale.payment)}</strong></div><div><span>Kembalian</span><strong>{formatCurrency(sale.changeAmount)}</strong></div></div><p className="receipt-thanks">Terima kasih telah berbelanja.</p></div></div>;
}
