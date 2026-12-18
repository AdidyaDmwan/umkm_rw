<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\UmkmProfile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ProductController extends Controller
{
    /**
     * Daftar produk untuk katalog (FR-04, FR-05). Publik.
     * Hanya menampilkan produk milik UMKM yang sudah disetujui admin.
     */
    public function index(Request $request)
    {
        $query = Product::with(['umkmProfile.category', 'umkmProfile.user:'.UmkmProfile::PUBLIC_OWNER_COLUMNS])
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->whereHas('umkmProfile', function ($q) {
                $q->where('status', 'approved');
            });

        // Token bersifat opsional di rute publik ini: bila ada, tandai produk favorit milik pengguna.
        $viewer = $request->user('sanctum');

        if ($viewer) {
            $query->withExists([
                'favoritedBy as is_favorited' => fn ($favoritedBy) => $favoritedBy->where('users.id', $viewer->id),
            ]);
        }

        if ($request->has('umkm_id')) {
            $query->where('umkm_id', $request->umkm_id);
        }

        if ($request->has('stock_status')) {
            $query->where('stock_status', $request->stock_status);
        }

        if ($request->has('search')) {
            $query->where('name', 'like', '%'.$request->search.'%');
        }

        $products = $query->get();
        $products->each(fn (Product $product) => $product->umkmProfile->hidePrivateContact());

        if (! $viewer) {
            $products->each->setAttribute('is_favorited', false);
        }

        return response()->json($products);
    }

    /**
     * Detail satu produk beserta review-nya (untuk halaman Detail Produk).
     */
    public function show(Request $request, Product $product)
    {
        $viewer = $request->user('sanctum');

        if (! $product->umkmProfile->isVisibleTo($viewer)) {
            return response()->json(['message' => 'Produk tidak ditemukan.'], 404);
        }

        // Dari penulis ulasan hanya namanya yang dikirim
        $product->load(['umkmProfile.category', 'umkmProfile.user:'.UmkmProfile::PUBLIC_OWNER_COLUMNS, 'reviews.user:id,name']);
        $product->umkmProfile->hidePrivateContact();
        $product->reviews->each(fn ($review) => $review->setAttribute('can_delete', $review->isDeletableBy($viewer))
            ->setAttribute('is_mine', $viewer !== null && $viewer->id === $review->user_id));
        $product->setAttribute('is_own_product', $viewer !== null && $viewer->id === $product->umkmProfile->user_id);

        return response()->json($product);
    }

    /**
     * Tambah produk baru (FR-03). Hanya pemilik UMKM terkait.
     */
    public function store(Request $request, UmkmProfile $umkm)
    {
        if ($umkm->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Kamu tidak punya izin menambah produk ke UMKM ini.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:150',
            'photo_url' => 'nullable|string|max:255',
            'price' => 'required|numeric|min:0',
            'stock_status' => 'in:available,out',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $product = Product::create([
            'umkm_id' => $umkm->id,
            'name' => $request->name,
            'photo_url' => $request->photo_url,
            'price' => $request->price,
            'stock_status' => $request->stock_status ?? 'available',
        ]);

        return response()->json([
            'message' => 'Produk berhasil ditambahkan.',
            'product' => $product,
        ], 201);
    }

    /**
     * Edit produk (FR-03). Hanya pemilik UMKM terkait.
     */
    public function update(Request $request, Product $product)
    {
        if ($product->umkmProfile->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Kamu tidak punya izin mengubah produk ini.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:150',
            'photo_url' => 'nullable|string|max:255',
            'price' => 'sometimes|numeric|min:0',
            'stock_status' => 'in:available,out',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $product->update($validator->validated());

        return response()->json([
            'message' => 'Produk berhasil diperbarui.',
            'product' => $product,
        ]);
    }

    /**
     * Toggle status stok dengan satu aksi cepat (FR-14).
     * Tidak perlu Body sama sekali, cukup panggil endpoint ini.
     */
    public function toggleStock(Request $request, Product $product)
    {
        if ($product->umkmProfile->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Kamu tidak punya izin mengubah produk ini.',
            ], 403);
        }

        $product->update([
            'stock_status' => $product->stock_status === 'available' ? 'out' : 'available',
        ]);

        return response()->json([
            'message' => 'Status stok berhasil diubah.',
            'product' => $product,
        ]);
    }

    /**
     * Hapus produk (FR-03). Hanya pemilik UMKM terkait.
     */
    public function destroy(Request $request, Product $product)
    {
        if ($product->umkmProfile->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Kamu tidak punya izin menghapus produk ini.',
            ], 403);
        }

        $product->delete();

        return response()->json([
            'message' => 'Produk berhasil dihapus.',
        ]);
    }
}
