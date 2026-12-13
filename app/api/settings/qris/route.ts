import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { ensurePosSchema } from "@/lib/pos-schema";
import { productImageDirectory } from "@/lib/product-images";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensurePosSchema();
  const setting = await prisma.storeSetting.findUnique({ where: { key: "qris_image" } });
  const value = setting?.value ?? "";
  if (!value) return new Response("Not found", { status: 404 });
  if (/^https?:\/\//.test(value)) {
    const image = await fetch(value);
    if (!image.ok || !image.body) return new Response("Not found", { status: 404 });
    return new Response(image.body, { headers: { "Content-Type": image.headers.get("content-type") || "image/png", "Cache-Control": "public, max-age=86400" } });
  }
  const root = productImageDirectory();
  const filePath = path.resolve(value);
  if (!filePath.startsWith(`${root}${path.sep}`)) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(filePath);
    const type = filePath.endsWith(".png") ? "image/png" : filePath.endsWith(".webp") ? "image/webp" : "image/jpeg";
    return new Response(data, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
