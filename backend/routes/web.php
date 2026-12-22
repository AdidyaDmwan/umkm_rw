<?php

use App\Http\Controllers\SharePreviewController;
use Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse;
use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Route;
use Illuminate\View\Middleware\ShareErrorsFromSession;

Route::get('/', function () {
    return view('welcome');
});

// Tautan bagikan dengan pratinjau WhatsApp (lihat SharePreviewController).
// Tanpa sesi dan cookie: halaman ini hanya dibaca WhatsApp lalu dialihkan.
Route::prefix('bagikan')
    ->name('share.')
    ->middleware('throttle:120,1')
    ->withoutMiddleware([
        StartSession::class,
        ShareErrorsFromSession::class,
        PreventRequestForgery::class,
        EncryptCookies::class,
        AddQueuedCookiesToResponse::class,
    ])
    ->group(function () {
        Route::get('/umkm/{umkm}', [SharePreviewController::class, 'umkm'])->name('umkm');
        Route::get('/produk/{product}', [SharePreviewController::class, 'product'])->name('product');
        Route::get('/acara/{event}', [SharePreviewController::class, 'event'])->name('event');
    });
