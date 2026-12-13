import { NextResponse } from "next/server";
import { ensurePosSchema } from "@/lib/pos-schema";
import { ensurePosSeedData } from "@/lib/pos-seed";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    await ensurePosSchema();
    await ensurePosSeedData();
    const total = await prisma.product.count();
    const seeded = await prisma.product.count({ where: { sku: { startsWith: "SEED" } } });
    return NextResponse.json({ ok: true, totalProducts: total, seededProducts: seeded });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Seeding gagal." }, { status: 500 });
  }
}
