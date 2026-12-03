<?php

namespace Tests\Feature;

use App\Models\StockMovement;
use App\Models\User;
use App\Services\SupabaseService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StokDashboardTest extends TestCase
{
    use DatabaseTransactions;

    public function test_dashboard_renders_stok_and_movements_from_supabase(): void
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

        $user = User::factory()->create(['email_verified_at' => now()]);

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
                ->has('movements', 0)
            );
    }

    public function test_dashboard_handles_supabase_connection_error(): void
    {
        $this->mock(SupabaseService::class, function ($mock) {
            $mock->shouldReceive('getStok')->once()->andThrow(new \RuntimeException('Network down'));
        });

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('stok.gas', 0)
                ->where('supabaseError', 'Gagal memuat data stok dari Supabase. Periksa koneksi atau konfigurasi API key.')
            );
    }

    public function test_inbound_mutation_updates_supabase_and_logs_movement(): void
    {
        $this->mock(SupabaseService::class, function ($mock) {
            $mock->shouldReceive('getStok')->once()->andReturn([
                'id' => 1,
                'gas' => 10,
                'aqua' => 5,
                'lemin' => 3,
                'isiUlang' => 2,
            ]);
            $mock->shouldReceive('updateStok')
                ->once()
                ->with(1, ['gas' => 15])
                ->andReturn(['id' => 1, 'gas' => 15]);
        });

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->post('/stok/mutasi', [
                'product' => 'gas',
                'type' => 'in',
                'quantity' => 5,
                'notes' => 'Restock agen',
            ])
            ->assertRedirect(route('dashboard'))
            ->assertSessionHas('status');

        $this->assertDatabaseHas('stock_movements', [
            'user_id' => $user->id,
            'product' => 'gas',
            'type' => 'in',
            'quantity' => 5,
            'stock_before' => 10,
            'stock_after' => 15,
            'notes' => 'Restock agen',
        ]);
    }

    public function test_outbound_mutation_rejects_insufficient_stock(): void
    {
        $this->mock(SupabaseService::class, function ($mock) {
            $mock->shouldReceive('getStok')->once()->andReturn([
                'id' => 1,
                'gas' => 3,
                'aqua' => 5,
                'lemin' => 3,
                'isiUlang' => 2,
            ]);
            $mock->shouldNotReceive('updateStok');
        });

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->from('/dashboard')
            ->post('/stok/mutasi', [
                'product' => 'gas',
                'type' => 'out',
                'quantity' => 4,
                'notes' => 'Penjualan',
            ])
            ->assertRedirect('/dashboard')
            ->assertSessionHasErrors('quantity');

        $this->assertSame(0, StockMovement::count());
    }
}
