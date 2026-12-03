<?php

namespace Tests\Feature\Auth;

use App\Providers\RouteServiceProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_can_be_rendered(): void
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_new_users_can_register_via_supabase_auth(): void
    {
        Http::fake([
            '*/auth/v1/signup' => Http::response([
                'access_token' => 'fake-jwt',
                'user' => [
                    'id' => 'uuid-456',
                    'email' => 'test@example.com',
                ],
            ], 200),
        ]);

        $response = $this->post('/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $this->assertAuthenticated();
        $this->assertDatabaseHas('users', [
            'email' => 'test@example.com',
            'name' => 'Test User',
        ]);
        $response->assertRedirect(RouteServiceProvider::HOME);
    }

    public function test_registration_requiring_email_confirmation_redirects_to_login(): void
    {
        Http::fake([
            '*/auth/v1/signup' => Http::response([
                'id' => 'uuid-789',
                'email' => 'confirm@example.com',
            ], 200),
        ]);

        $response = $this->post('/register', [
            'name' => 'Confirm User',
            'email' => 'confirm@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $this->assertGuest();
        $response->assertRedirect(route('login'));
        $response->assertSessionHas('status');
    }
}
