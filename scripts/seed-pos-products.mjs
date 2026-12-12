import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const dbPath = process.env.SQLITE_DATABASE_URL
  ? path.resolve(decodeURIComponent(process.env.SQLITE_DATABASE_URL.replace(/^file:/, "")))
  : "C:/Users/ASUS/AppData/Local/SIKELONTONG/sikelontong.db";

const db = new DatabaseSync(dbPath);

const categories = [
  "Beras",
  "Minyak dan gula",
  "Makanan dan minuman",
  "Bahan dapur",
  "Kebutuhan rumah tangga",
  "Produk lainnya",
];

const products = [
  ["SEED001", "Beras Ramos 5 kg", "Beras", "karung", 68000, 78000, 18, "1 karung"],
  ["SEED002", "Beras Pandan Wangi 5 kg", "Beras", "karung", 75000, 86000, 16, "1 karung"],
  ["SEED003", "Beras Setra 2.5 kg", "Beras", "kemasan", 36000, 42000, 22, "0.5 kg"],
  ["SEED004", "Beras Ketan 1 kg", "Beras", "kg", 17000, 21000, 20, "1 kg"],
  ["SEED005", "Beras IR64 10 kg", "Beras", "karung", 118000, 135000, 10, "10 kg"],
  ["SEED006", "Gula Pasir Curah 1 kg", "Minyak dan gula", "kg", 15000, 18000, 40, "1 kg"],
  ["SEED007", "Gula Pasir 1/2 kg", "Minyak dan gula", "kg", 8000, 9500, 35, "0.5 kg"],
  ["SEED008", "Gula Jawa 500 gr", "Minyak dan gula", "kemasan", 9000, 12000, 24, "0.5 kg"],
  ["SEED009", "Minyak Goreng 2 Liter", "Minyak dan gula", "liter", 33000, 38000, 25, "2 liter"],
  ["SEED010", "Minyak Goreng 1 Liter", "Minyak dan gula", "liter", 16500, 19000, 30, "1 liter"],
  ["SEED011", "Minyak Goreng 500 ml", "Minyak dan gula", "botol", 8000, 9500, 32, "500 ml"],
  ["SEED012", "Minyak Goreng 5 Liter", "Minyak dan gula", "jerigen", 78000, 88000, 12, "5 liter"],
  ["SEED013", "Mi Goreng Isi 5", "Makanan dan minuman", "renteng", 13500, 16000, 25, "5 bungkus"],
  ["SEED014", "Mi Soto Isi 5", "Makanan dan minuman", "renteng", 13000, 15500, 22, "5 bungkus"],
  ["SEED015", "Mi Ayam Bawang", "Makanan dan minuman", "bungkus", 3000, 4000, 50, "1 bungkus"],
  ["SEED016", "Mi Sedap Kari", "Makanan dan minuman", "bungkus", 3000, 4000, 50, "1 bungkus"],
  ["SEED017", "Susu Kental Manis", "Makanan dan minuman", "kaleng", 9500, 11500, 30, "1 kaleng"],
  ["SEED018", "Biskuit Kelapa", "Makanan dan minuman", "bungkus", 7000, 9000, 28, "1 bungkus"],
  ["SEED019", "Biskuit Cokelat", "Makanan dan minuman", "bungkus", 8000, 10000, 28, "1 bungkus"],
  ["SEED020", "Roti Tawar", "Makanan dan minuman", "bungkus", 12000, 15000, 20, "1 bungkus"],
  ["SEED021", "Air Mineral 600 ml", "Makanan dan minuman", "botol", 3000, 4000, 60, "600 ml"],
  ["SEED022", "Air Mineral 1.5 Liter", "Makanan dan minuman", "botol", 5000, 7000, 36, "1.5 liter"],
  ["SEED023", "Teh Kotak 300 ml", "Makanan dan minuman", "kotak", 4000, 5500, 40, "300 ml"],
  ["SEED024", "Susu UHT Cokelat", "Makanan dan minuman", "kotak", 5500, 7000, 35, "200 ml"],
  ["SEED025", "Kopi Bubuk 200 gr", "Makanan dan minuman", "kemasan", 11000, 14000, 24, "200 gr"],
  ["SEED026", "Garam Dapur 500 gr", "Bahan dapur", "kemasan", 3500, 5000, 40, "500 gr"],
  ["SEED027", "Merica Bubuk", "Bahan dapur", "sachet", 2500, 4000, 30, "1 sachet"],
  ["SEED028", "Kecap Manis 600 ml", "Bahan dapur", "botol", 14000, 18000, 24, "600 ml"],
  ["SEED029", "Kecap Asin 135 ml", "Bahan dapur", "botol", 7000, 9000, 28, "135 ml"],
  ["SEED030", "Saos Tomat 340 ml", "Bahan dapur", "botol", 9000, 12000, 25, "340 ml"],
  ["SEED031", "Saos Sambal 340 ml", "Bahan dapur", "botol", 9000, 12000, 25, "340 ml"],
  ["SEED032", "Kaldu Ayam Bubuk", "Bahan dapur", "kemasan", 7000, 9000, 26, "1 kemasan"],
  ["SEED033", "Tepung Terigu 1 kg", "Bahan dapur", "kg", 11000, 14000, 32, "1 kg"],
  ["SEED034", "Tepung Maizena", "Bahan dapur", "kemasan", 6000, 8000, 30, "1 kemasan"],
  ["SEED035", "Telur Ayam 1 kg", "Bahan dapur", "kg", 28000, 33000, 22, "1 kg"],
  ["SEED036", "Santan Kemasan", "Bahan dapur", "kemasan", 5000, 6500, 30, "1 kemasan"],
  ["SEED037", "Bawang Putih 250 gr", "Bahan dapur", "plastik", 9000, 11000, 20, "250 gr"],
  ["SEED038", "Bawang Merah 250 gr", "Bahan dapur", "plastik", 9500, 12000, 20, "250 gr"],
  ["SEED039", "Sabun Cuci Piring", "Kebutuhan rumah tangga", "botol", 9000, 12000, 25, "1 botol"],
  ["SEED040", "Deterjen Bubuk 800 gr", "Kebutuhan rumah tangga", "kemasan", 18000, 22000, 24, "800 gr"],
  ["SEED041", "Pewangi Pakaian", "Kebutuhan rumah tangga", "botol", 12000, 16000, 22, "1 botol"],
  ["SEED042", "Sikat Gigi", "Kebutuhan rumah tangga", "pcs", 5000, 8000, 30, "1 pcs"],
  ["SEED043", "Pasta Gigi 120 gr", "Kebutuhan rumah tangga", "tube", 7000, 9500, 30, "120 gr"],
  ["SEED044", "Sabun Batang", "Kebutuhan rumah tangga", "pcs", 3500, 5000, 40, "1 pcs"],
  ["SEED045", "Tisu Dapur", "Kebutuhan rumah tangga", "pack", 9000, 12000, 28, "1 pack"],
  ["SEED046", "Tisu Toilet", "Kebutuhan rumah tangga", "pack", 14000, 18000, 20, "1 pack"],
  ["SEED047", "Tas Kresek Sedang", "Produk lainnya", "pack", 6000, 8000, 30, "1 pack"],
  ["SEED048", "Baterai AA", "Produk lainnya", "pack", 17000, 22000, 18, "4 pcs"],
  ["SEED049", "Pulpen Biru", "Produk lainnya", "pcs", 2500, 4000, 50, "1 pcs"],
  ["SEED050", "Korek Api Gas", "Produk lainnya", "pcs", 3000, 5000, 35, "1 pcs"],
];

