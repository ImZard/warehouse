<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

class SupabaseService
{
    private string $url;
    private string $key;

    public function __construct()
    {
        $this->url = rtrim(config('services.supabase.url') ?? env('SUPABASE_URL'), '/');
        $this->key = config('services.supabase.key') ?? env('SUPABASE_KEY');
    }

    private function httpClient(string $basePath, array $extraHeaders = []): PendingRequest
    {
        return Http::withHeaders(array_merge([
            'apikey' => $this->key,
            'Content-Type' => 'application/json',
        ], $extraHeaders))->baseUrl("{$this->url}{$basePath}");
    }

    private function restClient(): PendingRequest
    {
        return $this->httpClient('/rest/v1', [
            'Authorization' => "Bearer {$this->key}",
            'Prefer' => 'return=representation',
        ]);
    }

    private function authClient(): PendingRequest
    {
        return $this->httpClient('/auth/v1');
    }

    private function normalizeProduct(array $row): array
    {
        return [
            'idProduk' => $row['idProduk'] ?? null,
            'productName' => (string) ($row['productName'] ?? ''),
            'stok' => (int) ($row['stok'] ?? 0),
            'priceReal' => (float) ($row['priceReal'] ?? 0),
            'priceWarung' => (int) ($row['priceWarung'] ?? 0),
        ];
    }

    public function getProducts(): array
    {
        $rows = $this->restClient()
            ->get('/stok', ['select' => '*', 'order' => 'productName.asc'])
            ->throw()
            ->json();

        return array_map(fn (array $row) => $this->normalizeProduct($row), $rows ?? []);
    }

    public function findProduct(string $productName): ?array
    {
        $rows = $this->restClient()
            ->get('/stok', [
                'select' => '*',
                'productName' => "eq.{$productName}",
            ])
            ->throw()
            ->json();

        return isset($rows[0]) ? $this->normalizeProduct($rows[0]) : null;
    }

    public function updateProduct(string $productName, array $data): ?array
    {
        $encoded = rawurlencode($productName);
        $rows = $this->restClient()
            ->patch("/stok?productName=eq.{$encoded}", $data)
            ->throw()
            ->json();

        return isset($rows[0]) ? $this->normalizeProduct($rows[0]) : null;
    }

    public function getBalances(int $limit = 20): array
    {
        return $this->restClient()
            ->get('/Balance', [
                'select' => '*',
                'order' => 'id.desc',
                'limit' => $limit,
            ])
            ->throw()
            ->json() ?? [];
    }

    public function insertBalance(array $data): ?array
    {
        $rows = $this->restClient()
            ->post('/Balance', $data)
            ->throw()
            ->json();

        return $rows[0] ?? null;
    }

    public function signIn(string $email, string $password): array
    {
        return $this->authClient()
            ->post('/token?grant_type=password', [
                'email' => $email,
                'password' => $password,
            ])
            ->throw()
            ->json();
    }

    public function signUp(string $email, string $password, string $name): array
    {
        return $this->authClient()
            ->post('/signup', [
                'email' => $email,
                'password' => $password,
                'data' => ['name' => $name],
            ])
            ->throw()
            ->json();
    }
}
