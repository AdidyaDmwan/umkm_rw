<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

function makeAccount(string $phone, string $role = 'warga', string $password = 'password-lama'): User
{
    return User::create([
        'name' => 'Akun '.$phone,
        'phone_whatsapp' => $phone,
        'address' => 'Blok E No. 1',
        'role' => $role,
        'password_hash' => Hash::make($password),
    ]);
}

test('admin bisa mencari warga dan mengatur ulang passwordnya', function () {
    $warga = makeAccount('081255550001');
    $warga->createToken('hp-lama');
    Sanctum::actingAs(makeAccount('081255550002', 'admin'));

    $found = $this->getJson('/api/admin/users?search=550001')->assertOk()->json();
    expect($found)->toHaveCount(1)
        ->and($found[0])->not->toHaveKeys(['address', 'password_hash']);

    $temporaryPassword = $this->postJson("/api/admin/users/{$warga->id}/reset-password")
        ->assertOk()
        ->json('temporary_password');

    expect($temporaryPassword)->toHaveLength(8)
        ->and(Hash::check($temporaryPassword, $warga->fresh()->password_hash))->toBeTrue()
        ->and($warga->tokens()->count())->toBe(0);

    $this->postJson('/api/login', ['phone_whatsapp' => '081255550001', 'password' => $temporaryPassword])->assertOk();
});

test('non-admin tidak bisa mencari warga atau mengatur ulang password', function () {
    $warga = makeAccount('081255550003');
    Sanctum::actingAs(makeAccount('081255550004', 'umkm_owner'));

    $this->getJson('/api/admin/users')->assertForbidden();
    $this->postJson("/api/admin/users/{$warga->id}/reset-password")->assertForbidden();
    expect(Hash::check('password-lama', $warga->fresh()->password_hash))->toBeTrue();
});

test('password admin tidak bisa diatur ulang lewat panel', function () {
    $otherAdmin = makeAccount('081255550005', 'admin');
    Sanctum::actingAs(makeAccount('081255550006', 'admin'));

    $this->postJson("/api/admin/users/{$otherAdmin->id}/reset-password")->assertForbidden();
});

test('warga bisa mengganti passwordnya sendiri', function () {
    $warga = makeAccount('081255550007');
    $token = $warga->createToken('hp-ini')->plainTextToken;
    $warga->createToken('hp-lain');

    $this->withToken($token)->putJson('/api/user/password', [
        'current_password' => 'salah',
        'password' => 'password-baru',
        'password_confirmation' => 'password-baru',
    ])->assertUnprocessable()->assertJsonPath('errors.current_password.0', 'Password lama salah.');

    $this->withToken($token)->putJson('/api/user/password', [
        'current_password' => 'password-lama',
        'password' => 'password-baru',
        'password_confirmation' => 'beda',
    ])->assertUnprocessable()->assertJsonValidationErrors('password');

    $this->withToken($token)->putJson('/api/user/password', [
        'current_password' => 'password-lama',
        'password' => 'password-baru',
        'password_confirmation' => 'password-baru',
    ])->assertOk();

    expect(Hash::check('password-baru', $warga->fresh()->password_hash))->toBeTrue()
        ->and($warga->tokens()->pluck('name')->all())->toBe(['hp-ini']);
});
