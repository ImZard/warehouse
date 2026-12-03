<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Providers\RouteServiceProvider;
use App\Services\SupabaseService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Auth/Register');
    }

    public function store(Request $request, SupabaseService $supabase): RedirectResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255',
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        $email = Str::lower((string) $request->email);

        try {
            $authData = $supabase->signUp($email, $request->password, $request->name);
        } catch (RequestException $e) {
            $message = (string) ($e->response?->json('msg')
                ?? $e->response?->json('error_description')
                ?? 'Gagal mendaftarkan akun di Supabase.');

            throw ValidationException::withMessages([
                'email' => str_contains(strtolower($message), 'already')
                    ? 'Email sudah terdaftar di Supabase.'
                    : $message,
            ]);
        } catch (ConnectionException $e) {
            throw ValidationException::withMessages([
                'email' => 'Gagal terhubung ke layanan autentikasi Supabase.',
            ]);
        }

        $user = User::updateOrCreate(
            ['email' => $email],
            [
                'name' => $request->name,
                'password' => Hash::make($request->password),
            ]
        );

        event(new Registered($user));

        if (empty($authData['access_token']) && empty($authData['session'])) {
            return redirect()->route('login')->with(
                'status',
                'Pendaftaran berhasil di Supabase. Silakan konfirmasi email Anda sebelum login.'
            );
        }

        Auth::login($user);

        return redirect(RouteServiceProvider::HOME);
    }
}
