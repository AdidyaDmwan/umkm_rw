<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ReviewController extends Controller
{
    /**
     * Kirim rating dan ulasan untuk sebuah produk (FR-08).
     * Satu warga hanya bisa review satu produk sekali (lihat constraint
     * uq_review_product_user di migration reviews).
     */
    public function store(Request $request, Product $product)
    {
        $validator = Validator::make($request->all(), [
            'rating' => 'required|integer|between:1,5',
            'comment' => 'nullable|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        if ($product->umkmProfile->user_id === $request->user()->id) {
            return response()->json([
                'message' => 'Kamu tidak bisa memberi ulasan untuk produkmu sendiri.',
            ], 403);
        }

        $alreadyReviewed = $product->reviews()
            ->where('user_id', $request->user()->id)
            ->exists();

        if ($alreadyReviewed) {
            return response()->json([
                'message' => 'Kamu sudah pernah memberi ulasan untuk produk ini.',
            ], 409);
        }

        $review = $product->reviews()->create([
            'user_id' => $request->user()->id,
            'rating' => $request->rating,
            'comment' => $request->comment,
        ]);

        return response()->json([
            'message' => 'Ulasan berhasil dikirim.',
            'review' => $review,
        ], 201);
    }

    /**
     * Hapus ulasan. Boleh oleh penulisnya sendiri, atau admin untuk
     * menghapus ulasan yang kasar, palsu, atau tidak pantas.
     */
    public function destroy(Request $request, Review $review)
    {
        if (! $review->isDeletableBy($request->user())) {
            return response()->json([
                'message' => 'Kamu tidak punya izin menghapus ulasan ini.',
            ], 403);
        }

        $review->delete();

        return response()->json([
            'message' => 'Ulasan berhasil dihapus.',
        ]);
    }
}
