import { prisma } from "@/lib/prisma";

const catalog: [string, string, string, string, number, number, number][] = [
  ["SEED001", "Beras Ramos 5 kg", "Beras", "karung", 68000, 78000, 18],
  ["SEED002", "Beras Pandan Wangi 5 kg", "Beras", "karung", 75000, 86000, 16],
  ["SEED003", "Beras Setra 2.5 kg", "Beras", "kemasan", 36000, 42000, 22],
  ["SEED004", "Beras Ketan 1 kg", "Beras", "kg", 17000, 21000, 20],
  ["SEED005", "Beras IR64 10 kg", "Beras", "karung", 118000, 135000, 10],
  ["SEED006", "Gula Pasir Curah 1 kg", "Minyak dan gula", "kg", 15000, 18000, 40],
  ["SEED007", "Gula Pasir 1/2 kg", "Minyak dan gula", "kg", 8000, 9500, 35],
  ["SEED008", "Gula Jawa 500 gr", "Minyak dan gula", "kemasan", 9000, 12000, 24],
  ["SEED009", "Minyak Goreng 2 Liter", "Minyak dan gula", "liter", 33000, 38000, 25],
  ["SEED010", "Minyak Goreng 1 Liter", "Minyak dan gula", "liter", 16500, 19000, 30],
  ["SEED011", "Minyak Goreng 500 ml", "Minyak dan gula", "botol", 8000, 9500, 32],
  ["SEED012", "Minyak Goreng 5 Liter", "Minyak dan gula", "jerigen", 78000, 88000, 12],
  ["SEED013", "Mi Goreng Isi 5", "Makanan dan minuman", "renteng", 13500, 16000, 25],
  ["SEED014", "Mi Soto Isi 5", "Makanan dan minuman", "renteng", 13000, 15500, 22],
  ["SEED015", "Mi Ayam Bawang", "Makanan dan minuman", "bungkus", 3000, 4000, 50],
  ["SEED016", "Mi Sedap Kari", "Makanan dan minuman", "bungkus", 3000, 4000, 50],
  ["SEED017", "Susu Kental Manis", "Makanan dan minuman", "kaleng", 9500, 11500, 30],
  ["SEED018", "Biskuit Kelapa", "Makanan dan minuman", "bungkus", 7000, 9000, 28],
  ["SEED019", "Biskuit Cokelat", "Makanan dan minuman", "bungkus", 8000, 10000, 28],
  ["SEED020", "Roti Tawar", "Makanan dan minuman", "bungkus", 12000, 15000, 20],
  ["SEED021", "Air Mineral 600 ml", "Makanan dan minuman", "botol", 3000, 4000, 60],
  ["SEED022", "Air Mineral 1.5 Liter", "Makanan dan minuman", "botol", 5000, 7000, 36],
  ["SEED023", "Teh Kotak 300 ml", "Makanan dan minuman", "kotak", 4000, 5500, 40],
  ["SEED024", "Susu UHT Cokelat", "Makanan dan minuman", "kotak", 5500, 7000, 35],
  ["SEED025", "Kopi Bubuk 200 gr", "Makanan dan minuman", "kemasan", 11000, 14000, 24],
  ["SEED026", "Garam Dapur 500 gr", "Bahan dapur", "kemasan", 3500, 5000, 40],
  ["SEED027", "Merica Bubuk", "Bahan dapur", "sachet", 2500, 4000, 30],
  ["SEED028", "Kecap Manis 600 ml", "Bahan dapur", "botol", 14000, 18000, 24],
  ["SEED029", "Kecap Asin 135 ml", "Bahan dapur", "botol", 7000, 9000, 28],
  ["SEED030", "Saos Tomat 340 ml", "Bahan dapur", "botol", 9000, 12000, 25],
  ["SEED031", "Saos Sambal 340 ml", "Bahan dapur", "botol", 9000, 12000, 25],
  ["SEED032", "Kaldu Ayam Bubuk", "Bahan dapur", "kemasan", 7000, 9000, 26],
  ["SEED033", "Tepung Terigu 1 kg", "Bahan dapur", "kg", 11000, 14000, 32],
  ["SEED034", "Tepung Maizena", "Bahan dapur", "kemasan", 6000, 8000, 30],
  ["SEED035", "Telur Ayam 1 kg", "Bahan dapur", "kg", 28000, 33000, 22],
  ["SEED036", "Santan Kemasan", "Bahan dapur", "kemasan", 5000, 6500, 30],
  ["SEED037", "Bawang Putih 250 gr", "Bahan dapur", "plastik", 9000, 11000, 20],
  ["SEED038", "Bawang Merah 250 gr", "Bahan dapur", "plastik", 9500, 12000, 20],
  ["SEED039", "Sabun Cuci Piring", "Kebutuhan rumah tangga", "botol", 9000, 12000, 25],
  ["SEED040", "Deterjen Bubuk 800 gr", "Kebutuhan rumah tangga", "kemasan", 18000, 22000, 24],
  ["SEED041", "Pewangi Pakaian", "Kebutuhan rumah tangga", "botol", 12000, 16000, 22],
  ["SEED042", "Sikat Gigi", "Kebutuhan rumah tangga", "pcs", 5000, 8000, 30],
  ["SEED043", "Pasta Gigi 120 gr", "Kebutuhan rumah tangga", "tube", 7000, 9500, 30],
  ["SEED044", "Sabun Batang", "Kebutuhan rumah tangga", "pcs", 3500, 5000, 40],
  ["SEED045", "Tisu Dapur", "Kebutuhan rumah tangga", "pack", 9000, 12000, 28],
  ["SEED046", "Tisu Toilet", "Kebutuhan rumah tangga", "pack", 14000, 18000, 20],
  ["SEED047", "Tas Kresek Sedang", "Produk lainnya", "pack", 6000, 8000, 30],
  ["SEED048", "Baterai AA", "Produk lainnya", "pack", 17000, 22000, 18],
  ["SEED049", "Pulpen Biru", "Produk lainnya", "pcs", 2500, 4000, 50],
  ["SEED050", "Korek Api Gas", "Produk lainnya", "pcs", 3000, 5000, 35],
];

export async function ensurePosSeedData() {
  const seededCount = await prisma.product.count({ where: { sku: { startsWith: "SEED" } } });
  if (seededCount >= 50) return;

  for (const [sku, name, categoryName, unit, cost, price, stock] of catalog) {
    const category = await prisma.category.upsert({ where: { name: categoryName }, update: {}, create: { name: categoryName } });
    const product = await prisma.product.upsert({
      where: { sku },
      update: { name, category: category.name, categoryId: category.id, unit, cost, price },
      create: { sku, name, category: category.name, categoryId: category.id, unit, imagePath: "", cost, price, stock, minStock: 5, createdAt: new Date().toISOString() },
    });
    const conversion = unit === "kg" ? 1 : unit === "liter" ? 1 : 1;
    await prisma.productUnit.upsert({
      where: { productId_name: { productId: product.id, name: unit } },
      update: { price, conversion, active: true },
      create: { productId: product.id, name: unit, price, conversion, active: true, createdAt: new Date().toISOString() },
    });
  }
}
