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

    public function getStok(): ?array
    {
        $response = $this->restClient()->get('/stok', ['select' => '*'])->throw();
        $data = $response->json();

        // Auto-initialize record pertama jika tabel stok masih kosong
        if (empty($data)) {
            return $this->insertStok([
                'gas' => 0,
                'aqua' => 0,
                'lemin' => 0,
                'isiUlang' => 0,
            ]);
        }

        return $data[0] ?? null;
    }

    public function updateStok(int $id, array $data): ?array
    {
        $response = $this->restClient()->patch("/stok?id=eq.{$id}", $data)->throw();
        $result = $response->json();
        return $result[0] ?? null;
    }

    public function insertStok(array $data): ?array
    {
        $response = $this->restClient()->post('/stok', $data)->throw();
        $result = $response->json();
        return $result[0] ?? null;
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
