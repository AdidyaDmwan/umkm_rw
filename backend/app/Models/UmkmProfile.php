<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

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