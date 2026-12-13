"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { saveProductImage } from "@/lib/product-images";
import { requireRole, requireUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { ensurePosSchema } from "@/lib/pos-schema";

const updateSchema = z.object({ id: z.coerce.number().int().positive(), sku: z.string().trim().min(1).max(80), barcode: z.string().trim().max(80).optional().or(z.literal("")), name: z.string().trim().min(1).max(200), category: z.string().trim().min(1).max(100), unit: z.string().trim().min(1).max(40), cost: z.coerce.number().int().min(0), price: z.coerce.number().int().min(0), stock: z.coerce.number().min(0), minStock: z.coerce.number().min(0) });
async function admin() { try { await requireRole("admin"); return await requireUser(); } catch { redirect("/login?error=Akses%20admin%20diperlukan"); } }

export async function updateProduct(formData: FormData) {
  const actor = await admin(); const parsed = updateSchema.safeParse(Object.fromEntries(formData.entries()));
  await ensurePosSchema();
  if (!parsed.success) redirect(`/products/${formData.get("id")}/edit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Data tidak valid.")}`);
  const old = await prisma.product.findUnique({ where: { id: parsed.data.id } }); if (!old) redirect("/products?error=Barang%20tidak%20ditemukan.");
  const unitNames = formData.getAll("unitName").map((value) => String(value).trim());
  const unitPrices = formData.getAll("unitPrice");
  const unitConversions = formData.getAll("unitConversion");
  const units: { name: string; price: number; conversion: number }[] = [];
  for (let index = 0; index < unitNames.length; index += 1) {
    const name = unitNames[index];
    if (!name) continue;
    const priceValue = String(unitPrices[index] ?? "");
    const conversionValue = String(unitConversions[index] ?? "");
    const price = priceValue ? Number(priceValue) : parsed.data.price;
    const conversion = conversionValue ? Number(conversionValue) : 1;
    if (!Number.isInteger(price) || price < 0 || !Number.isFinite(conversion) || conversion <= 0) {
      redirect(`/products/${parsed.data.id}/edit?error=${encodeURIComponent("Harga dan konversi satuan tambahan tidak valid.")}`);
    }
    units.push({ name, price, conversion });
  }
  let product;
  try {
    const imagePath = await saveProductImage(formData.get("image"));
    const removeImage = formData.get("removeImage") === "1";
    product = await prisma.$transaction(async (tx) => {
      const category = await tx.category.upsert({ where: { name: parsed.data.category }, update: {}, create: { name: parsed.data.category } });
      const updatedProduct = await tx.product.update({ where: { id: parsed.data.id }, data: { sku: parsed.data.sku, barcode: parsed.data.barcode || null, name: parsed.data.name, category: category.name, categoryId: category.id, unit: parsed.data.unit, cost: parsed.data.cost, price: parsed.data.price, stock: parsed.data.stock, minStock: parsed.data.minStock, ...(imagePath ? { imagePath } : removeImage ? { imagePath: "" } : {}) } });
      await tx.productUnit.deleteMany({ where: { productId: updatedProduct.id } });
      for (const unit of units) {
        await tx.productUnit.create({ data: { productId: updatedProduct.id, ...unit, active: true, createdAt: new Date().toISOString() } });
      }
      return updatedProduct;
    });
  } catch (error) { const message = error instanceof Error && error.message.includes("Unique constraint") ? "SKU atau barcode sudah digunakan." : error instanceof Error ? error.message : "Barang gagal diperbarui."; redirect(`/products/${parsed.data.id}/edit?error=${encodeURIComponent(message)}`); }
  await writeAudit(actor, "UPDATE", "product", product.id, `${old.sku} → ${product.sku} · ${product.name}`);
  revalidatePath("/"); revalidatePath("/products"); revalidatePath("/stock"); redirect("/products");
}
