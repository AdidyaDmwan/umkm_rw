<?php

use App\Models\Category;
use App\Models\Event;
use App\Models\Product;
use App\Models\UmkmProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    config(['app.frontend_url' => 'https://umkmrw09.test']);
    Storage::fake('public');
});

/**
 * @param  array<string, mixed>  $attributes
 */
function makeSharedUmkm(array $attributes = []): UmkmProfile
{
    $owner = User::create([
        'name' => 'Bu Sri',
        'phone_whatsapp' => '081200001111',
        'address' => 'Gang Mawar No. 7',
        'role' => 'umkm_owner',
        'password_hash' => Hash::make('password-uji'),
    ]);

    return UmkmProfile::create(array_merge([
        'user_id' => $owner->id,
        'category_id' => Category::firstOrCreate(['name' => 'Makanan'])->id,
        'business_name' => 'Dapur Bu Sri',
        'description' => 'Nasi kotak dan lauk rumahan.',
        'location_detail' => 'Gang Mawar, RT 02',
        'status' => 'approved',
    ], $attributes));
}

test('tautan bagikan usaha berisi judul, keterangan, foto, dan pengalihan ke aplikasi', function () {
    $photo = UploadedFile::fake()->image('dapur.png', 1600, 1200)->store('uploads', 'public');
    $umkm = makeSharedUmkm(['photo_url' => '/storage/'.$photo]);

    $response = $this->get("/bagikan/umkm/{$umkm->id}")
        ->assertOk()
        ->assertSee('<meta property="og:title" content="Dapur Bu Sri">', false)
        ->assertSee('Makanan · Gang Mawar, RT 02 · Nasi kotak dan lauk rumahan.', false)
        ->assertSee("url=https://umkmrw09.test/umkm/{$umkm->id}", false)
        ->assertDontSee('081200001111')
        ->assertDontSee('Gang Mawar No. 7');

    preg_match('/og:image" content="[^"]*\/storage\/(pratinjau\/[^"]+\.jpg)"/', $response->getContent(), $matches);
    expect($matches)->toHaveCount(2);
    Storage::disk('public')->assertExists($matches[1]);

    [$width] = getimagesizefromstring(Storage::disk('public')->get($matches[1]));
    expect($width)->toBe(600);
});

test('tautan bagikan produk menampilkan harga dan nama usahanya', function () {
    $umkm = makeSharedUmkm();
    $product = Product::create(['umkm_id' => $umkm->id, 'name' => 'Nasi kotak ayam bakar', 'price' => 25000, 'stock_status' => 'out']);

    $this->get("/bagikan/produk/{$product->id}")
        ->assertOk()
        ->assertSee('<meta property="og:title" content="Nasi kotak ayam bakar">', false)
        ->assertSee('Rp 25.000 · Dapur Bu Sri · Stok sedang habis', false)
        ->assertSee('/images/bagikan-logo.jpg', false)
        ->assertSee("url=https://umkmrw09.test/produk/{$product->id}", false);
});

test('tautan bagikan acara menampilkan tanggalnya', function () {
    $event = Event::create(['title' => 'Bazar UMKM', 'description' => 'Di balai RW.', 'event_date' => '2027-01-10']);

    $this->get("/bagikan/acara/{$event->id}")
        ->assertOk()
        ->assertSee('<meta property="og:title" content="Bazar UMKM">', false)
        ->assertSee('Minggu, 10 Januari 2027 · Di balai RW.', false);
});

test('usaha yang belum disetujui hanya mendapat pratinjau umum', function () {
    $umkm = makeSharedUmkm(['business_name' => 'Usaha Rahasia', 'status' => 'pending']);
    $product = Product::create(['umkm_id' => $umkm->id, 'name' => 'Produk Rahasia', 'price' => 1000]);

    foreach (["/bagikan/umkm/{$umkm->id}", "/bagikan/produk/{$product->id}"] as $url) {
        $this->get($url)
            ->assertOk()
            ->assertSee('<meta property="og:title" content="UMKM RW 09">', false)
            ->assertDontSee('Rahasia');
    }
});

test('isi usaha di-escape dan foto di luar folder storage tidak dibaca', function () {
    $umkm = makeSharedUmkm([
        'business_name' => '"><script>alert(1)</script>',
        'photo_url' => '/storage/../../.env',
    ]);

    $this->get("/bagikan/umkm/{$umkm->id}")
        ->assertOk()
        ->assertDontSee('<script>alert(1)</script>', false)
        ->assertSee('/images/bagikan-logo.jpg', false);
});

test('tautan bagikan tidak membuat sesi atau cookie', function () {
    $umkm = makeSharedUmkm();

    $response = $this->get("/bagikan/umkm/{$umkm->id}")->assertOk();

    expect($response->headers->getCookies())->toBeEmpty();
});

test('tautan bagikan untuk data yang tidak ada mengembalikan 404', function () {
    $this->get('/bagikan/umkm/999')->assertNotFound();
    $this->get('/bagikan/produk/999')->assertNotFound();
});
