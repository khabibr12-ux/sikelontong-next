"use client";

import { useRef, useState } from "react";

export function ProductImageField({ initialUrl = "", name = "image" }: { initialUrl?: string; name?: string }) {
  const [preview, setPreview] = useState(initialUrl);
  const inputRef = useRef<HTMLInputElement>(null);

  const change = (file: File | undefined) => {
    if (!file) return;
    setPreview(URL.createObjectURL(file));
  };

  return (
    <div className="product-image-admin">
      <div className="product-image-preview">
        {preview ? <img src={preview} alt="Preview produk" /> : <span>Foto produk</span>}
      </div>
      <div>
        <input
          ref={inputRef}
          className="field"
          id={name}
          name={name}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          capture="environment"
          onChange={(event) => change(event.target.files?.[0])}
        />
        {preview && <button type="button" className="link-button" onClick={() => { setPreview(""); if (inputRef.current) inputRef.current.value = ""; }}>Hapus pilihan foto</button>}
      </div>
    </div>
  );
}
