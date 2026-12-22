<?php

use App\Models\Event;
use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use Database\Seeders\CategorySeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

test('data contoh demo bisa dijalankan berulang tanpa dobel', function () {
    Storage::fake('public');
    $this->seed(CategorySeeder::class);
    $this->seed(DemoSeeder::class);
    $this->seed(DemoSeeder::class);

    expect(UmkmProfile::count())->toBe(7)
        ->and(UmkmProfile::where('status', 'approved')->whereNotNull('latitude')->count())->toBe(7)
        ->and(Product::count())->toBe(22)
        ->and(Review::count())->toBe(13)
        ->and(Event::first()->event_date->isFuture())->toBeTrue()
        ->and(Event::first()->umkmProfiles()->count())->toBe(4);
});

test('setiap usaha dan produk contoh punya foto yang tersimpan', function () {
    $photoFolder = database_path('seeders/demo-photos');
    if (count(glob($photoFolder.'/*.jpg')) === 0) {
        $this->markTestSkipped('Foto demo tidak ada (tidak ikut di Git).');
    }

    Storage::fake('public');
    $this->seed(CategorySeeder::class);
    $this->seed(DemoSeeder::class);

    $photoUrls = UmkmProfile::pluck('photo_url')->merge(Product::pluck('photo_url'));

    expect($photoUrls)->toHaveCount(29)->each->toStartWith('/storage/uploads/demo/');
    $photoUrls->each(fn (string $url) => Storage::disk('public')->assertExists(substr($url, strlen('/storage/'))));
});

test('tanpa file foto, data contoh tetap dibuat tanpa foto', function () {
    Storage::fake('public');
    $this->seed(CategorySeeder::class);

    $seeder = new class extends DemoSeeder
    {
        protected function photoFolder(): string
        {
            return '/folder/yang/tidak/ada';
        }
    };
    $seeder->run();

    expect(UmkmProfile::count())->toBe(7)->and(Product::whereNotNull('photo_url')->count())->toBe(0);
});

test('nomor akun contoh tidak bisa menjadi nomor WhatsApp sungguhan', function () {
    Storage::fake('public');
    $this->seed(CategorySeeder::class);
    $this->seed(DemoSeeder::class);

    UmkmProfile::with('user')->get()->each(
        fn (UmkmProfile $umkm) => expect($umkm->user->phone_whatsapp)->toStartWith('0800')
    );
});
