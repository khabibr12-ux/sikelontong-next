import { redirect } from "next/navigation";
import { ensureAuthSchema, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createUser, deleteUser } from "./actions";

export const dynamic = "force-dynamic";
type UsersPageProps = { searchParams: Promise<{ error?: string; success?: string }> };

export default async function UsersPage({ searchParams }: UsersPageProps) {
  try { await requireRole("admin"); } catch { redirect("/?error=Akses%20manajemen%20pengguna%20hanya%20untuk%20admin."); }
  await ensureAuthSchema();
  const params = await searchParams;
  const users = await prisma.user.findMany({ orderBy: { username: "asc" } });
  return <div><div className="page-heading"><div><p className="eyebrow">Kontrol akses</p><h1>Manajemen Pengguna</h1><p className="muted">Kelola akun dan hak akses tim toko.</p></div></div>{params.error && <div className="error" role="alert">{params.error}</div>}{params.success && <div className="success" role="status">{params.success}</div>}<div className="user-layout"><div className="panel"><div className="section-heading"><div><p className="eyebrow">Akun baru</p><h2>Tambah pengguna</h2></div></div><form action={createUser} className="form-stack"><div className="form-group"><label htmlFor="username">Username</label><input className="field" id="username" name="username" placeholder="contoh: kasir01" required /></div><div className="form-group"><label htmlFor="displayName">Nama tampilan</label><input className="field" id="displayName" name="displayName" placeholder="Nama pengguna" required /></div><div className="form-group"><label htmlFor="role">Role</label><select className="field" id="role" name="role" defaultValue="kasir"><option value="kasir">Kasir</option><option value="admin">Admin</option></select></div><div className="form-group"><label htmlFor="password">Password awal</label><input className="field" id="password" name="password" type="password" minLength={8} required /><small className="field-help">Minimal 8 karakter.</small></div><button className="button button-primary" type="submit">Buat pengguna</button></form></div><div className="panel"><div className="section-heading"><div><p className="eyebrow">Tim toko</p><h2>Pengguna aktif</h2></div><span className="count-pill">{users.length} akun</span></div><div className="user-list">{users.map((user) => <div className="user-row" key={user.id}><span className="user-avatar">{user.displayName.slice(0, 1).toUpperCase()}</span><div className="user-meta"><strong>{user.displayName}</strong><span>@{user.username}</span></div><span className={`role-pill ${user.role}`}>{user.role}</span><form action={deleteUser}><input type="hidden" name="id" value={user.id} /><button className="link-button danger-link" type="submit">Hapus</button></form></div>)}</div></div></div></div>;
}
