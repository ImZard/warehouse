<?php

namespace App\Http\Requests\Auth;

use App\Models\User;
use App\Services\SupabaseService;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ];
    }

    public function authenticate(): void
    {
        $this->ensureIsNotRateLimited();

        $email = Str::lower((string) $this->input('email'));
        $password = (string) $this->input('password');

        try {
            $authData = app(SupabaseService::class)->signIn($email, $password);
        } catch (RequestException $e) {
            RateLimiter::hit($this->throttleKey());

            $message = (string) ($e->response?->json('error_description')
                ?? $e->response?->json('msg')
                ?? '');

            throw ValidationException::withMessages([
                'email' => str_contains(strtolower($message), 'not confirmed')
                    ? 'Email belum dikonfirmasi di Supabase.'
                    : trans('auth.failed'),
            ]);
        } catch (ConnectionException $e) {
            throw ValidationException::withMessages([
                'email' => 'Gagal terhubung ke layanan autentikasi Supabase.',
            ]);
        }

        RateLimiter::clear($this->throttleKey());

        $metaName = trim((string) ($authData['user']['user_metadata']['name'] ?? ''));
        $name = $metaName !== '' ? $metaName : Str::before($email, '@');

        // Sinkronisasi user Supabase ke SQLite lokal untuk session Laravel & relasi stock_movements
        $user = User::updateOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password' => Hash::make($password),
            ]
        );

        Auth::login($user, $this->boolean('remember'));
    }

    public function ensureIsNotRateLimited(): void
    {
        if (! RateLimiter::tooManyAttempts($this->throttleKey(), 5)) {
            return;
        }

        event(new Lockout($this));

        $seconds = RateLimiter::availableIn($this->throttleKey());

        throw ValidationException::withMessages([
            'email' => trans('auth.throttle', [
                'seconds' => $seconds,
                'minutes' => ceil($seconds / 60),
            ]),
        ]);
    }

    public function throttleKey(): string
    {
        return Str::transliterate(Str::lower($this->input('email')).'|'.$this->ip());
    }
}
