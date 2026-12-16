<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

test('profil pengguna menyertakan jumlah favorit, ulasan, dan usaha miliknya', function () {
    $owner = User::create([
        'name' => 'Bu Rina',
        'phone_whatsapp' => '081233330001',
        'address' => 'Blok B No. 2',
        'role' => 'umkm_owner',
        'password_hash' => Hash::make('password-uji'),
    ]);

    $umkm = UmkmProfile::create([
        'user_id' => $owner->id,
        'category_id' => Category::firstOrCreate(['name' => 'Makanan'])->id,
        'business_name' => 'Kue Bu Rina',
        'status' => 'approved',
    ]);

    $products = collect(['Bolu Pandan', 'Lapis Legit'])->map(fn (string $name) => Product::create([
        'umkm_id' => $umkm->id,
        'name' => $name,
        'price' => '30000',
        'stock_status' => 'available',
    ]));

    $warga = User::create([
        'name' => 'Pak Dedi',
        'phone_whatsapp' => '081233330002',
        'address' => 'Blok D No. 9',
        'role' => 'warga',
        'password_hash' => Hash::make('password-uji'),
    ]);

    $warga->favoriteProducts()->attach($products->pluck('id'));
    Review::create(['product_id' => $products->first()->id, 'user_id' => $warga->id, 'rating' => 5, 'comment' => 'Enak']);

    Sanctum::actingAs($warga);
    $this->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('favorites_count', 2)
        ->assertJsonPath('reviews_count', 1)
        ->assertJsonPath('umkm_profiles_count', 0)
        ->assertJsonMissingPath('password_hash');

    Sanctum::actingAs($owner);
    $this->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('favorites_count', 0)
        ->assertJsonPath('umkm_profiles_count', 1);
});
