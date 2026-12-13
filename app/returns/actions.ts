"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureReturnsSchema } from "@/lib/returns";
import { writeAudit } from "@/lib/audit";

export async function createReturn(formData: FormData) {
  const actor = await (async () => { try { return await requireRole("admin", "kasir"); } catch { redirect("/login?error=Sesi%20tidak%20valid%20atau%20akses%20ditolak"); } })();
  await ensureReturnsSchema();
  const saleId = Number(formData.get("saleId"));
  const reason = String(formData.get("reason") || "").trim();
  const ids = formData.getAll("saleItemId"); const quantities = formData.getAll("quantity");
  const requested = new Map<number, number>();
  ids.forEach((raw, index) => { const id = Number(raw); const quantity = Number(quantities[index] || 0); if (Number.isInteger(id) && id > 0 && Number.isFinite(quantity) && quantity > 0) requested.set(id, (requested.get(id) || 0) + quantity); });
  if (!Number.isInteger(saleId) || saleId < 1) redirect("/returns?error=Transaksi%20tidak%20valid.");
  if (!reason || reason.length > 200) redirect("/returns?error=Alasan%20retur%20wajib%20diisi%20dan%20maksimal%20200%20karakter.");
  if (!requested.size) redirect("/returns?error=Pilih%20setidaknya%20satu%20item%20untuk%20diretur.");
  let result;
  try {
    result = await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({ where: { id: saleId } });
      if (!sale) throw new Error("Transaksi tidak ditemukan.");
      if (sale.status !== "paid" && sale.status !== "hutang") throw new Error("Retur hanya dapat diproses untuk transaksi yang sudah dibayar atau dicatat sebagai hutang.");
      const details: { id: number; productId: number | null; productName: string; quantity: number; baseQuantity: number; unitPrice: number; lineTotal: number }[] = [];
      let total = 0;
      for (const [saleItemId, quantity] of requested) {
        const item = await tx.saleItem.findUnique({ where: { id: saleItemId } });
        if (!item || item.saleId !== saleId) throw new Error("Item retur tidak sesuai transaksi.");
        if (!Number.isFinite(item.quantity) || item.quantity <= 0) throw new Error(`Jumlah terjual untuk ${item.productName} tidak valid.`);
        const returned = await tx.purchaseReturnItem.aggregate({ where: { saleItemId }, _sum: { quantity: true } });
        const alreadyReturned = returned._sum.quantity || 0;
        if (alreadyReturned + quantity > item.quantity) throw new Error(`Jumlah retur ${item.productName} melebihi jumlah terjual.`);
        const lineTotal = Math.round(item.unitPrice * quantity); total += lineTotal;
        const baseQuantity = item.baseQuantity > 0
          ? item.baseQuantity * (quantity / item.quantity)
          : quantity;
        details.push({ id: item.id, productId: item.productId, productName: item.productName, quantity, baseQuantity, unitPrice: item.unitPrice, lineTotal });
      }
      const created = await tx.purchaseReturn.create({ data: { returnNumber: `RET${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`, createdAt: new Date().toISOString(), saleId, reason, total, items: { create: details.map((item) => ({ saleItemId: item.id, productId: item.productId, productName: item.productName, quantity: item.quantity, unitPrice: item.unitPrice, lineTotal: item.lineTotal })) } } });
      for (const item of details) if (item.productId) await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.baseQuantity } } });
      return created;
    });
    revalidatePath("/"); revalidatePath("/products"); revalidatePath("/stock"); revalidatePath("/sales"); revalidatePath("/returns"); revalidatePath("/reports");
    await writeAudit(actor, "CREATE", "return", result.id, `${result.returnNumber} · ${result.total}`);
  } catch (error) { redirect(`/returns?error=${encodeURIComponent(error instanceof Error ? error.message : "Retur gagal disimpan.")}`); }
  redirect(`/returns?success=${encodeURIComponent(`Retur ${result.returnNumber} berhasil disimpan dan stok dikembalikan.`)}`);
}
