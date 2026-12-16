<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

test('pesan validasi registrasi tampil dalam bahasa Indonesia', function () {
    User::create([
        'name' => 'Warga Lama',
        'phone_whatsapp' => '081211112222',
        'address' => 'RT 01',
        'role' => 'warga',
        'password_hash' => Hash::make('password-uji'),
    ]);

    $this->postJson('/api/register', [
        'name' => '',
        'phone_whatsapp' => '081211112222',
        'address' => 'RT 02',
        'password' => 'pendek',
    ])
        ->assertUnprocessable()
        ->assertJsonPath('errors.name.0', 'Nama wajib diisi.')
        ->assertJsonPath('errors.phone_whatsapp.0', 'Nomor WhatsApp sudah terdaftar.')
        ->assertJsonPath('errors.password.0', 'Password minimal 8 karakter.');
});
