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
- **Ambil semua produk**: `GET /stok?select=*&order=productName.asc`
- **Update stok / harga produk**: `PATCH /stok?productName=eq.{productName}`
- **Catat cashflow ke Balance**: `POST /Balance` (perhatikan huruf kapital `Balance`, `Out`, `Income`, `Tanggal`)

---

## 2. Struktur Database Supabase (Skema Aktual Terbaru)

Menggunakan **2 tabel di Supabase** (`RLS disabled`):

1. **`public.stok`** (1 baris per produk):
   - `idProduk` (PK, `timestamptz`)
   - `productName` (`text`) — saat ini: `isiUlang`, `gasLpg`, `aqua`, `lemin`, `crystalline`, `pristine`
   - `stok` (`int8`, nullable — `NULL` diperlakukan sebagai `0`)
   - `priceReal` (`float8`, nullable — harga jual langsung per unit; `NULL` diperlakukan sebagai `0`)
   - `priceWarung` (`int8`, nullable — harga distribusi warung per unit; `NULL` diperlakukan sebagai `0`)
2. **`public.Balance`** (catatan arus kas per transaksi stok, *case-sensitive*):
   - `id` (`int8`, PK)
   - `produk` (`text`, Foreign Key ke `stok.productName`)
   - `Out` (`int8`) — nominal pengeluaran kas (diisi manual saat restock)
   - `Income` (`int8`) — nominal pemasukan kas (`quantity * priceReal` atau `quantity * priceWarung`)
   - `Tanggal` (`date`, `YYYY-MM-DD`)

> **Aturan Integritas & Perhitungan Balance**:
> - **Stok Masuk (Restock)**: `stok` produk bertambah `+quantity`, lalu insert ke `Balance` menggunakan nominal pengeluaran manual (`Out = out_amount`, `Income = 0`, `Tanggal = hari ini`).
> - **Stok Keluar (Penjualan / Distribusi)**: validasi `quantity <= stok`, `stok` berkurang `-quantity`, lalu user memilih `priceReal` (Harga Jual) atau `priceWarung` (Harga Warung) untuk mencatat ke `Balance` (`Income = quantity * hargaTerpilih`, `Out = 0`, `Tanggal = hari ini`).
> - Daftar produk di UI React dirender dinamis langsung dari baris tabel `stok` (mendukung produk baru seperti `crystalline` & `pristine` tanpa ubah kode).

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
