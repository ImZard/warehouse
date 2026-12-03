<?php

namespace Tests\Feature\Auth;

use App\Providers\RouteServiceProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_screen_can_be_rendered(): void
    {
        $response = $this->get('/login');

        $response->assertStatus(200);
    }

    public function test_users_can_authenticate_using_supabase_auth(): void
    {
        Http::fake([
            '*/auth/v1/token?grant_type=password' => Http::response([
                'access_token' => 'fake-jwt',
                'user' => [
                    'id' => 'uuid-123',
                    'email' => 'zaidanersya90@gmail.com',
                    'user_metadata' => [],
                ],
            ], 200),
        ]);

        $response = $this->post('/login', [
            'email' => 'zaidanersya90@gmail.com',
            'password' => 'secret123',
        ]);

        $this->assertAuthenticated();
        $this->assertDatabaseHas('users', [
            'email' => 'zaidanersya90@gmail.com',
            'name' => 'zaidanersya90',
        ]);
        $response->assertRedirect(RouteServiceProvider::HOME);
    }

    public function test_users_can_not_authenticate_with_invalid_password(): void
    {
        Http::fake([
            '*/auth/v1/token?grant_type=password' => Http::response([
                'error' => 'invalid_grant',
                'error_description' => 'Invalid login credentials',
            ], 400),
        ]);

        $this->post('/login', [
            'email' => 'zaidanersya90@gmail.com',
            'password' => 'wrong-password',
        ]);

        $this->assertGuest();
    }
}
