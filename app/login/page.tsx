import { loginAction } from "./actions";

type LoginProps = { searchParams: Promise<{ error?: string; next?: string }> };

export default async function LoginPage({ searchParams }: LoginProps) {
  const params = await searchParams;
  return <main className="login-page"><div className="login-card"><div className="login-brand"><img className="login-logo" src="/warungku-logo.png" alt="Warungku Toko Kelontong" /></div><p className="eyebrow">Selamat datang</p><h1>Masuk ke workspace</h1><p className="muted">Gunakan akun Anda untuk mengelola operasional toko.</p>{params.error && <div className="error" role="alert">{params.error}</div>}<form action={loginAction} className="login-form"><input type="hidden" name="next" value={params.next || "/"} /><div className="form-group"><label htmlFor="username">Username</label><input className="field" id="username" name="username" autoComplete="username" required /></div><div className="form-group"><label htmlFor="password">Password</label><input className="field" id="password" name="password" type="password" autoComplete="current-password" required /></div><button className="button button-primary" type="submit">Masuk</button></form><p className="login-note">Akun awal: <strong>admin</strong> / <strong>admin123</strong>. Segera ganti melalui pengaturan pengguna.</p></div></main>;
}
