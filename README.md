# SIKELONTONG Next

Versi migrasi Next.js dari aplikasi Flask SIKELONTONG.

## Status migrasi

Tahap awal saat ini mencakup:

- Next.js App Router dengan TypeScript
- Prisma Client untuk membaca dan menulis SQLite
- Model `Product`, `Category`, `Sale`, `SaleItem`, `Supplier`, `Purchase`, `PurchaseItem`, `User`, dan audit/retur
- Daftar, pencarian, tambah, edit, dan hapus barang
- Upload dan penyajian foto produk PNG, JPG, dan WEBP
- Halaman pemantauan stok dan peringatan stok minimum
- Halaman penjualan dengan keranjang interaktif, scanner SKU/barcode USB, total otomatis, validasi pembayaran, dan pengurangan stok atomik
- Cetak struk transaksi dengan layout print khusus
- Modul pembelian dengan supplier, stok masuk, dan harga modal rata-rata tertimbang
- Modul retur penjualan dengan pengembalian stok dan validasi jumlah retur
- Scanner barcode kamera lintas browser dan scanner USB/Bluetooth pada penjualan dan pembelian
- Modul keuangan untuk pemasukan dan pengeluaran
- Laporan keuangan berdasarkan periode dengan export CSV
- Login dengan role `admin` dan `kasir`
- Manajemen pengguna dan ganti password
- Audit log aktivitas transaksi untuk admin
- Endpoint backup database di `/api/backup` khusus admin
- Validasi server menggunakan Zod

Barcode produk dapat diisi pada form tambah/edit barang. Scanner mencocokkan barcode tersebut atau SKU; scan di pembelian menambah jumlah beli otomatis.

Untuk database lama, tambahkan kolom barcode sekali sebelum deploy:

```sql
ALTER TABLE products ADD COLUMN barcode TEXT;
CREATE UNIQUE INDEX products_barcode_key ON products (barcode);
```

Jalankan SQL di atas pada Neon/PostgreSQL atau SQLite. Kolom barcode boleh kosong; isi barcode melalui form edit barang agar scanner dapat mengenali barcode pabrik.

## Menyiapkan database

Salin `.env.example` menjadi `.env` atau `.env.local`, lalu sesuaikan `DATABASE_URL` dengan database SIKELONTONG Flask. Jangan menjalankan `prisma db push` pada database lama karena skema database lama sedang dipakai bersama.

Contoh Windows:

```env
DATABASE_URL="file:C:/Users/ASUS/AppData/Local/SIKELONTONG/sikelontong.db"
SIKELONTONG_AUTH_SECRET="ganti-dengan-string-rahasia-yang-panjang"
SIKELONTONG_ADMIN_PASSWORD="ganti-password-admin"
```

Lalu jalankan:

```powershell
npm install
npx prisma generate
npm run dev
```

Buka `http://localhost:3000/login`.

Pada login pertama, jika belum ada tabel pengguna, aplikasi membuat akun admin dari `SIKELONTONG_ADMIN_PASSWORD`. Jika environment variable tersebut belum diatur, password pengembangan default adalah `admin123`; wajib menggantinya sebelum digunakan di luar komputer lokal.

`prisma generate` harus dijalankan setelah perubahan `prisma/schema.prisma`. Jangan menjalankan `prisma db push` pada database Flask lama karena skema database lama dipakai bersama. Jika menambahkan kolom seperti barcode, terapkan migrasi kolom nullable yang sesuai pada database SQLite yang dipakai aplikasi.

Database Flask tetap menjadi sumber data pada tahap ini. Proyek Next.js berada di folder terpisah agar aplikasi lama tetap dapat dijalankan dan dibandingkan selama migrasi.

## Deployment ke Vercel + Neon

SQLite lokal tidak dapat digunakan sebagai database produksi di Vercel karena filesystem serverless bersifat sementara. Untuk deployment:

1. Buat database PostgreSQL di Neon.
2. Migrasikan data dari SQLite Flask ke database Neon; jangan menjalankan migrasi produksi sebelum backup.
3. Set environment variables di Vercel: `DATABASE_URL`, `SIKELONTONG_AUTH_SECRET`, `SIKELONTONG_ADMIN_PASSWORD`, dan `BLOB_READ_WRITE_TOKEN`.
4. Jalankan `npx prisma db push --schema prisma/schema.postgresql.prisma` satu kali terhadap database Neon untuk membuat tabel.
5. Jalankan migrasi data dari komputer lokal dengan dua environment variable berikut:

```powershell
$env:SQLITE_DATABASE_URL="file:C:/Users/ASUS/AppData/Local/SIKELONTONG/sikelontong.db"
$env:DATABASE_URL="postgresql://..."
npm run migrate:neon
```

Script migrasi tidak menghapus data target dan menggunakan `ON CONFLICT DO NOTHING`; gunakan database Neon baru atau kosong agar hasilnya mudah diverifikasi.

Jika folder `product_images` berisi foto produk lama dan Vercel Blob sudah aktif, jalankan setelah migrasi database:

```powershell
$env:BLOB_READ_WRITE_TOKEN="vercel_blob_rw_..."
npm run migrate:images
```

6. Atur Build Command Vercel menjadi `npm run vercel-build`.
7. Hubungkan repository Git dan lakukan deploy.

Upload foto produk akan menggunakan Vercel Blob ketika `BLOB_READ_WRITE_TOKEN` tersedia. Tanpa token tersebut, aplikasi hanya menggunakan penyimpanan lokal yang tidak persisten di Vercel.
