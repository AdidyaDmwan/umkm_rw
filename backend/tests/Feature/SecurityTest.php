<?php

use App\Models\Category;
use App\Models\Event;
use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

function makeResident(string $phone, string $role = 'warga'): User
{
    return User::create([
        'name' => 'Warga '.$phone,
        'phone_whatsapp' => $phone,
        'address' => 'Jl. Rahasia No. '.substr($phone, -2),
        'role' => $role,
        'password_hash' => Hash::make('password-uji'),
    ]);
}

function makeShop(User $owner, string $status = 'approved', bool $showContact = true): UmkmProfile
{
    return UmkmProfile::create([
        'user_id' => $owner->id,
        'category_id' => Category::firstOrCreate(['name' => 'Makanan'])->id,
        'business_name' => 'Usaha '.$owner->name,
        'status' => $status,
        'show_contact' => $showContact,
    ]);
}

function makeShopProduct(UmkmProfile $umkm): Product
{
    return Product::create([
        'umkm_id' => $umkm->id,
        'name' => 'Produk '.$umkm->business_name,
        'price' => '10000',
        'stock_status' => 'available',
    ]);
}

// ─── Data pribadi warga ─────────────────────────────────────────────────

test('endpoint publik tidak pernah mengirim alamat atau peran pemilik usaha', function () {
    $umkm = makeShop(makeResident('081200000101', 'umkm_owner'));
    $product = makeShopProduct($umkm);

    $listed = collect($this->getJson('/api/umkm')->assertOk()->json())->firstWhere('id', $umkm->id);
    $shown = $this->getJson("/api/umkm/{$umkm->id}")->assertOk()->json();
    $productShown = $this->getJson("/api/products/{$product->id}")->assertOk()->json();
    $productListed = collect($this->getJson('/api/products')->assertOk()->json())->firstWhere('id', $product->id);

    foreach ([$listed['user'], $shown['user'], $productShown['umkm_profile']['user'], $productListed['umkm_profile']['user']] as $owner) {
        expect($owner)->toHaveKeys(['id', 'name', 'phone_whatsapp'])
            ->not->toHaveKeys(['address', 'role', 'created_at', 'password_hash']);
    }
});

test('nomor WhatsApp disembunyikan bila pemilik tidak mengizinkan kontak', function () {
    $umkm = makeShop(makeResident('081200000102', 'umkm_owner'), showContact: false);
    $product = makeShopProduct($umkm);

    $listed = collect($this->getJson('/api/umkm')->json())->firstWhere('id', $umkm->id);
    $productListed = collect($this->getJson('/api/products')->json())->firstWhere('id', $product->id);

    expect($listed['user'])->not->toHaveKey('phone_whatsapp')
        ->and($this->getJson("/api/umkm/{$umkm->id}")->json('user'))->not->toHaveKey('phone_whatsapp')
        ->and($this->getJson("/api/products/{$product->id}")->json('umkm_profile.user'))->not->toHaveKey('phone_whatsapp')
        ->and($productListed['umkm_profile']['user'])->not->toHaveKey('phone_whatsapp');
});

test('dari penulis ulasan hanya nama yang dikirim', function () {
    $product = makeShopProduct(makeShop(makeResident('081200000103', 'umkm_owner')));
    $reviewer = makeResident('081200000104');
    Review::create(['product_id' => $product->id, 'user_id' => $reviewer->id, 'rating' => 4, 'comment' => 'Mantap']);

    $reviewUser = $this->getJson("/api/products/{$product->id}")->assertOk()->json('reviews.0.user');

    expect(array_keys($reviewUser))->toEqualCanonicalizing(['id', 'name']);
});

// ─── Usaha yang belum disetujui ─────────────────────────────────────────

test('usaha yang belum disetujui hanya bisa dibuka pemilik dan admin', function (string $status) {
    $owner = makeResident('081200000105', 'umkm_owner');
    $umkm = makeShop($owner, $status);
    $product = makeShopProduct($umkm);

    $this->getJson("/api/umkm/{$umkm->id}")->assertNotFound();
    $this->getJson("/api/products/{$product->id}")->assertNotFound();

    Sanctum::actingAs(makeResident('081200000106'));
    $this->getJson("/api/umkm/{$umkm->id}")->assertNotFound();

    Sanctum::actingAs($owner);
    $this->getJson("/api/umkm/{$umkm->id}")->assertOk();
    $this->getJson("/api/products/{$product->id}")->assertOk();

    Sanctum::actingAs(makeResident('081200000107', 'admin'));
    $this->getJson("/api/umkm/{$umkm->id}")->assertOk();
})->with(['pending', 'rejected']);

test('peserta acara yang belum disetujui tidak tampil ke publik', function () {
    $event = Event::create(['title' => 'Bazar', 'description' => 'Bazar warga', 'event_date' => now()->addWeek()->toDateString()]);
    $approved = makeShop(makeResident('081200000108', 'umkm_owner'));
    $rejected = makeShop(makeResident('081200000109', 'umkm_owner'), 'rejected');
    $event->umkmProfiles()->attach([$approved->id, $rejected->id]);

    $ids = collect($this->getJson("/api/events/{$event->id}")->assertOk()->json('umkm_profiles'))->pluck('id');

    expect($ids->all())->toBe([$approved->id]);
});

// ─── Ulasan ─────────────────────────────────────────────────────────────

test('pemilik tidak bisa mengulas produknya sendiri', function () {
    $owner = makeResident('081200000110', 'umkm_owner');
    $product = makeShopProduct(makeShop($owner));

    Sanctum::actingAs($owner);
    $this->getJson("/api/products/{$product->id}")->assertJsonPath('is_own_product', true);
    $this->postJson("/api/products/{$product->id}/reviews", ['rating' => 5])
        ->assertForbidden()
        ->assertJsonPath('message', 'Kamu tidak bisa memberi ulasan untuk produkmu sendiri.');

    Sanctum::actingAs(makeResident('081200000111'));
    $this->getJson("/api/products/{$product->id}")->assertJsonPath('is_own_product', false);
    $this->postJson("/api/products/{$product->id}/reviews", ['rating' => 5])->assertCreated();
});

// ─── Login & token ──────────────────────────────────────────────────────

test('login dibatasi setelah 5 percobaan per menit', function () {
    makeResident('081200000112');

    foreach (range(1, 5) as $attempt) {
        $this->postJson('/api/login', ['phone_whatsapp' => '081200000112', 'password' => 'salah-'.$attempt])->assertUnauthorized();
    }

    $this->postJson('/api/login', ['phone_whatsapp' => '081200000112', 'password' => 'password-uji'])
        ->assertStatus(429)
        ->assertJsonPath('message', 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.');

    $this->travel(61)->seconds();
    $this->postJson('/api/login', ['phone_whatsapp' => '081200000112', 'password' => 'password-uji'])->assertOk();
});

test('token login kedaluwarsa setelah 30 hari', function () {
    $token = makeResident('081200000113')->createToken('auth_token')->plainTextToken;

    $this->withToken($token)->getJson('/api/user')->assertOk();

    $this->travel(31)->days();
    $this->app['auth']->forgetGuards();
    $this->withToken($token)->getJson('/api/user')->assertUnauthorized();
});
