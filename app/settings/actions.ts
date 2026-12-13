"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensurePosSchema } from "@/lib/pos-schema";
import { saveProductImage } from "@/lib/product-images";

export async function updatePaymentSettings(formData: FormData) {
  await requireRole("admin");
  await ensurePosSchema();
  const qrisImage = await saveProductImage(formData.get("qrisImage"));
  const entries = [
    ["qris_enabled", String(formData.get("qrisEnabled") === "on")],
    ["qris_image", qrisImage || String(formData.get("currentQrisImage") || "")],
    ["bank_name", String(formData.get("bankName") || "").trim()],
    ["bank_account", String(formData.get("bankAccount") || "").trim()],
    ["account_name", String(formData.get("accountName") || "").trim()],
  ];
  await prisma.$transaction(entries.map(([key, value]) => prisma.storeSetting.upsert({ where: { key }, update: { value }, create: { key, value } })));
  revalidatePath("/sales");
  revalidatePath("/settings");
  redirect("/settings?success=Pengaturan%20pembayaran%20berhasil%20disimpan.");
}
