<?php

namespace App\Http\Controllers;

use App\Models\StockMovement;
use App\Services\SupabaseService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class StokController extends Controller
{
    public function index(SupabaseService $supabase): Response
    {
        $products = [];
        $balances = [];
        $supabaseError = null;

        try {
            $products = $supabase->getProducts();
            $balances = $supabase->getBalances(20);
        } catch (\Throwable $e) {
            $supabaseError = 'Gagal memuat data stok & balance dari Supabase. Periksa koneksi atau konfigurasi API key.';
        }

        return Inertia::render('Dashboard', [
            'products' => $products,
            'balances' => $balances,
            'movements' => StockMovement::with('user:id,name')->latest()->limit(15)->get(),
            'supabaseError' => $supabaseError,
        ]);
    }

    public function manage(SupabaseService $supabase): Response
    {
        $products = [];
        $supabaseError = null;

        try {
            $products = $supabase->getProducts();
        } catch (\Throwable $e) {
            $supabaseError = 'Gagal memuat data stok dari Supabase. Periksa koneksi atau konfigurasi API key.';
        }

        return Inertia::render('Stok/Manage', [
            'products' => $products,
            'supabaseError' => $supabaseError,
        ]);
    }

    public function mutate(Request $request, SupabaseService $supabase): RedirectResponse
    {
        $validated = $request->validate([
            'product' => ['required', 'string', 'max:64'],
            'type' => ['required', 'in:in,out'],
            'quantity' => ['required', 'integer', 'min:1'],
            'price_type' => ['required_if:type,out', 'nullable', 'in:priceReal,priceWarung'],
            'out_amount' => ['required_if:type,in', 'nullable', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        try {
            $productRow = $supabase->findProduct($validated['product']);
        } catch (\Throwable $e) {
            throw ValidationException::withMessages([
                'supabase' => 'Gagal terhubung ke Supabase. Pastikan koneksi dan API key valid.',
            ]);
        }

        if (! $productRow) {
            throw ValidationException::withMessages([
                'product' => 'Produk tidak ditemukan di tabel stok Supabase.',
            ]);
        }

        $productName = $productRow['productName'];
        $before = (int) ($productRow['stok'] ?? 0);
        $qty = (int) $validated['quantity'];

        if ($validated['type'] === 'out' && $qty > $before) {
            throw ValidationException::withMessages([
                'quantity' => "Stok tidak mencukupi (tersisa {$before} unit).",
            ]);
        }

        $after = $validated['type'] === 'in' ? $before + $qty : $before - $qty;

        try {
            $updated = $supabase->updateProduct($productName, ['stok' => $after]);
        } catch (\Throwable $e) {
            throw ValidationException::withMessages([
                'supabase' => 'Gagal menyimpan perubahan stok ke Supabase.',
            ]);
        }

        if (! $updated) {
            throw ValidationException::withMessages([
                'supabase' => 'Supabase tidak mengembalikan data stok yang diperbarui.',
            ]);
        }

        if ($validated['type'] === 'in') {
            $totalAmount = (int) ($validated['out_amount'] ?? 0);
            $balancePayload = [
                'produk' => $productName,
                'Out' => $totalAmount,
                'Income' => 0,
                'Tanggal' => now()->toDateString(),
            ];
        } else {
            $priceType = $validated['price_type'] ?? 'priceReal';
            $unitPrice = (float) ($productRow[$priceType] ?? 0);
            $totalAmount = (int) round($qty * $unitPrice);
            $balancePayload = [
                'produk' => $productName,
                'Out' => 0,
                'Income' => $totalAmount,
                'Tanggal' => now()->toDateString(),
            ];
        }

        try {
            $supabase->insertBalance($balancePayload);
        } catch (\Throwable $e) {
            // Kompensasi rollback stok agar konsisten jika insert ke Balance gagal
            try {
                $supabase->updateProduct($productName, ['stok' => $before]);
            } catch (\Throwable $ignored) {
            }

            throw ValidationException::withMessages([
                'supabase' => 'Gagal mencatat transaksi ke tabel Balance Supabase.',
            ]);
        }

        StockMovement::create([
            'user_id' => $request->user()?->id,
            'product' => $productName,
            'type' => $validated['type'],
            'quantity' => $qty,
            'stock_before' => $before,
            'stock_after' => $after,
            'notes' => $validated['notes'] ?? null,
        ]);

        $label = $validated['type'] === 'in' ? 'Barang masuk' : 'Barang keluar';
        $formattedAmount = number_format($totalAmount, 0, ',', '.');

        return redirect()->route('stok.manage')->with(
            'status',
            "{$label} ({$productName}: {$qty} unit, Nominal Rp {$formattedAmount}) berhasil disimpan."
        );
    }

    public function updatePrice(Request $request, SupabaseService $supabase): RedirectResponse
    {
        $validated = $request->validate([
            'product' => ['required', 'string', 'max:64'],
            'priceReal' => ['required', 'numeric', 'min:0'],
            'priceWarung' => ['required', 'integer', 'min:0'],
        ]);

        try {
            $productRow = $supabase->findProduct($validated['product']);
        } catch (\Throwable $e) {
            throw ValidationException::withMessages([
                'supabase' => 'Gagal terhubung ke Supabase.',
            ]);
        }

        if (! $productRow) {
            throw ValidationException::withMessages([
                'product' => 'Produk tidak ditemukan di tabel stok Supabase.',
            ]);
        }

        try {
            $supabase->updateProduct($productRow['productName'], [
                'priceReal' => (float) $validated['priceReal'],
                'priceWarung' => (int) $validated['priceWarung'],
            ]);
        } catch (\Throwable $e) {
            throw ValidationException::withMessages([
                'supabase' => 'Gagal memperbarui harga produk di Supabase.',
            ]);
        }

        $realFormatted = number_format((float) $validated['priceReal'], 0, ',', '.');
        $warungFormatted = number_format((int) $validated['priceWarung'], 0, ',', '.');

        return redirect()->route('stok.manage')->with(
            'status',
            "Harga {$productRow['productName']} diperbarui (Jual: Rp {$realFormatted}, Warung: Rp {$warungFormatted})."
        );
    }
}
