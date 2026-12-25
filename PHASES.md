# Roadmap & Fase Pengerjaan: Warehouse Stok (Gas & Air Galon)

Aplikasi Warehouse berbasis **Laravel** + **React JSX** + **Supabase REST API** disesuaikan dengan skema terbaru Supabase (2 tabel):

- **Tabel `stok`** (per baris produk): `idProduk` (PK, `timestamptz`), `productName` (`text`: `isiUlang`, `gasLpg`, `aqua`, `lemin`, `crystalline`, `pristine`), `stok` (`int8`), `priceReal` (`float8`), `priceWarung` (`int8`).
- **Tabel `Balance`** (_case-sensitive_): `id` (`int8` PK), `produk` (`text` FK -> `stok.productName`), `Out` (`int8`), `Income` (`int8`), `Tanggal` (`date`).
- **Status RLS**: Disabled (Unrestricted) pada kedua tabel.

---

## 4 Fase Pengerjaan Utama

```mermaid
flowchart LR
    Fase1[Fase 1: Workspace & Setup Laravel React] --> Fase2[Fase 2: Koneksi Supabase REST]
    Fase2 --> Fase3[Fase 3: Frontend React UI]
    Fase3 --> Fase4[Fase 4: Fungsi Inbound, Outbound & Log]
    Fase4 --> Fase5[Fase 5: Migrasi Skema Stok Baru & Tabel Balance]
    Fase5 --> Fase6[Fase 6: Tampilan Mobile & Installable PWA]
```

| Fase       | Nama Fase                  | Deskripsi & Hasil Akhir                                                                                                                                      |
| ---------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Fase 1** | **Pembuatan Workspace**    | ✅ **Selesai** — Laravel terpasang, Breeze React JSX + Tailwind aktif, asset Vite terkompilasi, `.env` siap.                                                 |
| **Fase 2** | **Koneksi ke Database**    | ✅ **Selesai** — `SupabaseService` aktif, terhubung ke tabel `stok`, record awal (`id: 1`) terinisialisasi dan terverifikasi.                                |
| **Fase 3** | **Frontend (React UI)**    | ✅ **Selesai** — Kartu stok (`StockCards`), modal aksi cepat (`QuickActionModal`), indikator stok menipis, dan integrasi Inertia di `Dashboard.jsx`.         |
| **Fase 4** | **Fungsi & Logika Bisnis** | ✅ **Selesai** — Endpoint mutasi `POST /stok/mutasi`, update stok ke Supabase, validasi anti-stok-minus, dan riwayat mutasi di `stock_movements`.            |
| **Fase 5** | **Skema Baru & Balance**   | ✅ **Selesai** — Adaptasi skema `stok` per-baris (`priceReal` & `priceWarung`), input manual pengeluaran restock, dan kalkulasi otomatis ke tabel `Balance`. |
| **Fase 6** | **Mobile UI & PWA**        | ✅ **Selesai** — Mobile bottom nav, riwayat card list (`sm:hidden`), numpad input, manifest PWA, ikon `192x192` & `512x512`, dan service worker aktif.       |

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

### Fase 5: Adaptasi Skema `stok` Per-Baris & Integrasi Tabel `Balance`

