"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { saveProductImage } from "@/lib/product-images";
import { requireRole, requireUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { ensurePosSchema } from "@/lib/pos-schema";

const productSchema = z.object({ sku: z.string().trim().min(1, "SKU wajib diisi.").max(80), barcode: z.string().trim().max(80).optional().or(z.literal("")), name: z.string().trim().min(1, "Nama barang wajib diisi.").max(200), category: z.string().trim().min(1).max(100).default("Umum"), unit: z.string().trim().min(1).max(40).default("pcs"), cost: z.coerce.number().int().min(0), price: z.coerce.number().int().min(0), stock: z.coerce.number().min(0), minStock: z.coerce.number().min(0) });
async function admin() { try { await requireRole("admin"); return await requireUser(); } catch { redirect("/login?error=Akses%20admin%20diperlukan"); } }

export async function createProduct(formData: FormData) {
  const actor = await admin();
  await ensurePosSchema();
  const parsed = productSchema.safeParse({ sku: formData.get("sku"), barcode: formData.get("barcode"), name: formData.get("name"), category: formData.get("category") || "Umum", unit: formData.get("unit") || "pcs", cost: formData.get("cost"), price: formData.get("price"), stock: formData.get("stock"), minStock: formData.get("minStock") });
  if (!parsed.success) redirect(`/products/new?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Data produk tidak valid.")}`);
  const category = await prisma.category.upsert({ where: { name: parsed.data.category }, update: {}, create: { name: parsed.data.category } });
  try {
    const imagePath = await saveProductImage(formData.get("image"));
    const product = await prisma.product.create({ data: { sku: parsed.data.sku, barcode: parsed.data.barcode || null, name: parsed.data.name, category: category.name, categoryId: category.id, unit: parsed.data.unit, imagePath, cost: parsed.data.cost, price: parsed.data.price, stock: parsed.data.stock, minStock: parsed.data.minStock, createdAt: new Date().toISOString() } });
    const unitNames = formData.getAll("unitName").map((value) => String(value).trim()).filter(Boolean);
    const unitPrices = formData.getAll("unitPrice");
    const unitConversions = formData.getAll("unitConversion");
    const unitRows = unitNames.map((name, index) => ({ name, price: Number(unitPrices[index] || parsed.data.price), conversion: Number(unitConversions[index] || 1) })).filter((unit) => unit.price >= 0 && unit.conversion > 0);
    for (const unit of unitRows) {
      await prisma.productUnit.create({ data: { productId: product.id, name: unit.name, price: unit.price, conversion: unit.conversion, active: true, createdAt: new Date().toISOString() } });
    }
    await writeAudit(actor, "CREATE", "product", product.id, `${product.sku} · ${product.name}`);
  } catch (error) { const message = error instanceof Error && error.message.includes("Unique constraint") ? "SKU atau barcode sudah digunakan." : error instanceof Error ? error.message : "Produk gagal disimpan."; redirect(`/products/new?error=${encodeURIComponent(message)}`); }
  revalidatePath("/"); revalidatePath("/products"); revalidatePath("/stock"); redirect("/products");
}

export async function deleteProduct(formData: FormData) {
  const actor = await admin(); const id = Number(formData.get("id")); if (!Number.isInteger(id) || id < 1) redirect("/products?error=ID%20barang%20tidak%20valid");
  const product = await prisma.product.findUnique({ where: { id } }); if (!product) redirect("/products?error=Barang%20tidak%20ditemukan.");
  try { await prisma.product.delete({ where: { id } }); } catch { redirect("/products?error=Barang%20tidak%20dapat%20dihapus."); }
  await writeAudit(actor, "DELETE", "product", id, `${product.sku} · ${product.name}`);
  revalidatePath("/"); revalidatePath("/products"); revalidatePath("/stock"); redirect("/products");
}
