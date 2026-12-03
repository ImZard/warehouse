<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\SupabaseService;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StokDashboardTest extends TestCase
{
    public function test_dashboard_renders_stok_from_supabase(): void
    {
        $this->mock(SupabaseService::class, function ($mock) {
            $mock->shouldReceive('getStok')->once()->andReturn([
                'id' => 1,
                'gas' => 12,
                'aqua' => 4,
                'lemin' => 8,
                'isiUlang' => 0,
            ]);
        });

        $user = User::factory()->make(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('stok.gas', 12)
                ->where('stok.aqua', 4)
                ->where('stok.lemin', 8)
                ->where('stok.isiUlang', 0)
                ->where('supabaseError', null)
            );
    }

    public function test_dashboard_handles_supabase_connection_error(): void
    {
        $this->mock(SupabaseService::class, function ($mock) {
            $mock->shouldReceive('getStok')->once()->andThrow(new \RuntimeException('Network down'));
        });

        $user = User::factory()->make(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('stok.gas', 0)
                ->where('supabaseError', 'Gagal memuat data stok dari Supabase. Periksa koneksi atau konfigurasi API key.')
            );
    }
}
