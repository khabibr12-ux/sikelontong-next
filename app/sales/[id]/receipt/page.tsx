import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/formatting";
import { PrintButton } from "./print-button";
import { verifyTransfer } from "../../actions";

export const dynamic = "force-dynamic";
type ReceiptProps = { params: Promise<{ id: string }> };

export default async function ReceiptPage({ params }: ReceiptProps) {
  await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sale = await prisma.sale.findUnique({ where: { id }, include: { items: true } });
  if (!sale) notFound();
  return (
    <div className="receipt-page">
      <div className="page-heading no-print">
        <div><p className="eyebrow">Transaksi selesai</p><h1>Struk Penjualan</h1><p className="muted">Struk digital siap dicetak atau disimpan sebagai PDF.</p></div>
        <div style={{ display: "flex", gap: 8 }}><PrintButton /><a className="button button-secondary" href="/sales">Transaksi baru</a></div>
      </div>
      <div className="receipt-card">
        <div className="receipt-head"><div className="receipt-logo">S</div><div><h2>SIKELONTONG</h2><span>Toko Cerdas, Usaha Lebih Maju</span></div></div>
        <div className="receipt-meta"><span>{sale.saleNumber}</span><span>{new Date(sale.createdAt).toLocaleString("id-ID")}</span></div>
        <div className="receipt-meta"><span>Kasir: {sale.cashierName || "-"}</span><span>Status: {sale.status}</span></div>
        {sale.customerName && <div className="receipt-meta"><span>Pelanggan: {sale.customerName}</span></div>}
        <div className="receipt-items">{sale.items.map((item) => <div className="receipt-item" key={item.id}><div><strong>{item.productName}</strong><span>{item.quantity} {item.unitName} × {formatCurrency(item.unitPrice)}</span></div><b>{formatCurrency(item.lineTotal)}</b></div>)}</div>
        <div className="receipt-totals">
          <div><span>Subtotal</span><strong>{formatCurrency(sale.subtotal + sale.discount)}</strong></div>
          <div><span>Diskon</span><strong>{formatCurrency(sale.discount)}</strong></div>
          <div><span>Total</span><strong>{formatCurrency(sale.subtotal)}</strong></div>
          <div><span>Pembayaran ({sale.paymentMethod})</span><strong>{formatCurrency(sale.payment)}</strong></div>
          {sale.paymentMethod === "Tunai" && <div><span>Kembalian</span><strong>{formatCurrency(sale.changeAmount)}</strong></div>}
        </div>
        {sale.note && <p className="receipt-thanks">Catatan: {sale.note}</p>}
        {sale.status === "demo_paid" && <p className="receipt-thanks">QRIS DEMO — tidak ada pembayaran nyata.</p>}
        {sale.status === "pending_verification" && <p className="receipt-thanks">Transfer menunggu verifikasi kasir/admin.</p>}
        {sale.status === "pending_verification" && <form action={verifyTransfer} className="no-print" style={{ marginTop: 12 }}><input type="hidden" name="id" value={sale.id} /><button className="button button-primary" type="submit" style={{ width: "100%" }}>Verifikasi transfer diterima</button></form>}
        <p className="receipt-thanks">Terima kasih telah berbelanja.</p>
      </div>
    </div>
  );
}
