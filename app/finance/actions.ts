"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole, requireUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

function fail(message: string): never { redirect(`/finance?error=${encodeURIComponent(message)}`); }
function values(formData: FormData) { return { category: String(formData.get("category") || "").trim(), description: String(formData.get("description") || "").trim(), amount: Number(formData.get("amount") || 0) }; }
async function admin() { try { await requireRole("admin"); return await requireUser(); } catch { redirect("/login?error=Akses%20admin%20diperlukan"); } }

export async function createIncome(formData: FormData) { const actor = await admin(); const value = values(formData); if (!value.category || !value.description || !Number.isInteger(value.amount) || value.amount <= 0) fail("Kategori, keterangan, dan nominal pemasukan wajib diisi dengan benar."); const item = await prisma.income.create({ data: { ...value, createdAt: new Date().toISOString() } }); await writeAudit(actor, "CREATE", "finance", item.id, `Pemasukan · ${value.category} · ${value.amount}`); revalidatePath("/"); revalidatePath("/finance"); revalidatePath("/reports"); redirect("/finance?success=Pemasukan%20berhasil%20dicatat."); }
export async function createExpense(formData: FormData) { const actor = await admin(); const value = values(formData); if (!value.category || !value.description || !Number.isInteger(value.amount) || value.amount <= 0) fail("Kategori, keterangan, dan nominal pengeluaran wajib diisi dengan benar."); const item = await prisma.expense.create({ data: { ...value, createdAt: new Date().toISOString() } }); await writeAudit(actor, "CREATE", "finance", item.id, `Pengeluaran · ${value.category} · ${value.amount}`); revalidatePath("/"); revalidatePath("/finance"); revalidatePath("/reports"); redirect("/finance?success=Pengeluaran%20berhasil%20dicatat."); }
