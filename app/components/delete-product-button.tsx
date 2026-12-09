"use client";

import { useState } from "react";
import { deleteProduct } from "@/app/products/new/actions";

export function DeleteProductButton({ id, name }: { id: number; name: string }) {
  const [pending, setPending] = useState(false);

  return <form action={deleteProduct} onSubmit={(event) => {
    if (!window.confirm(`Hapus barang “${name}”? Data transaksi lama tetap dipertahankan.`)) {
      event.preventDefault();
      return;
    }
    setPending(true);
  }}>
    <input type="hidden" name="id" value={id} />
    <button className="link-button danger-link" type="submit" disabled={pending}>{pending ? "Menghapus…" : "Hapus"}</button>
  </form>;
}
