<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class UmkmProfile extends Model
{
    /**
     * Kolom yang boleh diisi lewat mass assignment.
     *
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'category_id',
        'business_name',
        'photo_url',
        'description',
        'operating_hours',
        'location_detail',
        'show_contact',
        'is_featured',
        'featured_until',
        'status',
    ];

    /**
     * Konversi tipe data otomatis saat kolom diakses.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'show_contact' => 'boolean',
            'is_featured' => 'boolean',
            'featured_until' => 'date',
        ];
    }

    /**
     * Status promosi yang berlaku saat ini. Promosi otomatis berakhir
     * setelah tanggal featured_until lewat (tanggalnya sendiri masih
     * dihitung aktif); featured_until kosong berarti tanpa batas waktu.
     */
    protected function isFeatured(): Attribute
    {
        return Attribute::get(function (mixed $value): bool {
            if (! $value) {
                return false;
            }

            return $this->featured_until === null
                || $this->featured_until->greaterThanOrEqualTo(today());
        });
    }

    /**
     * Semua review dari semua produk milik UMKM ini, dipakai untuk
     * menghitung rating rata-rata (average_rating) di katalog Beranda.
     * Relasi 2 tingkat: UmkmProfile -> Product -> Review.
     */
    public function reviews(): HasManyThrough
    {
        return $this->hasManyThrough(
            Review::class,
            Product::class,
            'umkm_id',   // foreign key di tabel products
            'product_id', // foreign key di tabel reviews
            'id',         // local key di umkm_profiles
            'id'          // local key di products
        );
    }

    /**
     * UMKM ini dimiliki oleh satu user (pemiliknya).
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * UMKM ini masuk ke satu kategori.
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * Satu UMKM menjual banyak produk (FR-03).
     */
    public function products(): HasMany
    {
        return $this->hasMany(Product::class, 'umkm_id');
    }

    /**
     * Acara/bazar yang diikuti UMKM ini (FR-13).
     */
    public function events(): BelongsToMany
    {
        return $this->belongsToMany(Event::class, 'event_participants', 'umkm_id', 'event_id');
    }
}
