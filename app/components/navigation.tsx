"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["Dashboard", "/", "⌂"],
  ["Data Barang", "/products", "▦"],
  ["Stok", "/stock", "◒"],
  ["Penjualan", "/sales", "↗"],
  ["Retur penjualan", "/returns", "↩"],
  ["Kategori", "/categories", "◇"],
  ["Pemasok", "/suppliers", "♧"],
  ["Pembelian", "/purchases", "↘"],
  ["Keuangan", "/finance", "◈"],
  ["Laporan", "/reports", "▥"],
  ["Pengguna", "/users", "♙"],
  ["Pengaturan", "/settings", "⚙"],
];

export function Navigation({ role }: { role?: "admin" | "kasir" }) {
  const pathname = usePathname();
  return <nav className="nav" aria-label="Navigasi utama">
    <div className="nav-label">WORKSPACE</div>
    {links.map(([label, href, icon]) => {
      if ((label === "Pemasok" || label === "Pengguna" || label === "Pengaturan") && role !== "admin") return null;
      const active = href === "/" ? pathname === "/" : href !== "#" && pathname.startsWith(href);
      return <Link className={active ? "active" : ""} aria-current={active ? "page" : undefined} key={label} href={href}>
        <span className="nav-icon">{icon}</span><span>{label}</span>{href === "#" && <span className="nav-soon">Soon</span>}
      </Link>;
    })}
    </nav>;
}
