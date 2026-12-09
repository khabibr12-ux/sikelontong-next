import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createCategory, deleteCategory, updateCategory } from "./actions";

export const dynamic = "force-dynamic";
type CategoriesProps = { searchParams: Promise<{ error?: string; success?: string }> };

export default async function CategoriesPage({ searchParams }: CategoriesProps) {
  const user = await requireUser();
  const params = await searchParams;
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } });
  const isAdmin = user.role === "admin";
  return <div><div className="page-heading"><div><p className="eyebrow">Organisasi produk</p><h1>Manajemen Kategori</h1><p className="muted">Kelompokkan produk agar pencarian, stok, dan laporan lebih rapi.</p></div></div>{params.error && <div className="error" role="alert">{params.error}</div>}{params.success && <div className="success" role="status">{params.success}</div>}{!isAdmin && <div className="info-banner">Anda dapat melihat kategori. Tambah, edit, dan hapus kategori hanya tersedia untuk admin.</div>}<div className={`supplier-layout ${!isAdmin ? "single-panel" : ""}`}>{isAdmin && <div className="panel"><div className="section-heading"><div><p className="eyebrow">Kategori baru</p><h2>Tambah kategori</h2></div></div><form action={createCategory} className="form-stack"><div className="form-group"><label htmlFor="name">Nama kategori</label><input className="field" id="name" name="name" placeholder="Contoh: Minuman" required /></div><button className="button button-primary" type="submit">Simpan kategori</button></form></div>}<div className="panel"><div className="section-heading"><div><p className="eyebrow">Daftar kategori</p><h2>Kategori produk</h2></div><span className="count-pill">{categories.length} kategori</span></div><div className="supplier-list">{categories.map((category) => <details className="supplier-item" key={category.id}><summary><span className="user-avatar">{category.name.slice(0, 1).toUpperCase()}</span><span className="supplier-summary"><strong>{category.name}</strong><small>{category._count.products} produk</small></span><span>⌄</span></summary>{isAdmin && <form action={updateCategory} className="supplier-edit"><input type="hidden" name="id" value={category.id} /><div className="form-group"><label>Nama kategori</label><input className="field" name="name" defaultValue={category.name} required /></div><div className="form-actions"><button className="button button-secondary" type="submit">Simpan perubahan</button><button className="link-button danger-link" formAction={deleteCategory} type="submit">Hapus kategori</button></div></form>}</details>)}</div></div></div></div>;
}
