"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

const saleSchema = z.object({
  payment: z.coerce.number().int().min(0),
  paymentMethod: z.enum(["Tunai", "Transfer", "QRIS"]),
});

export async function createSale(formData: FormData) {
  const actor = await (async () => { try { return await requireRole("admin", "kasir"); } catch { redirect("/login?error=Sesi%20tidak%20valid%20atau%20akses%20ditolak"); } })();
  const parsed = saleSchema.safeParse({ payment: formData.get("payment"), paymentMethod: formData.get("paymentMethod") });
  if (!parsed.success) redirect("/sales?error=Data%20pembayaran%20tidak%20valid.");

  const quantities = new Map<number, number>();
  const ids = formData.getAll("productId");
  const values = formData.getAll("quantity");
  ids.forEach((rawId, index) => {
    const id = Number(rawId);
    const quantity = Number(values[index] || 0);
    if (Number.isInteger(id) && id > 0 && Number.isInteger(quantity) && quantity > 0) {
      quantities.set(id, (quantities.get(id) ?? 0) + quantity);
    }
  });
  if (!quantities.size) redirect("/sales?error=Pilih%20setidaknya%20satu%20barang.");

  let result;
  try {
    result = await prisma.$transaction(async (tx) => {
      const items: { id: number; name: string; price: number; cost: number; quantity: number; lineTotal: number }[] = [];
      let subtotal = 0;
      for (const [id, quantity] of quantities) {
        const product = await tx.product.findUnique({ where: { id } });
        if (!product) throw new Error("Produk tidak ditemukan.");
        if (product.stock < quantity) throw new Error(`Stok ${product.name} tidak mencukupi.`);
        const lineTotal = product.price * quantity;
        subtotal += lineTotal;
        items.push({ id, name: product.name, price: product.price, cost: product.cost, quantity, lineTotal });
      }
      if (parsed.data.payment < subtotal) throw new Error("Pembayaran kurang dari total belanja.");
      if (parsed.data.paymentMethod !== "Tunai" && parsed.data.payment !== subtotal) throw new Error("Transfer dan QRIS harus sesuai total.");

      const sale = await tx.sale.create({
        data: {
          saleNumber: `TRX${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`,
          createdAt: new Date().toISOString(), subtotal, payment: parsed.data.payment,
          paymentMethod: parsed.data.paymentMethod, changeAmount: parsed.data.payment - subtotal,
          items: { create: items.map((item) => ({ productId: item.id, productName: item.name, quantity: item.quantity, unitPrice: item.price, unitCost: item.cost, lineTotal: item.lineTotal })) },
        },
      });
      for (const item of items) {
        const updated = await tx.product.updateMany({
          where: { id: item.id, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count !== 1) throw new Error(`Stok ${item.name} berubah. Muat ulang halaman lalu coba lagi.`);
      }
      return sale;
    });
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/stock");
    await writeAudit(actor, "CREATE", "sale", result.id, `${result.saleNumber} · ${result.subtotal}`);
  } catch (error) {
    redirect(`/sales?error=${encodeURIComponent(error instanceof Error ? error.message : "Transaksi gagal disimpan.")}`);
  }
  redirect(`/sales?success=${encodeURIComponent(`Transaksi ${result.saleNumber} berhasil disimpan.`)}`);
}
