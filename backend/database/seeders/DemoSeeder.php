<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Data contoh untuk demo ke pengurus RW. JANGAN dijalankan di server online.
 *
 *   php artisan db:seed --class=DemoSeeder
 *
 * - Aman dijalankan berulang: akun dikenali dari nomor WhatsApp-nya.
 * - Nomor memakai awalan 0800 (bebas pulsa, bukan WhatsApp), jadi tombol chat
 *   tidak akan pernah terkirim ke orang sungguhan.
 * - Password akun contoh acak dan tidak dicatat: akun ini tidak untuk login.
 * - Foto diambil dari folder demo-photos (Unsplash, lihat SUMBER.txt) dan disalin
 *   ke storage seperti foto yang diunggah pemilik usaha. File .jpg-nya sengaja
 *   tidak ikut di Git; tanpa file itu data tetap dibuat, hanya tanpa foto.
 * - Titik peta disebar di sekitar DEMO_MAP_CENTER="lat,lng" (bila diisi di .env).
 */
class DemoSeeder extends Seeder
{
    /**
     * Tiap produk: [nama, harga, stok, nama file foto tanpa .jpg].
     *
     * @var list<array<string, mixed>>
     */
    private const BUSINESSES = [
        [
            'owner' => 'Bu Sri Wahyuni', 'phone' => '080000000101', 'category' => 'Makanan',
            'name' => 'Dapur Bu Sri', 'featured' => true, 'photo' => 'dapur-bu-sri',
            'description' => 'Masakan rumahan untuk makan siang dan pesanan nasi kotak arisan. Pesan H-1 untuk lebih dari 20 kotak.',
            'hours' => '07:00 - 14:00', 'location' => 'Gang Mawar, RT 02', 'offset' => [0.0006, -0.0004],
            'products' => [
                ['Nasi uduk komplit', 15000, 'available', 'nasi-uduk'],
                ['Nasi kotak ayam bakar', 25000, 'available', 'ayam-bakar'],
                ['Gado-gado', 13000, 'out', 'gado-gado'],
            ],
        ],
        [
            'owner' => 'Pak Hendra Saputra', 'phone' => '080000000102', 'category' => 'Jasa',
            'name' => 'Hendra Teknik', 'featured' => true, 'photo' => 'hendra-teknik',
            'description' => 'Servis dan cuci AC, kulkas, serta mesin cuci. Bisa datang ke rumah di sekitar RW 09.',
            'hours' => '08:00 - 17:00', 'location' => 'Jl. Melati, RT 04', 'offset' => [-0.0005, 0.0007],
            'products' => [
                ['Cuci AC 1/2 - 1 PK', 75000, 'available', 'cuci-ac'],
                ['Isi freon AC', 150000, 'available', 'isi-freon'],
                ['Servis kulkas', 100000, 'available', 'servis-kulkas'],
            ],
        ],
        [
            'owner' => 'Mbak Rina Lestari', 'phone' => '080000000103', 'category' => 'Kerajinan',
            'name' => 'Rajut Rina', 'featured' => false, 'photo' => 'rajut-rina',
            'description' => 'Tas, topi, dan boneka rajut buatan tangan. Bisa pesan warna sesuai keinginan, jadi dalam 3-5 hari.',
            'hours' => '09:00 - 20:00', 'location' => 'Dekat pos ronda RT 01', 'offset' => [0.0011, 0.0003],
            'products' => [
                ['Tas jaring rajut', 85000, 'available', 'tas-rajut'],
                ['Boneka kelinci rajut', 45000, 'available', 'boneka-rajut'],
                ['Topi kupluk rajut', 60000, 'out', 'topi-rajut'],
            ],
        ],
        [
            'owner' => 'Pak Darto', 'phone' => '080000000104', 'category' => 'Sembako',
            'name' => 'Toko Sembako Makmur', 'featured' => false, 'photo' => 'toko-makmur',
            'description' => 'Beras, minyak, telur, gula, dan kebutuhan dapur lain. Bisa antar ke rumah untuk wilayah RW 09.',
            'hours' => '06:00 - 21:00', 'location' => 'Ujung Gang Kenanga, RT 03', 'offset' => [-0.0009, -0.0006],
            'products' => [
                ['Beras 5 kg', 72000, 'available', 'beras'],
                ['Telur 1 kg', 29000, 'available', 'telur'],
                ['Minyak goreng 1 L', 18000, 'available', 'minyak'],
                ['Gula pasir 1 kg', 17500, 'out', 'gula'],
            ],
        ],
        [
            'owner' => 'Ibu Yuli Hartati', 'phone' => '080000000105', 'category' => 'Makanan',
            'name' => 'Kue Basah Bu Yuli', 'featured' => false, 'photo' => 'kue-bu-yuli',
            'description' => 'Kue basah untuk sarapan dan acara: risoles, lemper, lapis legit. Pesanan acara minimal 50 biji.',
            'hours' => '05:30 - 10:00', 'location' => 'Samping masjid, RT 05', 'offset' => [0.0002, 0.0012],
            'products' => [
                ['Risoles mayo', 3000, 'available', 'risoles'],
                ['Lemper ayam', 3000, 'available', 'lemper'],
                ['Lapis legit potong', 6000, 'available', 'lapis-legit'],
            ],
        ],
        [
            'owner' => 'Bang Udin', 'phone' => '080000000106', 'category' => 'Makanan',
            'name' => 'Martabak Bang Udin', 'featured' => true, 'photo' => 'martabak-bang-udin',
            'description' => 'Martabak manis dan martabak telur, buka sore sampai malam. Bisa pesan dulu lewat WhatsApp, tinggal ambil.',
            'hours' => '16:00 - 23:00', 'location' => 'Depan lapangan voli, RT 06', 'offset' => [-0.0002, -0.0013],
            'products' => [
                ['Martabak telur spesial', 30000, 'available', 'martabak-telur'],
                ['Martabak manis keju', 35000, 'available', 'martabak-keju'],
                ['Martabak mini aneka rasa', 5000, 'available', 'martabak-mini'],
            ],
        ],
        [
            'owner' => 'Mbak Wulan', 'phone' => '080000000107', 'category' => 'Jasa',
            'name' => 'Laundry Wangi', 'featured' => false, 'photo' => 'laundry-wangi',
            'description' => 'Cuci kiloan, setrika, dan bed cover. Selesai dalam 2 hari, bisa antar jemput di dalam RW 09.',
            'hours' => '07:00 - 19:00', 'location' => 'Jl. Kenanga No. 12, RT 03', 'offset' => [-0.0013, 0.0002],
            'products' => [
                ['Cuci setrika per kg', 8000, 'available', 'cuci-setrika'],
                ['Cuci bed cover', 35000, 'available', 'bed-cover'],
                ['Setrika saja per kg', 5000, 'available', 'setrika'],
            ],
        ],
    ];

