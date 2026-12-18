<?php

namespace App\Http\Controllers;

use App\Models\UmkmProfile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class UmkmProfileController extends Controller
{
    /**
     * Katalog UMKM untuk warga (FR-04). Publik, tidak perlu login.
     * Hanya menampilkan UMKM yang sudah disetujui admin.
     */
    public function index(Request $request)
    {
        $query = UmkmProfile::with(['category', 'user:'.UmkmProfile::PUBLIC_OWNER_COLUMNS])
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->where('status', 'approved');

        if ($request->has('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        if ($request->filled('search')) {
            $search = '%'.$request->string('search')->trim().'%';

            // Cocokkan nama usaha ATAU nama salah satu produknya
            $query->where(function ($query) use ($search) {
                $query->where('business_name', 'like', $search)
                    ->orWhereHas('products', fn ($products) => $products->where('name', 'like', $search));
            });
        }

        return response()->json($query->get()->each->hidePrivateContact());
    }

    /**
     * UMKM milik warga yang sedang login, apapun statusnya (pending/approved/rejected).
     * Dipakai untuk Dashboard Pemilik UMKM.
     */
    public function myUmkm(Request $request)
    {
        $umkm = UmkmProfile::with('category')
            ->where('user_id', $request->user()->id)
            ->get();

        return response()->json($umkm);
    }

    /**
     * Daftar UMKM berstatus pending, untuk halaman "Persetujuan UMKM" admin.
     */
    public function pending(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Hanya admin yang boleh melihat daftar ini.',
            ], 403);
        }

        $umkm = UmkmProfile::with(['category', 'user'])
            ->where('status', 'pending')
            ->get();

        return response()->json($umkm);
    }

    /**
     * Detail satu UMKM beserta produk-produknya.
     */
    public function show(Request $request, UmkmProfile $umkm)
    {
        if (! $umkm->isVisibleTo($request->user('sanctum'))) {
            return response()->json(['message' => 'UMKM tidak ditemukan.'], 404);
        }

        $umkm->load(['category', 'user:'.UmkmProfile::PUBLIC_OWNER_COLUMNS, 'products']);
        $umkm->loadAvg('reviews', 'rating');
        $umkm->loadCount('reviews');

        return response()->json($umkm->hidePrivateContact());
    }

    /**
     * Pendaftaran UMKM baru (FR-01). Wajib login.
     * Role user otomatis naik jadi 'umkm_owner' kalau sebelumnya 'warga'.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'category_id' => 'required|exists:categories,id',
            'business_name' => 'required|string|max:150',
            'photo_url' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'operating_hours' => 'nullable|string|max:100',
            'location_detail' => 'nullable|string|max:255',
            'latitude' => 'nullable|required_with:longitude|numeric|between:-90,90',
            'longitude' => 'nullable|required_with:latitude|numeric|between:-180,180',
            'show_contact' => 'boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->user();

        $umkm = UmkmProfile::create([
            'user_id' => $user->id,
            'category_id' => $request->category_id,
            'business_name' => $request->business_name,
            'photo_url' => $request->photo_url,
            'description' => $request->description,
            'operating_hours' => $request->operating_hours,
            'location_detail' => $request->location_detail,
            'latitude' => $request->latitude,
            'longitude' => $request->longitude,
            'show_contact' => $request->show_contact ?? true,
            'status' => 'pending',
        ]);

        if ($user->role === 'warga') {
            $user->update(['role' => 'umkm_owner']);
        }

        return response()->json([
            'message' => 'Pendaftaran UMKM berhasil, menunggu persetujuan admin.',
            'umkm' => $umkm,
        ], 201);
    }

    /**
     * Edit profil UMKM (FR-03). Hanya pemilik UMKM itu sendiri yang boleh.
     */
    public function update(Request $request, UmkmProfile $umkm)
    {
        if ($umkm->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Kamu tidak punya izin mengubah UMKM ini.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'category_id' => 'sometimes|exists:categories,id',
            'business_name' => 'sometimes|string|max:150',
            'photo_url' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'operating_hours' => 'nullable|string|max:100',
            'location_detail' => 'nullable|string|max:255',
            'latitude' => 'nullable|required_with:longitude|numeric|between:-90,90',
            'longitude' => 'nullable|required_with:latitude|numeric|between:-180,180',
            'show_contact' => 'boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $umkm->update($validator->validated());

        return response()->json([
            'message' => 'Profil UMKM berhasil diperbarui.',
            'umkm' => $umkm,
        ]);
    }

    /**
     * Setujui pendaftaran UMKM (FR-02). Hanya admin.
     */
    public function approve(Request $request, UmkmProfile $umkm)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Hanya admin yang boleh menyetujui UMKM.',
            ], 403);
        }

        $umkm->update(['status' => 'approved', 'status_note' => null]);

        return response()->json([
            'message' => 'UMKM berhasil disetujui.',
            'umkm' => $umkm,
        ]);
    }

    /**
     * Tolak pendaftaran UMKM (FR-02), atau turunkan usaha yang sudah tampil
     * (misalnya sudah tutup atau melanggar aturan). Hanya admin.
     * Alasan opsional disimpan di status_note dan ditampilkan ke pemiliknya.
     */
    public function reject(Request $request, UmkmProfile $umkm)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Hanya admin yang boleh menolak UMKM.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'reason' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $umkm->update(['status' => 'rejected', 'status_note' => $request->input('reason')]);

        return response()->json([
            'message' => 'UMKM berhasil ditolak.',
            'umkm' => $umkm,
        ]);
    }

    /**
     * Pemilik mengajukan ulang usaha yang ditolak atau diturunkan, setelah
     * memperbaikinya. Usaha kembali menunggu persetujuan pengurus.
     */
    public function resubmit(Request $request, UmkmProfile $umkm)
    {
        if ($umkm->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Kamu tidak punya izin mengajukan ulang UMKM ini.',
            ], 403);
        }

        if ($umkm->status !== 'rejected') {
            return response()->json([
                'message' => 'Hanya usaha yang ditolak yang bisa diajukan ulang.',
            ], 409);
        }

        $umkm->update(['status' => 'pending']);

        return response()->json([
            'message' => 'Usaha diajukan ulang dan menunggu persetujuan.',
            'umkm' => $umkm,
        ]);
    }

    /**
     * Atur status promosi (is_featured) UMKM. Hanya admin.
     * Beda dari update() biasa karena admin BUKAN pemilik UMKM,
     * jadi butuh endpoint terpisah dengan pengecekan role, bukan kepemilikan.
     */
    public function feature(Request $request, UmkmProfile $umkm)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Hanya admin yang boleh mengatur promosi UMKM.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'is_featured' => 'required|boolean',
            'featured_until' => 'nullable|date',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $umkm->update($validator->validated());

        return response()->json([
            'message' => 'Status promosi UMKM berhasil diperbarui.',
            'umkm' => $umkm,
        ]);
    }
}