const categoryInsert = db.prepare("INSERT OR IGNORE INTO categories (name) VALUES (?)");
for (const name of categories) categoryInsert.run(name);

const categorySelect = db.prepare("SELECT id FROM categories WHERE name = ?");
const productInsert = db.prepare(`INSERT INTO products
  (sku, barcode, name, category, category_id, unit, image_path, cost, price, stock, min_stock, created_at)
  VALUES (?, NULL, ?, ?, ?, ?, '', ?, ?, ?, ?, ?)`);
const productSelect = db.prepare("SELECT id, price FROM products WHERE sku = ?");
const unitSelect = db.prepare("SELECT id FROM product_units WHERE product_id = ? AND name = ?");
const unitInsert = db.prepare(`INSERT INTO product_units
  (product_id, name, price, conversion, active, created_at)
  VALUES (?, ?, ?, ?, 1, ?)`);

db.exec("BEGIN");
try {
  for (const [sku, name, categoryName, unit, cost, price, stock, unitLabel] of products) {
    const existing = productSelect.get(sku);
    let productId;
    if (existing) {
      productId = existing.id;
      db.prepare("UPDATE products SET name = ?, category = ?, category_id = ?, unit = ?, cost = ?, price = ?, stock = ? WHERE id = ?")
        .run(name, categoryName, categorySelect.get(categoryName).id, unit, cost, price, stock, productId);
    } else {
      const result = productInsert.run(sku, name, categoryName, categorySelect.get(categoryName).id, unit, cost, price, stock, 5, new Date().toISOString());
      productId = Number(result.lastInsertRowid);
    }
    if (!unitSelect.get(productId, unit)) {
      const conversion = unitLabel.includes("liter") ? Number(unitLabel.match(/[\d.]+/)?.[0] || 1)
        : unitLabel.includes("ml") ? Number(unitLabel.match(/[\d.]+/)?.[0] || 1) / 1000
        : unitLabel.includes("kg") ? Number(unitLabel.match(/[\d.]+/)?.[0] || 1)
        : unitLabel.includes("gr") ? Number(unitLabel.match(/[\d.]+/)?.[0] || 1) / 1000
        : 1;
      unitInsert.run(productId, unit, price, conversion, new Date().toISOString());
    }
  }
  const categoryIdByName = (name) => categorySelect.get(name).id;
  db.prepare("UPDATE products SET category = 'Beras', category_id = ? WHERE sku = 'BRG001'").run(categoryIdByName("Beras"));
  db.prepare("UPDATE products SET category = 'Minyak dan gula', category_id = ? WHERE sku IN ('BRG002', 'BRG003')").run(categoryIdByName("Minyak dan gula"));
  db.prepare("UPDATE products SET category = 'Makanan dan minuman', category_id = ? WHERE sku IN ('BRG004', 'BRG005', 'BRG006')").run(categoryIdByName("Makanan dan minuman"));
  for (const legacy of ["Sembako", "Makanan Instan", "Minuman", "Semua produk"]) {
    const row = db.prepare("SELECT id FROM categories WHERE name = ?").get(legacy);
    if (row) db.prepare("DELETE FROM categories WHERE id = ?").run(row.id);
  }
  db.exec("COMMIT");
  console.log(`Seeding selesai: ${products.length} produk diperbarui/ditambahkan.`);
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
} finally {
  db.close();
}
