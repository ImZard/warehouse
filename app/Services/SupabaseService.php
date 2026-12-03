<?php

namespace App\Services;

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

    private function client()
    {
        return Http::withHeaders([
            'apikey' => $this->key,
            'Authorization' => "Bearer {$this->key}",
            'Content-Type' => 'application/json',
            'Prefer' => 'return=representation',
        ])->baseUrl("{$this->url}/rest/v1");
    }

    public function getStok(): ?array
    {
        $response = $this->client()->get('/stok', ['select' => '*'])->throw();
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
        $response = $this->client()->patch("/stok?id=eq.{$id}", $data)->throw();
        $result = $response->json();
        return $result[0] ?? null;
    }

    public function insertStok(array $data): ?array
    {
        $response = $this->client()->post('/stok', $data)->throw();
        $result = $response->json();
        return $result[0] ?? null;
    }
}
