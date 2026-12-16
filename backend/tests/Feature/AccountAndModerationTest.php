<?php

use App\Models\Category;
use App\Models\Event;
use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

function makeMember(string $phone, string $role = 'warga'): User
{
    return User::create([
        'name' => 'Anggota '.$phone,
        'phone_whatsapp' => $phone,
        'address' => 'Gang Mawar '.substr($phone, -2),
        'role' => $role,
        'password_hash' => Hash::make('password-uji'),
    ]);
}

function makeListing(User $owner, string $status = 'approved'): Product
{
    $umkm = UmkmProfile::create([
        'user_id' => $owner->id,
        'category_id' => Category::firstOrCreate(['name' => 'Makanan'])->id,
        'business_name' => 'Warung '.$owner->name,
        'status' => $status,
    ]);

    return Product::create(['umkm_id' => $umkm->id, 'name' => 'Nasi uduk', 'price' => '8000', 'stock_status' => 'available']);
}

// ─── Daftar dengan persetujuan privasi ──────────────────────────────────

test('daftar wajib menyetujui kebijakan privasi dan waktunya dicatat', function () {
    $payload = ['name' => 'Bu Sri', 'phone_whatsapp' => '081277770001', 'address' => 'RT 03', 'password' => 'password-uji'];

    $this->postJson('/api/register', $payload)
        ->assertUnprocessable()
        ->assertJsonPath('errors.accept_privacy.0', 'Kebijakan privasi harus disetujui.');

    $this->postJson('/api/register', $payload + ['accept_privacy' => true])->assertCreated();

    expect(User::where('phone_whatsapp', '081277770001')->first()->privacy_accepted_at)->not->toBeNull();
});

// ─── Ubah profil ────────────────────────────────────────────────────────

