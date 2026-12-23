<?php

namespace Tests\Feature;

use App\Models\StockMovement;
use App\Models\User;
use App\Services\SupabaseService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StokDashboardTest extends TestCase
{
    use DatabaseTransactions;

    public function test_dashboard_renders_products_and_balances_from_supabase(): void
    {
        $this->mock(SupabaseService::class, function ($mock) {
            $mock->shouldReceive('getProducts')->once()->andReturn([
                ['idProduk' => '2026-12-22', 'productName' => 'gasLpg', 'stok' => 12, 'priceReal' => 22000, 'priceWarung' => 20000],
                ['idProduk' => '2026-12-22', 'productName' => 'aqua', 'stok' => 4, 'priceReal' => 20000, 'priceWarung' => 18000],
            ]);
            $mock->shouldReceive('getBalances')->once()->with(20)->andReturn([
                ['id' => 1, 'produk' => 'gasLpg', 'Out' => 100000, 'Income' => 0, 'Tanggal' => '2026-12-22'],
            ]);
        });

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->has('products', 2)
                ->where('products.0.productName', 'gasLpg')
                ->where('products.0.stok', 12)
                ->where('products.0.priceReal', 22000)
                ->where('products.0.priceWarung', 20000)
                ->has('balances', 1)
                ->where('balances.0.Out', 100000)
                ->where('supabaseError', null)
                ->has('movements', 0)
            );
    }

    public function test_stok_manage_page_renders_products_from_supabase(): void
    {
        $this->mock(SupabaseService::class, function ($mock) {
            $mock->shouldReceive('getProducts')->once()->andReturn([
                ['idProduk' => '2026-12-22', 'productName' => 'gasLpg', 'stok' => 12, 'priceReal' => 22000, 'priceWarung' => 20000],
            ]);
        });

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->get('/stok')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Stok/Manage')
                ->has('products', 1)
                ->where('products.0.productName', 'gasLpg')
                ->where('supabaseError', null)
            );
    }

    public function test_dashboard_handles_supabase_connection_error(): void
    {
        $this->mock(SupabaseService::class, function ($mock) {
            $mock->shouldReceive('getProducts')->once()->andThrow(new \RuntimeException('Network down'));
        });

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->has('products', 0)
                ->has('balances', 0)
                ->where('supabaseError', 'Gagal memuat data stok & balance dari Supabase. Periksa koneksi atau konfigurasi API key.')
            );
    }

    public function test_inbound_mutation_updates_stok_inserts_manual_balance_out_and_logs_movement(): void
    {
        Http::fake([
            '*/rest/v1/stok?select=%2A&productName=eq.gasLpg' => Http::response([
                ['idProduk' => '2026-12-22', 'productName' => 'gasLpg', 'stok' => 10, 'priceReal' => 22000, 'priceWarung' => 20000],
            ], 200),
            '*/rest/v1/stok?productName=eq.gasLpg' => Http::response([
                ['idProduk' => '2026-12-22', 'productName' => 'gasLpg', 'stok' => 15, 'priceReal' => 22000, 'priceWarung' => 20000],
            ], 200),
            '*/rest/v1/Balance' => Http::response([
                ['id' => 1, 'produk' => 'gasLpg', 'Out' => 85000, 'Income' => 0, 'Tanggal' => now()->toDateString()],
            ], 201),
        ]);

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->post('/stok/mutasi', [
                'product' => 'gasLpg',
                'type' => 'in',
                'quantity' => 5,
                'out_amount' => 85000,
                'notes' => 'Restock agen',
            ])
            ->assertRedirect(route('stok.manage'))
            ->assertSessionHas('status');

        Http::assertSent(fn ($request) => $request->method() === 'POST'
            && str_contains($request->url(), '/rest/v1/Balance')
            && $request['produk'] === 'gasLpg'
            && $request['Out'] === 85000
            && $request['Income'] === 0
            && $request['Tanggal'] === now()->toDateString()
        );

        $this->assertDatabaseHas('stock_movements', [
            'user_id' => $user->id,
            'product' => 'gasLpg',
            'type' => 'in',
            'quantity' => 5,
            'stock_before' => 10,
            'stock_after' => 15,
            'notes' => 'Restock agen',
        ]);
    }

    public function test_outbound_mutation_supports_price_real_and_price_warung(): void
    {
        Http::fake([
            '*/rest/v1/stok?select=%2A&productName=eq.aqua' => Http::response([
                ['idProduk' => '2026-12-22', 'productName' => 'aqua', 'stok' => 10, 'priceReal' => 20000, 'priceWarung' => 18000],
            ], 200),
            '*/rest/v1/stok?productName=eq.aqua' => Http::response([
                ['idProduk' => '2026-12-22', 'productName' => 'aqua', 'stok' => 7, 'priceReal' => 20000, 'priceWarung' => 18000],
            ], 200),
            '*/rest/v1/Balance' => Http::response([
                ['id' => 2, 'produk' => 'aqua', 'Out' => 0, 'Income' => 54000, 'Tanggal' => now()->toDateString()],
            ], 201),
        ]);

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->post('/stok/mutasi', [
                'product' => 'aqua',
                'type' => 'out',
                'quantity' => 3,
                'price_type' => 'priceWarung',
                'notes' => 'Distribusi warung',
            ])
            ->assertRedirect(route('stok.manage'))
            ->assertSessionHas('status');

        Http::assertSent(fn ($request) => $request->method() === 'POST'
            && str_contains($request->url(), '/rest/v1/Balance')
            && $request['produk'] === 'aqua'
            && $request['Out'] === 0
            && $request['Income'] === 54000
        );
    }

    public function test_outbound_mutation_with_price_real_records_income(): void
    {
        Http::fake([
            '*/rest/v1/stok?select=%2A&productName=eq.aqua' => Http::response([
                ['idProduk' => '2026-12-22', 'productName' => 'aqua', 'stok' => 10, 'priceReal' => 20000, 'priceWarung' => 18000],
            ], 200),
            '*/rest/v1/stok?productName=eq.aqua' => Http::response([
                ['idProduk' => '2026-12-22', 'productName' => 'aqua', 'stok' => 8, 'priceReal' => 20000, 'priceWarung' => 18000],
            ], 200),
            '*/rest/v1/Balance' => Http::response([
                ['id' => 3, 'produk' => 'aqua', 'Out' => 0, 'Income' => 40000, 'Tanggal' => now()->toDateString()],
            ], 201),
        ]);

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->post('/stok/mutasi', [
                'product' => 'aqua',
                'type' => 'out',
                'quantity' => 2,
                'price_type' => 'priceReal',
            ])
            ->assertRedirect(route('stok.manage'))
            ->assertSessionHas('status');

        Http::assertSent(fn ($request) => $request->method() === 'POST'
            && str_contains($request->url(), '/rest/v1/Balance')
            && $request['produk'] === 'aqua'
            && $request['Out'] === 0
            && $request['Income'] === 40000
        );
    }

    public function test_outbound_mutation_rejects_insufficient_stock(): void
    {
        $this->mock(SupabaseService::class, function ($mock) {
            $mock->shouldReceive('findProduct')->once()->with('gasLpg')->andReturn([
                'idProduk' => '2026-12-22',
                'productName' => 'gasLpg',
                'stok' => 3,
                'priceReal' => 22000,
                'priceWarung' => 20000,
            ]);
            $mock->shouldNotReceive('updateProduct');
            $mock->shouldNotReceive('insertBalance');
        });

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->from('/dashboard')
            ->post('/stok/mutasi', [
                'product' => 'gasLpg',
                'type' => 'out',
                'quantity' => 4,
                'price_type' => 'priceReal',
            ])
            ->assertRedirect('/dashboard')
            ->assertSessionHasErrors('quantity');

        $this->assertSame(0, StockMovement::count());
    }

    public function test_balance_failure_rolls_back_stok_update(): void
    {
        $this->mock(SupabaseService::class, function ($mock) {
            $mock->shouldReceive('findProduct')->once()->with('lemin')->andReturn([
                'idProduk' => '2026-12-22',
                'productName' => 'lemin',
                'stok' => 5,
                'priceReal' => 17000,
                'priceWarung' => 15000,
            ]);
            $mock->shouldReceive('updateProduct')->once()->with('lemin', ['stok' => 10])->andReturn([
                'productName' => 'lemin',
                'stok' => 10,
                'priceReal' => 17000,
                'priceWarung' => 15000,
            ]);
            $mock->shouldReceive('insertBalance')->once()->andThrow(new \RuntimeException('Balance insert failed'));
            $mock->shouldReceive('updateProduct')->once()->with('lemin', ['stok' => 5])->andReturn([
                'productName' => 'lemin',
                'stok' => 5,
                'priceReal' => 17000,
                'priceWarung' => 15000,
            ]);
        });

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->from('/dashboard')
            ->post('/stok/mutasi', [
                'product' => 'lemin',
                'type' => 'in',
                'quantity' => 5,
                'out_amount' => 70000,
            ])
            ->assertRedirect('/dashboard')
            ->assertSessionHasErrors('supabase');

        $this->assertSame(0, StockMovement::count());
    }

    public function test_both_prices_can_be_updated_in_supabase(): void
    {
        Http::fake([
            '*/rest/v1/stok?select=%2A&productName=eq.crystalline' => Http::response([
                ['idProduk' => '2026-12-22', 'productName' => 'crystalline', 'stok' => 0, 'priceReal' => null, 'priceWarung' => null],
            ], 200),
            '*/rest/v1/stok?productName=eq.crystalline' => Http::response([
                ['idProduk' => '2026-12-22', 'productName' => 'crystalline', 'stok' => 0, 'priceReal' => 19000, 'priceWarung' => 17000],
            ], 200),
        ]);

        $user = User::factory()->create(['email_verified_at' => now()]);

        $this->actingAs($user)
            ->patch('/stok/price', [
                'product' => 'crystalline',
                'priceReal' => 19000,
                'priceWarung' => 17000,
            ])
            ->assertRedirect(route('stok.manage'))
            ->assertSessionHas('status');

        Http::assertSent(fn ($request) => $request->method() === 'PATCH'
            && str_contains($request->url(), '/rest/v1/stok?productName=eq.crystalline')
            && (float) $request['priceReal'] === 19000.0
            && (int) $request['priceWarung'] === 17000
        );
    }
}
