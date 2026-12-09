"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole, requireUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

function fail(message: string): never { redirect(`/suppliers?error=${encodeURIComponent(message)}`); }
function values(formData: FormData) { return { name: String(formData.get("name") || "").trim(), phone: String(formData.get("phone") || "").trim(), address: String(formData.get("address") || "").trim(), notes: String(formData.get("notes") || "").trim() }; }
async function admin() { try { await requireRole("admin"); return await requireUser(); } catch { redirect("/login?error=Akses%20admin%20diperlukan"); } }

export async function createSupplier(formData: FormData) { const actor = await admin(); const value = values(formData); if (value.name.length < 2 || value.name.length > 120) fail("Nama supplier harus berisi 2-120 karakter."); const supplier = await prisma.supplier.create({ data: { ...value, createdAt: new Date().toISOString() } }); await writeAudit(actor, "CREATE", "supplier", supplier.id, value.name); revalidatePath("/suppliers"); revalidatePath("/purchases"); redirect("/suppliers?success=Supplier%20berhasil%20ditambahkan."); }
export async function updateSupplier(formData: FormData) { const actor = await admin(); const id = Number(formData.get("id")); const value = values(formData); if (!Number.isInteger(id) || id < 1) fail("ID supplier tidak valid."); if (value.name.length < 2 || value.name.length > 120) fail("Nama supplier harus berisi 2-120 karakter."); await prisma.supplier.update({ where: { id }, data: value }); await writeAudit(actor, "UPDATE", "supplier", id, value.name); revalidatePath("/suppliers"); revalidatePath("/purchases"); redirect("/suppliers?success=Supplier%20berhasil%20diperbarui."); }
export async function deleteSupplier(formData: FormData) { const actor = await admin(); const id = Number(formData.get("id")); if (!Number.isInteger(id) || id < 1) fail("ID supplier tidak valid."); const supplier = await prisma.supplier.findUnique({ where: { id } }); if (!supplier) fail("Supplier tidak ditemukan."); await prisma.supplier.delete({ where: { id } }); await writeAudit(actor, "DELETE", "supplier", id, supplier.name); revalidatePath("/suppliers"); revalidatePath("/purchases"); redirect("/suppliers?success=Supplier%20berhasil%20dihapus."); }
