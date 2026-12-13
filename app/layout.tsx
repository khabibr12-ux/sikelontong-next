import type { Metadata } from "next";
import Link from "next/link";
import { Navigation } from "@/app/components/navigation";
import { getSession } from "@/lib/auth";
import { ensurePosSchema } from "@/lib/pos-schema";
import { ensurePosSeedData } from "@/lib/pos-seed";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIKELONTONG — Toko Cerdas",
  description: "Sistem informasi dan pencatatan keuangan toko kelontong",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getSession();
  if (user) {
    await ensurePosSchema();
    await ensurePosSeedData();
  }
  return (
    <html lang="id">
      <body>
        <div className="shell">
          <aside className="sidebar">
            <Link className="brand" href="/"><img className="sidebar-logo" src="/warungku-logo.png" alt="Warungku Toko Kelontong" /></Link>
            <Navigation role={user?.role} />
            <div className="sidebar-footer"><span className="status-dot" /> Sistem lokal aktif</div>
          </aside>
          <main className="main">
            <header className="topbar"><div className="breadcrumb"><span className="topbar-kicker">TOKO KELONTONG</span><span className="topbar-separator">/</span><span>Workspace</span></div><div className="topbar-actions"><span className="live-pill"><span className="status-dot" /> Lokal</span><div className="avatar">{user?.displayName.slice(0, 1).toUpperCase() || "?"}</div><div className="profile"><strong>{user?.displayName || "Guest"}</strong><span>{user?.role === "admin" ? "Administrator" : "Kasir"}</span></div>{user && <><a className="account-link" href="/account/password">Akun</a><a className="logout-link" href="/logout">Keluar</a></>}</div></header>
            <section className="content">{children}</section>
          </main>
        </div>
      </body>
    </html>
  );
}
