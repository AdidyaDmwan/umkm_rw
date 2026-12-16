<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Review extends Model
{
    /**
     * Kolom yang boleh diisi lewat mass assignment.
     *
     * @var list<string>
     */
    protected $fillable = [
        'product_id',
        'user_id',
        'rating',
        'comment',
    ];

    /**
     * Konversi tipe data otomatis saat kolom diakses.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'rating' => 'integer',
        ];
    }

    /**
     * Penulis ulasan boleh menghapus ulasannya; admin boleh menghapus ulasan siapa pun.
     */
    public function isDeletableBy(?User $viewer): bool
    {
        return $viewer !== null && ($viewer->id === $this->user_id || $viewer->role === 'admin');
    }

    /**
     * Review ini ditujukan untuk satu produk.
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * Review ini ditulis oleh satu warga.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
