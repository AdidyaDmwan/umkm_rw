<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\UmkmProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

/**
 * Buat satu produk di UMKM approved, beserta seorang warga.
 *
 * @return array{product: Product, warga: User, owner: User}
 */
function makeCatalogProduct(): array
{
    $owner = User::create([
        'name' => 'Bu Sri',
        'phone_whatsapp' => '081211110001',
        'address' => 'Blok C No. 7',
        'role' => 'umkm_owner',
        'password_hash' => Hash::make('password-uji'),
    ]);

    $warga = User::create([
        'name' => 'Pak Joko',
        'phone_whatsapp' => '081211110002',
        'address' => 'Blok A No. 1',
        'role' => 'warga',
        'password_hash' => Hash::make('password-uji'),
    ]);

    $umkm = UmkmProfile::create([
        'user_id' => $owner->id,
        'category_id' => Category::firstOrCreate(['name' => 'Makanan'])->id,
        'business_name' => 'Nasi Uduk Bu Sri',
        'status' => 'approved',
    ]);

    $product = Product::create([
        'umkm_id' => $umkm->id,
        'name' => 'Nasi Uduk Komplit',
        'price' => '15000',
        'stock_status' => 'available',
    ]);

    return ['product' => $product, 'warga' => $warga, 'owner' => $owner];
}

test('daftar produk menyertakan kategori, nomor WhatsApp penjual, dan rating', function () {
    ['product' => $product] = makeCatalogProduct();

    $response = $this->getJson('/api/products')->assertOk();

    $item = collect($response->json())->firstWhere('id', $product->id);

    expect($item['umkm_profile']['category']['name'])->toBe('Makanan')
        ->and($item['umkm_profile']['user']['phone_whatsapp'])->toBe('081211110001')
        ->and($item['umkm_profile']['user'])->not->toHaveKey('address')
        ->and($item['reviews_count'])->toBe(0)
        ->and($item)->toHaveKey('reviews_avg_rating');
});

test('tamu selalu menerima is_favorited false', function () {
    ['product' => $product] = makeCatalogProduct();

    $item = collect($this->getJson('/api/products')->json())->firstWhere('id', $product->id);

    expect($item['is_favorited'])->toBeFalse();
});

test('warga yang login melihat produk favoritnya ditandai', function () {
    ['product' => $product, 'warga' => $warga, 'owner' => $owner] = makeCatalogProduct();

    $warga->favoriteProducts()->attach($product->id);

    Sanctum::actingAs($warga);
    $item = collect($this->getJson('/api/products')->json())->firstWhere('id', $product->id);
    expect($item['is_favorited'])->toBeTrue();

    Sanctum::actingAs($owner);
    $item = collect($this->getJson('/api/products')->json())->firstWhere('id', $product->id);
    expect($item['is_favorited'])->toBeFalse();
});
