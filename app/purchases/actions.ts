"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/audit";

export async function createPurchase(formData: FormData) {
  const actor = await (async () => { try { return await requireRole("admin"); } catch { redirect("/login?error=Akses%20admin%20diperlukan"); } })();
  const ids = formData.getAll("productId");
  const quantities = formData.getAll("quantity");
  const costs = formData.getAll("unitCost");
  const items = ids.map((rawId, index) => ({ productId: Number(rawId), quantity: Number(quantities[index] || 0), unitCost: Number(costs[index] || 0) })).filter((item) => Number.isInteger(item.productId) && item.productId > 0 && Number.isInteger(item.quantity) && item.quantity > 0);
  if (!items.length) redirect("/purchases?error=Pilih%20setidaknya%20satu%20barang.");
  const supplierIdRaw = Number(formData.get("supplierId") || 0);
  let result;
  try {
    result = await prisma.$transaction(async (tx) => {
      let supplierName = "";
      if (supplierIdRaw) { const supplier = await tx.supplier.findUnique({ where: { id: supplierIdRaw } }); if (!supplier) throw new Error("Supplier tidak ditemukan."); supplierName = supplier.name; }
      const details: { id: number; name: string; quantity: number; unitCost: number; lineTotal: number; oldStock: number; oldCost: number }[] = [];
      let total = 0;
      for (const item of items) {
        if (item.unitCost < 0) throw new Error("Harga modal tidak boleh negatif.");
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product) throw new Error("Produk pembelian tidak ditemukan.");
        const lineTotal = item.quantity * item.unitCost; total += lineTotal;
        details.push({ id: product.id, name: product.name, quantity: item.quantity, unitCost: item.unitCost, lineTotal, oldStock: product.stock, oldCost: product.cost });
      }
      const purchase = await tx.purchase.create({ data: { purchaseNumber: `BELI${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`, createdAt: new Date().toISOString(), supplierId: supplierIdRaw || null, supplierName, total, note: String(formData.get("note") || ""), items: { create: details.map((item) => ({ productId: item.id, productName: item.name, quantity: item.quantity, unitCost: item.unitCost, lineTotal: item.lineTotal })) } } });
      for (const item of details) { const newStock = item.oldStock + item.quantity; const weightedCost = Math.round((item.oldStock * item.oldCost + item.lineTotal) / newStock); await tx.product.update({ where: { id: item.id }, data: { stock: newStock, cost: weightedCost } }); }
      return purchase;
    });
    revalidatePath("/"); revalidatePath("/products"); revalidatePath("/stock"); revalidatePath("/purchases");
    await writeAudit(actor, "CREATE", "purchase", result.id, `${result.purchaseNumber} · ${result.total}`);
  } catch (error) { redirect(`/purchases?error=${encodeURIComponent(error instanceof Error ? error.message : "Pembelian gagal disimpan.")}`); }
  redirect(`/purchases?success=${encodeURIComponent(`Pembelian ${result.purchaseNumber} berhasil disimpan.`)}`);
}
