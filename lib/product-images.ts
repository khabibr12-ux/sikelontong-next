import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const allowed = new Map([["image/png", ".png"], ["image/jpeg", ".jpg"], ["image/webp", ".webp"]]);
function uploadDirectory() {
  const url = process.env.DATABASE_URL || "";
  if (url.startsWith("file:")) {
    const dbPath = decodeURIComponent(url.slice(5));
    return path.join(path.dirname(dbPath), "product_images");
  }
  return path.join(process.cwd(), "public", "product-images");
}

export async function saveProductImage(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || !file.size) return "";
  if (file.size > 5 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 5 MB.");
  const extension = allowed.get(file.type);
  if (!extension) throw new Error("Gunakan gambar PNG, JPG, atau WEBP.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const valid = file.type === "image/png" ? bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 : file.type === "image/jpeg" ? bytes[0] === 0xff && bytes[1] === 0xd8 : bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  if (!valid) throw new Error("Isi file bukan gambar yang valid.");
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`product-images/${randomUUID()}${extension}`, new File([bytes], "product-image", { type: file.type }), { access: "public", addRandomSuffix: false });
    return blob.url;
  }
  const directory = uploadDirectory();
  await mkdir(directory, { recursive: true });
  const filePath = path.join(directory, `${randomUUID()}${extension}`);
  await writeFile(filePath, bytes);
  return filePath;
}

export function productImageDirectory() { return path.resolve(uploadDirectory()); }