    /** @var list<array{0: string, 1: string}> */
    private const NEIGHBOURS = [
        ['Rudi Hartono', '080000000201'],
        ['Siti Aminah', '080000000202'],
        ['Agus Setiawan', '080000000203'],
    ];

    /**
     * [nama produk, urutan tetangga di NEIGHBOURS, rating, komentar].
     *
     * @var list<array{0: string, 1: int, 2: int, 3: string}>
     */
    private const REVIEWS = [
        ['Nasi uduk komplit', 0, 5, 'Porsinya pas, sambalnya enak. Langganan tiap pagi.'],
        ['Nasi uduk komplit', 1, 4, 'Enak dan dekat rumah.'],
        ['Nasi kotak ayam bakar', 2, 5, 'Pesan 30 kotak buat arisan, datang tepat waktu dan rapi.'],
        ['Cuci AC 1/2 - 1 PK', 1, 5, 'Datang tepat waktu, AC jadi dingin lagi.'],
        ['Servis kulkas', 0, 4, 'Kulkas yang tidak dingin langsung beres hari itu juga.'],
        ['Tas jaring rajut', 1, 5, 'Rapi, warnanya bisa pilih sendiri.'],
        ['Boneka kelinci rajut', 2, 5, 'Anak saya suka sekali. Jahitannya halus.'],
        ['Beras 5 kg', 2, 4, 'Bisa diantar ke rumah, harganya wajar.'],
        ['Risoles mayo', 0, 5, 'Isinya banyak, cocok buat arisan.'],
        ['Lemper ayam', 2, 4, 'Ayamnya banyak, pulen.'],
        ['Martabak manis keju', 0, 5, 'Kejunya melimpah, tebal. Paling enak di sekitar sini.'],
        ['Martabak telur spesial', 1, 5, 'Telurnya banyak, acarnya segar.'],
        ['Cuci setrika per kg', 1, 4, 'Wangi dan rapi, selesai sesuai janji.'],
    ];

