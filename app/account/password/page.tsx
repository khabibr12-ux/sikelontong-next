import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { changePassword } from "@/app/users/actions";

export const dynamic = "force-dynamic";
type PasswordPageProps = { searchParams: Promise<{ error?: string; success?: string }> };

export default async function PasswordPage({ searchParams }: PasswordPageProps) {
  const user = await requireUser();
  const params = await searchParams;
  return <div><div className="page-heading"><div><p className="eyebrow">Keamanan akun</p><h1>Ganti Password</h1><p className="muted">Perbarui password akun <strong>{user.username}</strong> secara berkala.</p></div></div>{params.error && <div className="error" role="alert">{params.error}</div>}{params.success && <div className="success" role="status">{params.success}</div>}<div className="panel password-card"><form action={changePassword} className="form-stack"><div className="form-group"><label htmlFor="oldPassword">Password saat ini</label><input className="field" id="oldPassword" name="oldPassword" type="password" autoComplete="current-password" required /></div><div className="form-group"><label htmlFor="newPassword">Password baru</label><input className="field" id="newPassword" name="newPassword" type="password" minLength={8} autoComplete="new-password" required /><small className="field-help">Minimal 8 karakter.</small></div><div className="form-group"><label htmlFor="confirmation">Konfirmasi password baru</label><input className="field" id="confirmation" name="confirmation" type="password" minLength={8} autoComplete="new-password" required /></div><button className="button button-primary" type="submit">Simpan password</button></form></div></div>;
}
