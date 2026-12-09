import { requireRole } from "@/lib/auth";
import { ensureAuditSchema } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
type AuditProps = { searchParams: Promise<{ entity?: string }> };

export default async function AuditLogPage({ searchParams }: AuditProps) {
  try { await requireRole("admin"); } catch { redirect("/?error=Akses%20audit%20log%20hanya%20untuk%20admin."); }
  await ensureAuditSchema();
  const entity = (await searchParams).entity || "";
  const logs = await prisma.auditLog.findMany({ where: entity ? { entity } : undefined, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 100 });
  return <div><div className="page-heading"><div><p className="eyebrow">Keamanan & kontrol</p><h1>Audit Log</h1><p className="muted">Riwayat aktivitas penting yang dilakukan pengguna.</p></div></div><div className="panel"><form method="get" className="period-form audit-filter"><div className="form-group"><label htmlFor="entity">Filter modul</label><select className="field" id="entity" name="entity" defaultValue={entity}><option value="">Semua aktivitas</option><option value="sale">Penjualan</option><option value="purchase">Pembelian</option><option value="return">Retur</option><option value="product">Produk</option><option value="user">Pengguna</option><option value="finance">Keuangan</option></select></div><button className="button button-secondary" type="submit">Filter</button></form><div className="table-wrap"><table><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Modul</th><th>Detail</th></tr></thead><tbody>{logs.map((log) => <tr key={log.id}><td>{new Date(log.createdAt).toLocaleString("id-ID")}</td><td>{log.username}</td><td><span className="transaction-type">{log.action}</span></td><td>{log.entity}</td><td>{log.details}</td></tr>)}{!logs.length && <tr><td colSpan={5} className="muted">Belum ada aktivitas tercatat.</td></tr>}</tbody></table></div></div></div>;
}