    public function run(): void
    {
        [$centerLat, $centerLng] = $this->mapCenter();
        $categories = DB::table('categories')->pluck('id', 'name');

        DB::transaction(function () use ($centerLat, $centerLng, $categories) {
            $productIds = [];

            foreach (self::BUSINESSES as $data) {
                $owner = $this->demoUser($data['owner'], $data['phone'], 'umkm_owner');

                $umkm = UmkmProfile::updateOrCreate(
                    ['user_id' => $owner->id],
                    [
                        'category_id' => $categories[$data['category']],
                        'business_name' => $data['name'],
                        'description' => $data['description'],
                        'photo_url' => $this->demoPhoto($data['photo']),
                        'operating_hours' => $data['hours'],
                        'location_detail' => $data['location'],
                        'latitude' => round($centerLat + $data['offset'][0], 7),
                        'longitude' => round($centerLng + $data['offset'][1], 7),
                        'show_contact' => true,
                        'is_featured' => $data['featured'],
                        'featured_until' => $data['featured'] ? now()->addMonth() : null,
                        'status' => 'approved',
                    ]
                );

                foreach ($data['products'] as [$name, $price, $stock, $photo]) {
                    $product = Product::updateOrCreate(
                        ['umkm_id' => $umkm->id, 'name' => $name],
                        ['price' => $price, 'stock_status' => $stock, 'photo_url' => $this->demoPhoto($photo)]
                    );
                    $productIds[$name] = $product->id;
                }

                // Produk contoh dari versi data demo sebelumnya dibuang
                $umkm->products()->whereNotIn('name', array_column($data['products'], 0))->delete();
            }

            $neighbours = array_map(fn ($n) => $this->demoUser($n[0], $n[1], 'warga'), self::NEIGHBOURS);

            foreach (self::REVIEWS as [$productName, $who, $rating, $comment]) {
                Review::updateOrCreate(
                    ['product_id' => $productIds[$productName], 'user_id' => $neighbours[$who]->id],
                    ['rating' => $rating, 'comment' => $comment]
                );
            }

            // Bazar yang akan datang (Minggu, dua minggu lagi) supaya hitung mundur di beranda tampil
            $event = Event::updateOrCreate(
                ['title' => 'Bazar UMKM RW 09 Awal Tahun'],
                [
                    'description' => "Bazar warga di halaman balai RW.\nPukul 07.00 - 12.00. Gratis untuk UMKM warga RW 09.",
                    'event_date' => Carbon::today()->next(Carbon::SUNDAY)->addWeek(),
                ]
            );
            $event->umkmProfiles()->syncWithoutDetaching(
                UmkmProfile::whereIn('business_name', ['Dapur Bu Sri', 'Rajut Rina', 'Kue Basah Bu Yuli', 'Martabak Bang Udin'])->pluck('id')
            );
        });

        $this->command?->info('Data contoh demo siap: '.count(self::BUSINESSES).' usaha.');
    }

    private function demoUser(string $name, string $phone, string $role): User
    {
        $user = User::firstOrNew(['phone_whatsapp' => $phone]);
        if (! $user->exists) {
            $user->fill([
                'name' => $name,
                'address' => 'RW 09',
                'role' => $role,
                'password_hash' => Hash::make(Str::random(40)),
                'privacy_accepted_at' => now(),
            ])->save();
        }

        return $user;
    }

    /**
     * Salin foto contoh ke storage publik (sekali saja) dan kembalikan URL-nya.
     * Foto tidak ikut di Git; bila filenya tidak ada, usaha/produk tampil tanpa foto.
     */
    private function demoPhoto(string $name): ?string
    {
        $source = $this->photoFolder()."/{$name}.jpg";
        $path = "uploads/demo/{$name}.jpg";

        if (! Storage::disk('public')->exists($path)) {
            if (! is_file($source)) {
                return null;
            }
            Storage::disk('public')->put($path, file_get_contents($source));
        }

        return Storage::url($path);
    }

    /** Folder foto contoh; bisa diganti di tes. */
    protected function photoFolder(): string
    {
        return __DIR__.'/demo-photos';
    }

    /** @return array{0: float, 1: float} */
    private function mapCenter(): array
    {
        [$lat, $lng] = array_map('floatval', explode(',', (string) env('DEMO_MAP_CENTER', '-6.215038,106.727016')) + [1 => 0]);

        return [$lat, $lng];
    }
}
