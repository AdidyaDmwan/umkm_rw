<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\UmkmProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

/**
 * Buat satu UMKM approved beserta pemiliknya, untuk dipakai di tes katalog.
 *
 * @param  array<string, mixed>  $attributes
 */
function makeApprovedUmkm(array $attributes = []): UmkmProfile
{
    static $counter = 0;
    $counter++;

    $owner = User::create([
        'name' => "Pemilik {$counter}",
        'phone_whatsapp' => '08120000'.str_pad((string) $counter, 4, '0', STR_PAD_LEFT),
        'address' => 'RT 01',
        'role' => 'umkm_owner',
        'password_hash' => Hash::make('password-uji'),
    ]);

    $category = Category::firstOrCreate(['name' => 'Makanan']);

    return UmkmProfile::create(array_merge([
        'user_id' => $owner->id,
        'category_id' => $category->id,
        'business_name' => "Usaha {$counter}",
        'status' => 'approved',
    ], $attributes));
}

test('promosi yang sudah lewat featured_until tidak lagi dianggap aktif', function () {
    makeApprovedUmkm(['business_name' => 'Promo Lama', 'is_featured' => true, 'featured_until' => now()->subDay()->toDateString()]);
    makeApprovedUmkm(['business_name' => 'Promo Hari Ini', 'is_featured' => true, 'featured_until' => now()->toDateString()]);
    makeApprovedUmkm(['business_name' => 'Promo Aktif', 'is_featured' => true, 'featured_until' => now()->addDays(10)->toDateString()]);
    makeApprovedUmkm(['business_name' => 'Promo Tanpa Batas', 'is_featured' => true, 'featured_until' => null]);
    makeApprovedUmkm(['business_name' => 'Bukan Promo', 'is_featured' => false]);

    $featured = collect($this->getJson('/api/umkm')->assertOk()->json())
        ->mapWithKeys(fn (array $umkm): array => [$umkm['business_name'] => $umkm['is_featured']]);

    expect($featured->all())->toBe([
        'Promo Lama' => false,
        'Promo Hari Ini' => true,
        'Promo Aktif' => true,
        'Promo Tanpa Batas' => true,
        'Bukan Promo' => false,
    ]);
});

test('pencarian katalog mencocokkan nama usaha dan nama produk', function () {
    $kue = makeApprovedUmkm(['business_name' => 'Kue Bu Tejo']);
    Product::create(['umkm_id' => $kue->id, 'name' => 'Klepon Pandan', 'price' => 15000, 'stock_status' => 'available']);
    makeApprovedUmkm(['business_name' => 'Servis AC Budi']);

    $names = fn (string $search): array => collect($this->getJson('/api/umkm?search='.urlencode($search))->assertOk()->json())
        ->pluck('business_name')
        ->all();

    expect($names('klepon'))->toBe(['Kue Bu Tejo'])
        ->and($names('servis'))->toBe(['Servis AC Budi'])
        ->and($names('tidak-ada'))->toBe([]);
});

test('pencarian tidak menampilkan UMKM yang belum disetujui', function () {
    $pending = makeApprovedUmkm(['business_name' => 'Warung Pending', 'status' => 'pending']);
    Product::create(['umkm_id' => $pending->id, 'name' => 'Klepon Rahasia', 'price' => 10000, 'stock_status' => 'available']);

    expect($this->getJson('/api/umkm?search=klepon')->assertOk()->json())->toBe([]);
});

test('pemilik bisa memasang, mengubah, dan menghapus titik lokasi usahanya', function () {
    $umkm = makeApprovedUmkm();
    $owner = $umkm->user;

    $this->actingAs($owner, 'sanctum')
        ->putJson("/api/umkm/{$umkm->id}", ['latitude' => -6.2001234, 'longitude' => 106.8166789])
        ->assertOk();

    $this->getJson("/api/umkm/{$umkm->id}")
        ->assertOk()
        ->assertJsonPath('latitude', -6.2001234)
        ->assertJsonPath('longitude', 106.8166789);

    $this->actingAs($owner, 'sanctum')
        ->putJson("/api/umkm/{$umkm->id}", ['latitude' => null, 'longitude' => null])
        ->assertOk();

    expect($umkm->fresh())->latitude->toBeNull()->longitude->toBeNull();
});

test('titik lokasi harus lengkap dan masuk akal', function (array $payload) {
    $umkm = makeApprovedUmkm();

    $this->actingAs($umkm->user, 'sanctum')
        ->putJson("/api/umkm/{$umkm->id}", $payload)
        ->assertUnprocessable();
})->with([
    'hanya latitude' => [['latitude' => -6.2]],
    'hanya longitude' => [['longitude' => 106.8]],
    'latitude di luar batas' => [['latitude' => 95, 'longitude' => 106.8]],
    'bukan angka' => [['latitude' => 'rumah', 'longitude' => 106.8]],
]);

test('usaha tanpa titik lokasi tetap tampil di katalog tanpa koordinat', function () {
    makeApprovedUmkm(['business_name' => 'Tanpa Titik']);

    $this->getJson('/api/umkm')
        ->assertOk()
        ->assertJsonPath('0.latitude', null)
        ->assertJsonPath('0.longitude', null)
        ->assertJsonMissingPath('0.user.address');
});