test('warga bisa mengubah nama, alamat, dan nomor WhatsApp sendiri', function () {
    $warga = makeMember('081277770002');
    makeMember('081277770003');
    Sanctum::actingAs($warga);

    $this->putJson('/api/user', ['name' => 'Nama Baru', 'phone_whatsapp' => '081277770003', 'address' => 'RT 05'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.phone_whatsapp.0', 'Nomor WhatsApp sudah terdaftar.');

    $this->putJson('/api/user', ['name' => 'Nama Baru', 'phone_whatsapp' => '081277770002', 'address' => 'RT 05'])
        ->assertOk()
        ->assertJsonPath('user.name', 'Nama Baru');

    expect($warga->fresh()->only(['name', 'address', 'role']))->toBe(['name' => 'Nama Baru', 'address' => 'RT 05', 'role' => 'warga']);
});

test('ubah profil tidak bisa dipakai untuk menaikkan peran', function () {
    $warga = makeMember('081277770004');
    Sanctum::actingAs($warga);

    $this->putJson('/api/user', ['name' => 'X', 'phone_whatsapp' => '081277770004', 'address' => 'RT 1', 'role' => 'admin'])->assertOk();

    expect($warga->fresh()->role)->toBe('warga');
});

// ─── Hapus akun ─────────────────────────────────────────────────────────

test('hapus akun menghapus usaha, produk, ulasan, favorit, foto, dan sesi', function () {
    Storage::fake('public');
    $owner = makeMember('081277770005', 'umkm_owner');
    $product = makeListing($owner);
    $photoPath = UploadedFile::fake()->image('nasi.jpg')->store('uploads', 'public');
    $product->update(['photo_url' => Storage::url($photoPath)]);
    $token = $owner->createToken('hp')->plainTextToken;

    $otherProduct = makeListing(makeMember('081277770006', 'umkm_owner'));
    Review::create(['product_id' => $otherProduct->id, 'user_id' => $owner->id, 'rating' => 5]);
    $owner->favoriteProducts()->attach($otherProduct->id);

    $this->withToken($token)->deleteJson('/api/user', ['password' => 'salah'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.password.0', 'Password salah.');

    $this->withToken($token)->deleteJson('/api/user', ['password' => 'password-uji'])->assertOk();

    expect(User::find($owner->id))->toBeNull()
        ->and(Product::find($product->id))->toBeNull()
        ->and(Review::where('user_id', $owner->id)->exists())->toBeFalse()
        ->and(Product::find($otherProduct->id))->not->toBeNull();
    $this->assertDatabaseMissing('favorites', ['user_id' => $owner->id]);
    $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $owner->id]);
    Storage::disk('public')->assertMissing($photoPath);
});

test('akun admin tidak bisa dihapus dari aplikasi', function () {
    Sanctum::actingAs(makeMember('081277770007', 'admin'));

    $this->deleteJson('/api/user', ['password' => 'password-uji'])->assertForbidden();
});

// ─── Moderasi ulasan ────────────────────────────────────────────────────

test('ulasan bisa dihapus penulisnya atau admin, tidak oleh orang lain', function () {
    $product = makeListing(makeMember('081277770008', 'umkm_owner'));
    $author = makeMember('081277770009');
    $stranger = makeMember('081277770010');
    $first = Review::create(['product_id' => $product->id, 'user_id' => $author->id, 'rating' => 1, 'comment' => 'Kasar']);

    Sanctum::actingAs($stranger);
    $this->getJson("/api/products/{$product->id}")->assertJsonPath('reviews.0.can_delete', false);
    $this->deleteJson("/api/reviews/{$first->id}")->assertForbidden();

    Sanctum::actingAs(makeMember('081277770011', 'admin'));
    $this->getJson("/api/products/{$product->id}")->assertJsonPath('reviews.0.can_delete', true);
    $this->deleteJson("/api/reviews/{$first->id}")->assertOk();

    $second = Review::create(['product_id' => $product->id, 'user_id' => $author->id, 'rating' => 4]);
    Sanctum::actingAs($author);
    $this->getJson("/api/products/{$product->id}")->assertJsonPath('reviews.0.is_mine', true);
    $this->deleteJson("/api/reviews/{$second->id}")->assertOk();

    expect(Review::count())->toBe(0);
});

// ─── Acara ──────────────────────────────────────────────────────────────

test('admin bisa mengubah dan menghapus acara, warga tidak', function () {
    $event = Event::create(['title' => 'Bazar', 'event_date' => now()->addWeek()->toDateString()]);

    Sanctum::actingAs(makeMember('081277770012'));
    $this->putJson("/api/events/{$event->id}", ['title' => 'Diubah'])->assertForbidden();
    $this->deleteJson("/api/events/{$event->id}")->assertForbidden();

    Sanctum::actingAs(makeMember('081277770013', 'admin'));
    $this->putJson("/api/events/{$event->id}", ['title' => 'Bazar Ramadan', 'event_date' => now()->addWeeks(2)->toDateString()])
        ->assertOk()
        ->assertJsonPath('event.title', 'Bazar Ramadan');
    $this->deleteJson("/api/events/{$event->id}")->assertOk();

    expect(Event::find($event->id))->toBeNull();
});

// ─── Menurunkan usaha ───────────────────────────────────────────────────

test('admin bisa menurunkan usaha yang sudah tampil dengan alasan', function () {
    $owner = makeMember('081277770014', 'umkm_owner');
    $umkm = makeListing($owner)->umkmProfile;
    Sanctum::actingAs(makeMember('081277770015', 'admin'));

    $this->patchJson("/api/umkm/{$umkm->id}/reject", ['reason' => 'Usaha sudah tutup.'])->assertOk();

    $this->app['auth']->forgetGuards();
    $this->getJson("/api/umkm/{$umkm->id}")->assertNotFound();
    expect(collect($this->getJson('/api/umkm')->json())->pluck('id'))->not->toContain($umkm->id);

    Sanctum::actingAs($owner);
    $this->getJson('/api/my-umkm')
        ->assertJsonPath('0.status', 'rejected')
        ->assertJsonPath('0.status_note', 'Usaha sudah tutup.');

    Sanctum::actingAs(makeMember('081277770016'));
    $this->patchJson("/api/umkm/{$umkm->id}/resubmit")->assertForbidden();

    Sanctum::actingAs($owner);
    $this->patchJson("/api/umkm/{$umkm->id}/resubmit")->assertOk();
    $this->patchJson("/api/umkm/{$umkm->id}/resubmit")->assertConflict();

    Sanctum::actingAs(User::where('role', 'admin')->first());
    expect(collect($this->getJson('/api/umkm/pending')->json())->pluck('id'))->toContain($umkm->id);
    $this->patchJson("/api/umkm/{$umkm->id}/approve")->assertOk();
    expect($umkm->fresh()->status_note)->toBeNull();
});
