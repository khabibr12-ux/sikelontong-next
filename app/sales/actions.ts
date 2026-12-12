"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { ensurePosSchema } from "@/lib/pos-schema";

const cartSchema = z.object({
  productId: z.number().int().positive(),
  unitId: z.number().int(),
  quantity: z.number().positive().finite(),
});
const saleSchema = z.object({
  cart: z.string().min(2),
  payment: z.coerce.number().int().min(0),
  paymentMethod: z.enum(["Tunai", "Transfer", "QRIS", "Hutang"]),
  discount: z.coerce.number().int().min(0).default(0),
  note: z.string().trim().max(500).default(""),
  customerId: z.coerce.number().int().positive().optional(),
  idempotencyKey: z.string().trim().min(8).max(80),
});

async function actorOrRedirect() {
  try {
    return await requireRole("admin", "kasir");
  } catch {
    redirect("/login?error=Sesi%20tidak%20valid%20atau%20akses%20ditolak");
  }
}

export async function createSale(formData: FormData) {
  const actor = await actorOrRedirect();
  await ensurePosSchema();
  const parsed = saleSchema.safeParse({
    cart: formData.get("cart"),
    payment: formData.get("payment"),
    paymentMethod: formData.get("paymentMethod"),
    discount: formData.get("discount") || 0,
    note: formData.get("note") || "",
    customerId: formData.get("customerId") ? Number(formData.get("customerId")) : undefined,
    idempotencyKey: formData.get("idempotencyKey"),
  });
  if (!parsed.success) redirect("/sales?error=Data%20transaksi%20tidak%20valid.");

  let cart: z.infer<typeof cartSchema>[];
  try {
    const raw = JSON.parse(parsed.data.cart) as unknown;
    cart = z.array(cartSchema).min(1).parse(raw);
  } catch {
    redirect("/sales?error=Keranjang%20tidak%20valid.");
  }

  try {
    const existing = await prisma.sale.findUnique({ where: { saleNumber: parsed.data.idempotencyKey } });
    if (existing) redirect(`/sales/${existing.id}/receipt`);

    const result = await prisma.$transaction(async (tx) => {
      const items: { productId: number; productName: string; unitName: string; quantity: number; baseQuantity: number; price: number; cost: number; lineTotal: number }[] = [];
      let subtotal = 0;
      for (const row of cart) {
        const product = await tx.product.findUnique({ where: { id: row.productId } });
        if (!product) throw new Error("Produk tidak ditemukan.");
        let unit: { name: string; price: number; conversion: number } | null = null;
        if (row.unitId > 0) {
          unit = await tx.productUnit.findFirst({ where: { id: row.unitId, productId: row.productId, active: true } });
        } else if (row.unitId === -row.productId) {
          unit = { name: product.unit || "pcs", price: product.price, conversion: 1 };
        }
        if (!unit) throw new Error(`Satuan untuk ${product.name} tidak ditemukan.`);
        if (!Number.isFinite(unit.conversion) || unit.conversion <= 0) throw new Error(`Konversi satuan ${product.name} tidak valid.`);
        const baseQuantity = row.quantity * unit.conversion;
        if (product.stock < baseQuantity) throw new Error(`Stok ${product.name} tidak mencukupi.`);
        const lineTotal = unit.price * row.quantity;
        subtotal += lineTotal;
        items.push({ productId: product.id, productName: product.name, unitName: unit.name, quantity: row.quantity, baseQuantity, price: unit.price, cost: product.cost, lineTotal });
      }

      const total = Math.max(0, subtotal - parsed.data.discount);
      if (parsed.data.paymentMethod === "Tunai" && parsed.data.payment < total) throw new Error("Pembayaran tunai kurang dari total belanja.");
      if (parsed.data.paymentMethod === "Hutang" && !parsed.data.customerId) throw new Error("Pilih pelanggan untuk transaksi hutang.");
      if (parsed.data.paymentMethod === "QRIS" && parsed.data.payment !== total) throw new Error("Nominal QRIS harus sesuai total transaksi.");
      if (parsed.data.paymentMethod === "Transfer" && parsed.data.payment !== total) throw new Error("Nominal transfer harus sesuai total transaksi.");

      let customerName = "";
      if (parsed.data.customerId) {
        const customer = await tx.customer.findUnique({ where: { id: parsed.data.customerId } });
        if (!customer) throw new Error("Pelanggan tidak ditemukan.");
        if (parsed.data.paymentMethod === "Hutang") {
          const outstanding = await tx.sale.aggregate({ where: { customerId: customer.id, status: "hutang" }, _sum: { subtotal: true } });
          const currentDebt = outstanding._sum.subtotal ?? 0;
          if (customer.creditLimit > 0 && currentDebt + total > customer.creditLimit) throw new Error("Transaksi melebihi batas hutang pelanggan.");
        }
        customerName = customer.name;
      }

      const status = parsed.data.paymentMethod === "Transfer" ? "pending_verification" : parsed.data.paymentMethod === "Hutang" ? "hutang" : parsed.data.paymentMethod === "QRIS" ? "demo_paid" : "paid";
      const sale = await tx.sale.create({
        data: {
          saleNumber: parsed.data.idempotencyKey,
          createdAt: new Date().toISOString(),
          subtotal: total,
          discount: parsed.data.discount,
          note: parsed.data.note,
          payment: parsed.data.payment,
          paymentMethod: parsed.data.paymentMethod,
          changeAmount: parsed.data.paymentMethod === "Tunai" ? parsed.data.payment - total : 0,
          status,
          customerId: parsed.data.customerId,
          customerName,
          cashierId: actor.id,
          cashierName: actor.displayName,
          items: { create: items.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            unitName: item.unitName,
            baseQuantity: item.baseQuantity,
            unitPrice: item.price,
            unitCost: item.cost,
            lineTotal: item.lineTotal,
          })) },
        },
      });

      if (status === "paid" || status === "hutang" || status === "demo_paid") {
        for (const item of items) {
          const updated = await tx.product.updateMany({ where: { id: item.productId, stock: { gte: item.baseQuantity } }, data: { stock: { decrement: item.baseQuantity } } });
          if (updated.count !== 1) throw new Error(`Stok ${item.productName} berubah. Muat ulang halaman lalu coba lagi.`);
        }
      }
      return sale;
    });
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/stock");
    revalidatePath("/sales");
    await writeAudit(actor, "CREATE", "sale", result.id, `${result.saleNumber} · ${result.subtotal} · ${result.status}`);
    redirect(`/sales/${result.id}/receipt`);
  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;
    redirect(`/sales?error=${encodeURIComponent(error instanceof Error ? error.message : "Transaksi gagal disimpan.")}`);
  }
}

