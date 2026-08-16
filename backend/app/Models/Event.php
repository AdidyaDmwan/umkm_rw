<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Event extends Model
{
    /**
     * Kolom yang boleh diisi lewat mass assignment.
     *
     * @var list<string>
     */
    protected $fillable = [
        'title',
        'description',
        'event_date',
    ];

    /**
     * Konversi tipe data otomatis saat kolom diakses.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'event_date' => 'date',
        ];
    }

    /**
     * UMKM-UMKM yang ikut serta di acara ini (FR-13).
     */
    public function umkmProfiles(): BelongsToMany
    {
        return $this->belongsToMany(UmkmProfile::class, 'event_participants', 'event_id', 'umkm_id');
    }
}