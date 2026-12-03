# Roadmap & Fase Pengerjaan: Warehouse Stok (Gas & Air Galon)

Aplikasi Warehouse berbasis **Laravel** + **React JSX** + **Supabase REST API** disesuaikan dengan skema tabel `stok` yang sudah ada di Supabase:
- **Tabel**: `stok`
- **Kolom**: `id`, `gas` (LPG), `aqua` (Galon Aqua), `lemin` (Le Minerale), `isiUlang` (Air Isi Ulang)
- **Status RLS**: Disabled (Unrestricted) — langsung bisa dibaca dan ditulis via API Key.

---

## 4 Fase Pengerjaan Utama

```mermaid
flowchart LR
    Fase1[Fase 1: Workspace & Setup Laravel React] --> Fase2[Fase 2: Koneksi Supabase REST]
    Fase2 --> Fase3[Fase 3: Frontend React UI]
    Fase3 --> Fase4[Fase 4: Fungsi Inbound, Outbound & Log]
```

| Fase | Nama Fase | Deskripsi & Hasil Akhir |
|---|---|---|
| **Fase 1** | **Pembuatan Workspace** | ✅ **Selesai** — Laravel terpasang, Breeze React JSX + Tailwind aktif, asset Vite terkompilasi, `.env` siap. |
| **Fase 2** | **Koneksi ke Database** | ✅ **Selesai** — `SupabaseService` aktif, terhubung ke tabel `stok`, record awal (`id: 1`) terinisialisasi dan terverifikasi. |
| **Fase 3** | **Frontend (React UI)** | ✅ **Selesai** — Kartu stok (`StockCards`), modal aksi cepat (`QuickActionModal`), indikator stok menipis, dan integrasi Inertia di `Dashboard.jsx`. |
| **Fase 4** | **Fungsi & Logika Bisnis** | ✅ **Selesai** — Endpoint mutasi `POST /stok/mutasi`, update stok ke Supabase, validasi anti-stok-minus, dan riwayat mutasi di `stock_movements`. |

---

## Rincian Teknis Tiap Fase

### Fase 1: Pembuatan Workspace
- **Tujuan**: Menyiapkan skeleton proyek Laravel dengan React JSX dan Vite.
- **Langkah**:
  1. Inisialisasi Laravel 10/11 di workspace `c:\mine\porto\koding\warehouse`.
  2. Pasang Laravel Breeze dengan preset React JSX:
     ```bash
     composer require laravel/breeze --dev
     php artisan breeze:install react
     ```
  3. Install dependencies frontend dan uji kompilasi asset:
     ```bash
     npm.cmd install
     npm.cmd run build
     ```

### Fase 2: Menghubungkan ke Database Supabase
- **Tujuan**: Laravel dapat membaca dan menulis data ke tabel `stok` di Supabase tanpa password DB.
- **Langkah**:
  1. Daftarkan kredensial di `.env`:
     ```dotenv
     SUPABASE_URL=https://cnsfbzrrqbiyqrosqnqh.supabase.co
     SUPABASE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
     ```
  2. Buat service kelas `app/Services/SupabaseService.php`:
     - Method `getStok()`: `GET /rest/v1/stok?select=*`
     - Method `updateStok($id, $data)`: `PATCH /rest/v1/stok?id=eq.{$id}`
     - Method `insertStok($data)`: `POST /rest/v1/stok`
  3. Uji fetch data pertama kali dari Supabase melalui controller.

### Fase 3: Pembangunan Frontend (React JSX)
- **Tujuan**: Halaman Dashboard yang bersih, responsif, dan mudah dioperasikan dari HP / PC kasir gudang.
- **Komponen Utama (`resources/js/Pages/`)**:
  1. **StockCards**: Menampilkan 4 kartu kuantitas produk:
     - 🟡 **Gas LPG**
     - 🔵 **Aqua Galon**
     - 🟢 **Le Minerale (Lemin)**
     - 🟣 **Air Isi Ulang**
  2. **QuickActionModal**: Modal tombol cepat:
     - Tombol **"Barang Masuk / Restock"**
     - Tombol **"Barang Keluar / Penjualan"**

### Fase 4: Fungsi & Logika Bisnis (Inbound & Outbound)
- **Tujuan**: Transaksi stok berjalan otomatis dan data di Supabase terupdate secara aman.
- **Logika**:
  1. **Restock (Barang Masuk)**:
     - Menambahkan jumlah unit ke stok barang terpilih.
  2. **Barang Keluar (Penjualan / Distribusi)**:
     - Validasi stok: jika stok saat ini < jumlah keluar, tolak transaksi dengan pesan peringatan.
     - Kurangi jumlah unit dari stok di Supabase.
  3. **Log Mutasi**:
     - Opsi pencatatan riwayat (kapan barang masuk/keluar, jenis barang, dan jumlahnya).
