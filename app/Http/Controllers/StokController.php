<?php

namespace App\Http\Controllers;

use App\Services\SupabaseService;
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
            'supabaseError' => $supabaseError,
        ]);
    }
}
