"use client";

import { useEffect, useRef, useState } from "react";

export function ProductImageField({ initialUrl = "", name = "image" }: { initialUrl?: string; name?: string }) {
  const [preview, setPreview] = useState(initialUrl);
  const [removed, setRemoved] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef("");

  useEffect(() => () => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
  }, []);

  const change = (file: File | undefined) => {
    if (!file) return;
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = URL.createObjectURL(file);
    setPreview(objectUrlRef.current);
    setRemoved(false);
  };

  return (
    <div className="product-image-admin">
      <div className="product-image-preview">
        {preview && !removed ? <img src={preview} alt="Preview produk" /> : <span>Foto produk</span>}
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
        {initialUrl && !removed && <button type="button" className="link-button" onClick={() => { setRemoved(true); setPreview(""); if (inputRef.current) inputRef.current.value = ""; }}>Hapus foto lama</button>}
        {!initialUrl && preview && <button type="button" className="link-button" onClick={() => { setRemoved(true); setPreview(""); if (inputRef.current) inputRef.current.value = ""; }}>Hapus pilihan foto</button>}
      </div>
      <input type="hidden" name="removeImage" value={removed ? "1" : "0"} />
    </div>
  );
}
