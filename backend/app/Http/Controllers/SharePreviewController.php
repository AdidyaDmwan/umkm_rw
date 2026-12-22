<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\Product;
use App\Models\UmkmProfile;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Halaman kecil untuk tautan yang dibagikan ke WhatsApp (dan aplikasi chat lain).
 *
 * Frontend berupa file statis, jadi WhatsApp tidak bisa membaca nama dan foto
 * usaha dari sana. Tautan /bagikan/... menyajikan tag Open Graph (judul,
 * keterangan, foto) untuk pratinjau, lalu langsung mengarahkan warga ke
 * halaman yang sama di aplikasi.
 *
 * Hanya data yang memang sudah publik di aplikasi yang dipakai. Usaha yang
 * belum disetujui mendapat pratinjau umum tanpa detail.
 */
class SharePreviewController extends Controller
{
    /** Lebar foto pratinjau; WhatsApp menolak gambar yang terlalu besar. */
    private const PREVIEW_IMAGE_WIDTH = 600;

    private const SITE_NAME = 'UMKM RW 09';

    public function umkm(UmkmProfile $umkm): Response
    {
        $path = "/umkm/{$umkm->id}";

        if ($umkm->status !== 'approved') {
            return $this->genericPreview($path);
        }

        $umkm->load('category');

        return $this->preview(
            path: $path,
            title: $umkm->business_name,
            description: $this->joinParts([
                $umkm->category?->name,
                $umkm->location_detail,
                $umkm->description,
            ]),
            photoUrl: $umkm->photo_url,
        );
    }

    public function product(Product $product): Response
    {
        $path = "/produk/{$product->id}";
        $umkm = $product->umkmProfile;

        if ($umkm === null || $umkm->status !== 'approved') {
            return $this->genericPreview($path);
        }

        return $this->preview(
            path: $path,
            title: $product->name,
            description: $this->joinParts([
                'Rp '.number_format((float) $product->price, 0, ',', '.'),
                $umkm->business_name,
                $product->stock_status === 'available' ? null : 'Stok sedang habis',
            ]),
            photoUrl: $product->photo_url ?: $umkm->photo_url,
        );
    }

    public function event(Event $event): Response
    {
        return $this->preview(
            path: "/acara/{$event->id}",
            title: $event->title,
            description: $this->joinParts([
                $event->event_date?->locale('id')->translatedFormat('l, j F Y'),
                $event->description,
            ]),
            photoUrl: null,
        );
    }

    private function genericPreview(string $path): Response
    {
        return $this->preview(
            path: $path,
            title: self::SITE_NAME,
            description: 'Katalog usaha warga RW 09: makanan, jasa, kerajinan, dan sembako dari tetangga sendiri.',
            photoUrl: null,
        );
    }

    private function preview(string $path, string $title, string $description, ?string $photoUrl): Response
    {
        $imageUrl = $this->previewImageUrl($photoUrl);

        return response()
            ->view('share-preview', [
                'title' => $title,
                'description' => $description,
                'siteName' => self::SITE_NAME,
                'shareUrl' => url()->current(),
                'targetUrl' => config('app.frontend_url').$path,
                'imageUrl' => $imageUrl ?? asset('images/bagikan-logo.jpg'),
                'hasPhoto' => $imageUrl !== null,
            ])
            ->header('Cache-Control', 'public, max-age=300');
    }

    /**
     * @param  array<int, string|null>  $parts
     */
    private function joinParts(array $parts): string
    {
        $text = collect($parts)
            ->map(fn (?string $part) => trim(preg_replace('/\s+/', ' ', (string) $part)))
            ->filter()
            ->implode(' · ');

        return Str::limit($text, 160);
    }

    /**
     * Foto usaha disimpan di disk public (/storage/uploads/...). Foto tersebut
     * dibuat ulang menjadi JPEG kecil sekali saja, karena WhatsApp tidak selalu
     * menampilkan WebP atau foto besar. Foto dari luar server dipakai apa adanya.
     */
    private function previewImageUrl(?string $photoUrl): ?string
    {
        if (blank($photoUrl)) {
            return null;
        }

        $storagePath = $this->publicDiskPath($photoUrl);

        if ($storagePath === null) {
            return Str::startsWith($photoUrl, 'https://') ? $photoUrl : null;
        }

        $disk = Storage::disk('public');

        if (! $disk->exists($storagePath)) {
            return null;
        }

        $previewPath = 'pratinjau/'.sha1($storagePath.'|'.$disk->lastModified($storagePath)).'.jpg';

        if (! $disk->exists($previewPath)) {
            $jpeg = $this->resizedJpeg($disk->get($storagePath));

            if ($jpeg === null) {
                return url('storage/'.$storagePath);
            }

            $disk->put($previewPath, $jpeg);
        }

        return url('storage/'.$previewPath);
    }

    /**
     * Ubah "/storage/uploads/a.jpg" atau "https://api.../storage/uploads/a.jpg"
     * menjadi "uploads/a.jpg". Selain itu (atau berisi "..") dianggap bukan file lokal.
     */
    private function publicDiskPath(string $photoUrl): ?string
    {
        $path = (string) parse_url($photoUrl, PHP_URL_PATH);

        if (! Str::startsWith($path, '/storage/') || Str::contains($path, '..')) {
            return null;
        }

        $isLocal = Str::startsWith($photoUrl, '/')
            || parse_url($photoUrl, PHP_URL_HOST) === parse_url(config('app.url'), PHP_URL_HOST)
            || parse_url($photoUrl, PHP_URL_HOST) === request()->getHost();

        return $isLocal ? Str::after($path, '/storage/') : null;
    }

    private function resizedJpeg(string $contents): ?string
    {
        if (! function_exists('imagecreatefromstring')) {
            return null;
        }

        $image = @imagecreatefromstring($contents);

        if ($image === false) {
            return null;
        }

        $width = imagesx($image);
        $height = imagesy($image);
        $targetWidth = min(self::PREVIEW_IMAGE_WIDTH, $width);
        $targetHeight = (int) round($height * $targetWidth / $width);

        $canvas = imagecreatetruecolor($targetWidth, $targetHeight);
        imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
        imagecopyresampled($canvas, $image, 0, 0, 0, 0, $targetWidth, $targetHeight, $width, $height);

        ob_start();
        imagejpeg($canvas, null, 80);

        return (string) ob_get_clean();
    }
}
