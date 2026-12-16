<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory;

    /**
     * Kolom yang boleh diisi lewat mass assignment (create/update massal).
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'phone_whatsapp',
        'address',
        'role',
        'password_hash',
        'privacy_accepted_at',
    ];

    /**
     * Kolom yang disembunyikan saat model diubah jadi array/JSON.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password_hash',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'privacy_accepted_at' => 'datetime',
        ];
    }

    /**
     * Laravel secara default mencari kolom 'password' untuk autentikasi.
     * Karena kita pakai nama kolom 'password_hash', kita override di sini
     * supaya proses login nanti tetap berfungsi normal.
     */
    public function getAuthPassword(): string
    {
        return $this->password_hash;
    }

    /**
     * Satu user bisa memiliki banyak UMKM (relasi FR-01, FR-02).
     */
    public function umkmProfiles(): HasMany
    {
        return $this->hasMany(UmkmProfile::class);
    }

    /**
     * Satu user bisa menulis banyak review (FR-08).
     */
    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    /**
     * Produk-produk yang ditandai favorit oleh user ini (FR-15).
     */
    public function favoriteProducts(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'favorites');
    }
}
