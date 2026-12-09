"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ensureAuthSchema, requireRole, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/audit";

function back(message: string): never { redirect(`/users?error=${encodeURIComponent(message)}`); }

export async function createUser(formData: FormData) {
  let actor;
  try { actor = await requireRole("admin"); } catch { redirect("/login?error=Akses%20admin%20diperlukan"); }
  await ensureAuthSchema();
  const username = String(formData.get("username") || "").trim().toLowerCase();
  const displayName = String(formData.get("displayName") || "").trim();
  const password = String(formData.get("password") || "");
  const role = String(formData.get("role") || "kasir");
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) back("Username 3-40 karakter dan hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau tanda hubung.");
  if (displayName.length < 2 || displayName.length > 80) back("Nama tampilan harus berisi 2-80 karakter.");
  if (password.length < 8) back("Password minimal 8 karakter.");
  if (role !== "admin" && role !== "kasir") back("Role tidak valid.");
  let created;
  try {
    created = await prisma.user.create({ data: { username, displayName, role, passwordHash: await bcrypt.hash(password, 12), createdAt: new Date().toISOString() } });
  } catch (error) { back(error instanceof Error && error.message.includes("Unique constraint") ? "Username sudah digunakan." : "Pengguna gagal dibuat."); }
  try { await writeAudit(actor, "CREATE", "user", created.id, `${created.username} · ${created.role}`); } catch { /* Account creation remains successful if audit storage is unavailable. */ }
  revalidatePath("/users");
  redirect("/users?success=Pengguna%20berhasil%20dibuat.");
}

export async function deleteUser(formData: FormData) {
  try { await requireRole("admin"); } catch { redirect("/login?error=Akses%20admin%20diperlukan"); }
  await ensureAuthSchema();
  const current = await requireUser();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id < 1) back("ID pengguna tidak valid.");
  if (id === current.id) back("Akun yang sedang digunakan tidak dapat dihapus.");
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) back("Pengguna tidak ditemukan.");
  if (target.role === "admin" && await prisma.user.count({ where: { role: "admin" } }) <= 1) back("Admin terakhir tidak dapat dihapus.");
  await prisma.user.delete({ where: { id } });
  await writeAudit(current, "DELETE", "user", id, `${target.username} · ${target.role}`);
  revalidatePath("/users");
  redirect("/users?success=Pengguna%20berhasil%20dihapus.");
}

export async function changePassword(formData: FormData) {
  const current = await requireUser();
  await ensureAuthSchema();
  const oldPassword = String(formData.get("oldPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const confirmation = String(formData.get("confirmation") || "");
  const user = await prisma.user.findUnique({ where: { id: current.id } });
  if (!user || !(await bcrypt.compare(oldPassword, user.passwordHash))) redirect("/account/password?error=Password%20lama%20salah.");
  if (newPassword.length < 8) redirect("/account/password?error=Password%20baru%20minimal%208%20karakter.");
  if (newPassword !== confirmation) redirect("/account/password?error=Konfirmasi%20password%20tidak%20sama.");
  await prisma.user.update({ where: { id: current.id }, data: { passwordHash: await bcrypt.hash(newPassword, 12) } });
  await writeAudit(current, "CHANGE_PASSWORD", "user", current.id, "Password diubah");
  redirect("/account/password?success=Password%20berhasil%20diubah.");
}
