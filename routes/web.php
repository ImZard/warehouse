<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\StokController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| contains the "web" middleware group. Now create something great!
|
*/

Route::redirect('/', '/dashboard');

Route::get('/dashboard', [StokController::class, 'index'])
    ->middleware(['auth', 'verified'])
    ->name('dashboard');

Route::get('/stok', [StokController::class, 'manage'])
    ->middleware(['auth', 'verified'])
    ->name('stok.manage');

Route::post('/stok/mutasi', [StokController::class, 'mutate'])
    ->middleware(['auth', 'verified'])
    ->name('stok.mutate');

Route::patch('/stok/price', [StokController::class, 'updatePrice'])
    ->middleware(['auth', 'verified'])
    ->name('stok.price');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