- **Tujuan**: Menyesuaikan aplikasi dengan tabel `stok` berbasis baris produk + pencatatan finansial otomatis ke tabel `Balance` berdasarkan kolom `price`.
- **Perubahan yang Direncanakan**:
  1. **Service Layer (`SupabaseService.php`)**:
     - `getStok()`: `GET /rest/v1/stok?select=*&order=productName.asc` (mengembalikan array seluruh produk, menangani nilai `NULL` pada `stok` & `price` sebagai `0`).
     - `updateProduk(string $productName, array $data)`: `PATCH /rest/v1/stok?productName=eq.{$productName}` untuk update `stok` maupun `price`.
     - `getBalance()` & `insertBalance(array $data)`: `GET` / `POST /rest/v1/Balance` (mengirim field `produk`, `Out`, `Income`, `Tanggal`).
  2. **Logika Mutasi & Balance (`StokController.php`)**:
     - Validasi `product` dinamis terhadap baris `productName` yang ada di tabel `stok` (`isiUlang`, `gasLpg`, `aqua`, `lemin`, `crystalline`, `pristine`, dll).
     - **Stok Masuk**: tambah `stok`, hitung `total = quantity * price`, lalu insert ke `Balance` (`produk`, `Out = total`, `Income = 0`, `Tanggal = today`) — _atau `Income` sesuai konfirmasi aturan akuntansi_.
     - **Stok Keluar**: validasi `quantity <= stok`, kurangi `stok`, lalu insert ke `Balance` (`produk`, `Income = quantity * price`, `Out = 0`, `Tanggal = today`).
     - Jika `price` produk masih `NULL`/`0`, tampilkan peringatan atau opsi input/update `price` agar transaksi `Balance` tidak bernilai `0` tanpa sengaja.
  3. **Frontend (`Dashboard.jsx`, `StockCards.jsx`, `QuickActionModal.jsx`)**:
     - Render kartu stok **secara dinamis** mengikuti baris dari tabel `stok` (otomatis menampilkan 6 produk saat ini: `isiUlang`, `gasLpg`, `aqua`, `lemin`, `crystalline`, `pristine`).
     - Tampilkan harga satuan (`price`) di masing-masing kartu + tombol cepat atur/edit harga.
     - Pada `QuickActionModal`, tampilkan preview estimasi nominal (`quantity × price`) yang akan masuk ke `Balance`.
     - Tambahkan ringkasan/tabel **Balance** dari Supabase (`Tanggal`, `Produk`, `Income`, `Out`, total saldo bersih).

### Fase 6: Tampilan Mobile-First & Installable PWA (Zero Extra Dependency)

- **Tujuan**: Aplikasi nyaman dioperasikan satu tangan di layar HP kasir gudang dan bisa di-install langsung ke Home Screen Android / iOS / Desktop layaknya aplikasi native.
- **Perubahan yang Direncanakan**:
  1. **Installable PWA (Native Web Standards, tanpa package tambahan)**:
     - Buat `public/manifest.webmanifest` (`name`, `short_name`, `start_url: "/dashboard"`, `display: "standalone"`, `theme_color`, `background_color`).
     - Sediakan ikon aplikasi `192x192` dan `512x512` PNG di `public/icons/` (sekaligus mengganti favicon default).
     - Buat `public/sw.js` ringan (strategi _network-first_ agar data stok & Inertia tetap segar, dengan fallback pesan offline sederhana jika jaringan putus).
     - Pasang `<link rel="manifest">`, meta `theme-color`, `apple-mobile-web-app-capable`, `apple-touch-icon` di `resources/views/app.blade.php` serta registrasi service worker di `resources/js/app.jsx`.
     - Tambahkan tombol opsional **"Install Aplikasi"** di header/menu saat browser memicu event `beforeinstallprompt`.
  2. **Optimasi UI Mobile (`AuthenticatedLayout.jsx`, `Dashboard.jsx`, `Stok/Manage.jsx`, `StockCards.jsx`, `QuickActionModal.jsx`)**:
     - **Bottom Navigation Bar** khusus mobile (`sm:hidden`, `fixed bottom-0`) berisi shortcut **Dashboard** dan **Set Stok & Harga** (+ safe-area padding `pb-20` di konten utama agar tidak tertutup bar bawah).
     - **Touch Target Nyaman**: Minimal tinggi tombol `44px` (`min-h-[44px]`) untuk `+ Masuk`, `- Keluar`, dan `Atur Harga`.
     - **Riwayat Mobile Card List**: Di layar kecil (`sm:hidden`), tabel _Riwayat Pemasukan dan Pengeluaran_ dan _Riwayat Mutasi Terakhir_ ditampilkan sebagai daftar kartu ringkas sehingga bebas scroll horizontal; desktop tetap memakai tabel penuh (`hidden sm:block`).
     - **Numpad Mobile (`inputMode="numeric"`)**: Pada input `quantity`, `out_amount`, `priceReal`, dan `priceWarung` agar keyboard angka HP langsung terbuka.
- **Syarat Pengujian Install PWA**:
  - Di lokal, Chrome mengizinkan install PWA pada `http://127.0.0.1` / `localhost`. Untuk akses dari HP via Wi-Fi LAN atau hosting, wajib memakai **HTTPS** (mis. Cloudflare Tunnel / ngrok / hosting HTTPS).
