<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureRateLimiting();

        // Di server produksi semua tautan yang dibuat Laravel memakai https
        if ($this->app->isProduction()) {
            URL::forceScheme('https');
        }
    }

    /**
     * Batas percobaan untuk endpoint yang rawan disalahgunakan.
     * Login dibatasi per nomor + IP (mencegah tebak password), daftar per IP
     * (mencegah akun palsu massal), unggah per akun (mencegah penyimpanan penuh).
     * Batas daftar tidak terlalu ketat karena warga sering berbagi Wi-Fi saat sosialisasi.
     */
    private function configureRateLimiting(): void
    {
        $tooManyAttempts = fn () => response()->json([
            'message' => 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
        ], 429);

        RateLimiter::for('login', fn (Request $request) => Limit::perMinute(5)
            ->by($request->string('phone_whatsapp').'|'.$request->ip())
            ->response($tooManyAttempts));

        RateLimiter::for('register', fn (Request $request) => Limit::perMinute(10)
            ->by($request->ip())
            ->response($tooManyAttempts));

        RateLimiter::for('uploads', fn (Request $request) => Limit::perMinute(20)
            ->by((string) ($request->user()?->id ?? $request->ip()))
            ->response($tooManyAttempts));
    }
}
