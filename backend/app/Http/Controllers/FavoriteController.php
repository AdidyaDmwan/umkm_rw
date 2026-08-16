<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    /**
     * Tandai produk sebagai favorit (FR-15).
     */
    public function store(Request $request, Product $product)
    {
        $user = $request->user();

        if ($user->favoriteProducts()->where('product_id', $product->id)->exists()) {
            return response()->json([
                'message' => 'Produk ini sudah ada di favorit kamu.',
            ], 409);
        }

        $user->favoriteProducts()->attach($product->id);

        return response()->json([
            'message' => 'Produk berhasil ditambahkan ke favorit.',
        ], 201);
    }

    /**
     * Batalkan status favorit pada produk (FR-15).
     */
    public function destroy(Request $request, Product $product)
    {
        $user = $request->user();

        $user->favoriteProducts()->detach($product->id);

        return response()->json([
            'message' => 'Produk berhasil dihapus dari favorit.',
        ]);
    }

    /**
     * Daftar produk favorit milik warga yang sedang login,
     * dipakai untuk toggle 'Favorit' di halaman Beranda.
     */
    public function myFavorites(Request $request)
    {
        $favorites = $request->user()
            ->favoriteProducts()
            ->with('umkmProfile')
            ->get();

        return response()->json($favorites);
    }
}