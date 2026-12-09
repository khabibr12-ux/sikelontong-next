"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole, requireUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

function fail(message: string): never { redirect(`/categories?error=${encodeURIComponent(message)}`); }
function categoryName(formData: FormData) { return String(formData.get("name") || "").trim(); }
async function admin() { try { await requireRole("admin"); return await requireUser(); } catch { redirect("/login?error=Akses%20admin%20diperlukan"); } }

export async function createCategory(formData: FormData) {
  const actor = await admin(); const name = categoryName(formData);
  if (name.length < 2 || name.length > 80) fail("Nama kategori harus berisi 2-80 karakter.");
  try { const category = await prisma.category.create({ data: { name } }); await writeAudit(actor, "CREATE", "category", category.id, name); } catch (error) { fail(error instanceof Error && error.message.includes("Unique constraint") ? "Kategori sudah ada." : "Kategori gagal dibuat."); }
  revalidatePath("/categories"); revalidatePath("/products"); redirect("/categories?success=Kategori%20berhasil%20ditambahkan.");
}

export async function updateCategory(formData: FormData) {
  const actor = await admin(); const id = Number(formData.get("id")); const name = categoryName(formData);
  if (!Number.isInteger(id) || id < 1) fail("ID kategori tidak valid.");
  if (name.length < 2 || name.length > 80) fail("Nama kategori harus berisi 2-80 karakter.");
  const existing = await prisma.category.findUnique({ where: { id } }); if (!existing) fail("Kategori tidak ditemukan.");
  try { await prisma.$transaction(async (tx) => { await tx.category.update({ where: { id }, data: { name } }); await tx.product.updateMany({ where: { categoryId: id }, data: { category: name } }); }); await writeAudit(actor, "UPDATE", "category", id, `${existing.name} → ${name}`); } catch (error) { fail(error instanceof Error && error.message.includes("Unique constraint") ? "Kategori sudah ada." : "Kategori gagal diperbarui."); }
  revalidatePath("/categories"); revalidatePath("/products"); redirect("/categories?success=Kategori%20berhasil%20diperbarui.");
}

export async function deleteCategory(formData: FormData) {
  const actor = await admin(); const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id < 1) fail("ID kategori tidak valid.");
  const category = await prisma.category.findUnique({ where: { id } }); if (!category) fail("Kategori tidak ditemukan.");
  if (category.name.toLowerCase() === "umum") fail("Kategori Umum tidak dapat dihapus.");
  const fallback = await prisma.category.upsert({ where: { name: "Umum" }, update: {}, create: { name: "Umum" } });
  await prisma.$transaction(async (tx) => { await tx.product.updateMany({ where: { categoryId: id }, data: { categoryId: fallback.id, category: fallback.name } }); await tx.category.delete({ where: { id } }); });
  await writeAudit(actor, "DELETE", "category", id, `${category.name} → Umum`);
  revalidatePath("/categories"); revalidatePath("/products"); redirect("/categories?success=Kategori%20dihapus%20dan%20produk%20dipindahkan%20ke%20Umum.");
}
