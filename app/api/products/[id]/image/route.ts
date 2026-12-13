import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { productImageDirectory } from "@/lib/product-images";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const product = await prisma.product.findUnique({ where: { id }, select: { imagePath: true } });
  if (!product?.imagePath) return new Response("Not found", { status: 404 });
  if (product.imagePath.startsWith("https://") || product.imagePath.startsWith("http://")) {
    try {
      const image = await fetch(product.imagePath, { next: { revalidate: 86400 } });
      if (!image.ok || !image.body) return new Response("Not found", { status: 404 });
      return new Response(image.body, { headers: { "Content-Type": image.headers.get("content-type") || "image/jpeg", "Cache-Control": "no-store, must-revalidate" } });
    } catch { return new Response("Not found", { status: 404 }); }
  }
  const root = productImageDirectory();
  const filePath = path.resolve(product.imagePath);
  if (!filePath.startsWith(`${root}${path.sep}`)) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(filePath);
    const type = filePath.endsWith(".png") ? "image/png" : filePath.endsWith(".webp") ? "image/webp" : "image/jpeg";
    return new Response(data, { headers: { "Content-Type": type, "Cache-Control": "no-store, must-revalidate" } });
  } catch { return new Response("Not found", { status: 404 }); }
}
