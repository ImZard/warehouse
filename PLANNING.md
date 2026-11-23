# Warehouse Management System (WMS) — Planning & Architecture

Aplikasi Warehouse berbasis **Laravel** dengan database **Supabase** (PostgreSQL).

---

## 1. Arsitektur: Laravel + Supabase REST API (via API Key)

Dengan menggunakan **API Key** bawaan Supabase, kita **tidak memerlukan password database PostgreSQL**. Laravel berkomunikasi langsung dengan Supabase PostgREST API menggunakan HTTP Client bawaan (`Illuminate\Support\Facades\Http`).

### Detail Konfigurasi Supabase (`.env`)
```dotenv
SUPABASE_URL=https://cnswbzrrqbiyqrosqnqh.supabase.co
SUPABASE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNuc3dienJycWJpeXFyb3NxbnFoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUzNDM2NDcsImV4cCI6MjExMDkxOTY0N30.DzThGToHccMN44wyaovYXmB8RcjZ2WatHxhufQhwi4M
```

### Mekanisme Akses Data (Zero External Packages)
Service sederhana di Laravel:
```php
Http::withHeaders([
    'apikey' => env('SUPABASE_KEY'),
    'Authorization' => 'Bearer ' . env('SUPABASE_KEY'),
])->baseUrl(env('SUPABASE_URL') . '/rest/v1/');
```
- **Ambil data produk**: `GET /products?select=*`
- **Tambah barang masuk/keluar**: `POST /stock_movements`
- **Update stok produk**: `PATCH /products?id=eq.1`

---

## 2. Struktur Database Minimal (YAGNI Scope)

Hanya 4 tabel utama untuk menjalankan operasional gudang secara utuh dan terintegritas:

1. **`users`**: Otentikasi & otorisasi staf (`role`: `admin` / `operator`).
2. **`categories`**: Kategori produk (`name`, `slug`).
3. **`products`**:
   - `id`, `category_id`, `sku` (unique), `name`, `stock`, `min_stock`, `purchase_price`, `selling_price`, `timestamps`.
4. **`stock_movements`** (Buku besar mutasi stok):
   - `id`, `product_id`, `user_id`, `type` (`in`, `out`, `adjustment`), `quantity`, `stock_before`, `stock_after`, `reference_number` (No. PO / No. DO), `notes`, `created_at`.

> **Integritas Data**: Setiap perubahan stok barang **wajib** melewati mutasi dan di-handle dalam `DB::transaction` agar tidak ada manipulasi stok tanpa histori.

---

## 3. Fitur Utama (MVP)

1. **Autentikasi & Peran**:
   - Admin: Akses penuh (CRUD produk, opname, laporan mutasi).
   - Operator: Input barang masuk (Inbound) dan barang keluar (Outbound).
2. **Katalog Produk (Master Data)**:
   - Manajemen SKU, nama barang, unit satuan, stok minimum, dan harga.
3. **Barang Masuk (Inbound / Stock In)**:
   - Pencatatan penerimaan barang dari supplier / vendor beserta nomor surat jalan/PO.
4. **Barang Keluar (Outbound / Stock Out)**:
   - Pengurangan stok untuk pesanan / pengiriman dengan validasi pencegahan stok minus.
5. **Stock Opname (Adjustment)**:
   - Sinkronisasi selisih stok fisik vs sistem dengan pencatatan alasan selisih.
6. **Laporan & Dashboard**:
   - Indikator peringatan stok menipis (*low stock warning*).
   - Log audit mutasi stok per periode / per produk.

---

## 4. Rencana Tahapan Eksekusi

1. **Inisialisasi Project**:
   ```bash
   composer create-project laravel/laravel .
   composer require laravel/breeze --dev
   php artisan breeze:install react --typescript # atau standard javascript
   npm install && npm run build
   ```
2. **Koneksi Supabase**:
   - Setting `.env` ke host database Supabase PostgreSQL.
   - Uji koneksi migrasi default.
3. **Migrasi & Model**:
   - Generate migration untuk `categories`, `products`, dan `stock_movements`.
   - Setup Eloquent relationship (`Product belongsTo Category`, `Product hasMany StockMovement`).
4. **Logika Transaksi Stok**:
   - Buat helper/action service atomic untuk update stok dan insert log mutasi.
5. **Antarmuka (React + Inertia + Tailwind)**:
   - Dashboard ringkasan stok (`resources/js/Pages/Dashboard.jsx`).
   - Manajemen Produk & Kategori (`resources/js/Pages/Products/...`).
   - Transaksi Inbound & Outbound (`resources/js/Pages/StockMovements/...`).
   - Tabel riwayat mutasi dengan filter tanggal & pencarian.
