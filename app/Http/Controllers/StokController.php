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
        $stok = null;
        $supabaseError = null;

        try {
            $stok = $supabase->getStok();
        } catch (\Throwable $e) {
            $supabaseError = 'Gagal memuat data stok dari Supabase. Periksa koneksi atau konfigurasi API key.';
        }

        return Inertia::render('Dashboard', [
            'stok' => $stok ?? [
                'id' => null,
                'gas' => 0,
                'aqua' => 0,
                'lemin' => 0,
                'isiUlang' => 0,
            ],
            'movements' => StockMovement::with('user:id,name')->latest()->limit(15)->get(),
            'supabaseError' => $supabaseError,
        ]);
    }

    public function mutate(Request $request, SupabaseService $supabase): RedirectResponse
    {
        $validated = $request->validate([
            'product' => ['required', 'in:gas,aqua,lemin,isiUlang'],
            'type' => ['required', 'in:in,out'],
            'quantity' => ['required', 'integer', 'min:1'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        try {
            $stok = $supabase->getStok();
        } catch (\Throwable $e) {
            throw ValidationException::withMessages([
                'supabase' => 'Gagal terhubung ke Supabase. Pastikan koneksi dan API key valid.',
            ]);
        }

        if (empty($stok['id'])) {
            throw ValidationException::withMessages([
                'supabase' => 'Record stok di Supabase tidak ditemukan.',
            ]);
        }

        $product = $validated['product'];
        $qty = (int) $validated['quantity'];
        $before = (int) ($stok[$product] ?? 0);

        if ($validated['type'] === 'out' && $qty > $before) {
            throw ValidationException::withMessages([
                'quantity' => "Stok tidak mencukupi (tersisa {$before} unit).",
            ]);
        }

        $after = $validated['type'] === 'in' ? $before + $qty : $before - $qty;

        try {
            $updated = $supabase->updateStok((int) $stok['id'], [$product => $after]);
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

        StockMovement::create([
            'user_id' => $request->user()?->id,
            'product' => $product,
            'type' => $validated['type'],
            'quantity' => $qty,
            'stock_before' => $before,
            'stock_after' => $after,
            'notes' => $validated['notes'] ?? null,
        ]);

        $label = $validated['type'] === 'in' ? 'Barang masuk' : 'Barang keluar';

        return redirect()->route('dashboard')->with('status', "{$label} ({$product}: {$qty} unit) berhasil disimpan.");
    }
}