export async function holdSale(formData: FormData) {
  await requireRole("admin", "kasir");
  await ensurePosSchema();
  const payload = String(formData.get("payload") || "");
  const total = Number(formData.get("total") || 0);
  if (!payload) redirect("/sales?error=Keranjang%20kosong.");
  const holdNumber = `HOLD-${Date.now()}-${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`;
  await prisma.heldSale.create({ data: { holdNumber, createdAt: new Date().toISOString(), payload, total } });
  revalidatePath("/sales");
  redirect(`/sales?success=${encodeURIComponent(`Transaksi ${holdNumber} ditunda.`)}`);
}

export async function deleteHeldSale(formData: FormData) {
  await requireRole("admin", "kasir");
  await ensurePosSchema();
  const id = Number(formData.get("id"));
  if (Number.isInteger(id) && id > 0) await prisma.heldSale.delete({ where: { id } });
  revalidatePath("/sales");
  redirect("/sales");
}

export async function createCustomer(formData: FormData) {
  await requireRole("admin", "kasir");
  await ensurePosSchema();
  const name = String(formData.get("name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const creditLimit = Number(formData.get("creditLimit") || 0);
  if (name.length < 2) redirect("/sales?error=Nama%20pelanggan%20minimal%202%20karakter.");
  await prisma.customer.create({ data: { name, phone, creditLimit: Number.isFinite(creditLimit) ? Math.max(0, creditLimit) : 0, createdAt: new Date().toISOString() } });
  revalidatePath("/sales");
  redirect("/sales?success=Pelanggan%20berhasil%20ditambahkan.");
}

export async function verifyTransfer(formData: FormData) {
  const actor = await requireRole("admin", "kasir");
  await ensurePosSchema();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id < 1) redirect("/sales?error=Transaksi%20tidak%20valid.");
  try {
    await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({ where: { id }, include: { items: true } });
      if (!sale) throw new Error("Transaksi tidak ditemukan.");
      if (sale.status !== "pending_verification") throw new Error("Transaksi transfer sudah diproses.");
      for (const item of sale.items) {
        if (item.productId) {
          const updated = await tx.product.updateMany({ where: { id: item.productId, stock: { gte: item.baseQuantity } }, data: { stock: { decrement: item.baseQuantity } } });
          if (updated.count !== 1) throw new Error(`Stok untuk ${item.productName} tidak mencukupi.`);
        }
      }
      await tx.sale.update({ where: { id }, data: { status: "paid" } });
    });
    await writeAudit(actor, "UPDATE", "sale", id, "Verifikasi transfer disetujui");
  } catch (error) {
    redirect(`/sales?error=${encodeURIComponent(error instanceof Error ? error.message : "Verifikasi gagal.")}`);
  }
  revalidatePath("/sales");
  redirect(`/sales/${id}/receipt?success=Transfer%20berhasil%20diverifikasi`);
}
