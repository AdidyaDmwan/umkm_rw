<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\UmkmProfile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EventController extends Controller
{
    /**
     * Daftar acara/bazar (FR-13). Publik.
     */
    public function index()
    {
        return response()->json(Event::orderBy('event_date')->get());
    }

    /**
     * Detail satu acara beserta UMKM peserta.
     */
    public function show(Event $event)
    {
        // Peserta yang belum/tidak lagi disetujui tidak ditampilkan ke publik
        $event->load([
            'umkmProfiles' => fn ($umkmProfiles) => $umkmProfiles->where('status', 'approved'),
            'umkmProfiles.category',
        ]);

        return response()->json($event);
    }

    /**
     * Buat acara baru. Hanya admin.
     */
    public function store(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Hanya admin yang boleh membuat acara.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:150',
            'description' => 'nullable|string',
            'event_date' => 'required|date',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $event = Event::create($validator->validated());

        return response()->json([
            'message' => 'Acara berhasil dibuat.',
            'event' => $event,
        ], 201);
    }

    /**
     * Tambahkan UMKM sebagai peserta acara. Hanya admin.
     */
    public function addParticipant(Request $request, Event $event)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Hanya admin yang boleh mengelola peserta acara.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'umkm_id' => 'required|exists:umkm_profiles,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        if ($event->umkmProfiles()->where('umkm_profiles.id', $request->umkm_id)->exists()) {
            return response()->json([
                'message' => 'UMKM ini sudah terdaftar di acara ini.',
            ], 409);
        }

        $event->umkmProfiles()->attach($request->umkm_id);

        return response()->json([
            'message' => 'UMKM berhasil ditambahkan ke acara.',
        ], 201);
    }

    /**
     * Hapus UMKM dari peserta acara. Hanya admin.
     */
    public function removeParticipant(Request $request, Event $event, UmkmProfile $umkm)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Hanya admin yang boleh mengelola peserta acara.',
            ], 403);
        }

        $event->umkmProfiles()->detach($umkm->id);

        return response()->json([
            'message' => 'UMKM berhasil dihapus dari acara.',
        ]);
    }

    /**
     * Ubah judul, deskripsi, atau tanggal acara. Hanya admin.
     */
    public function update(Request $request, Event $event)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Hanya admin yang boleh mengubah acara.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'sometimes|required|string|max:150',
            'description' => 'nullable|string',
            'event_date' => 'sometimes|required|date',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $event->update($validator->validated());

        return response()->json([
            'message' => 'Acara berhasil diperbarui.',
            'event' => $event,
        ]);
    }

    /**
     * Hapus acara yang batal. Daftar pesertanya ikut terhapus. Hanya admin.
     */
    public function destroy(Request $request, Event $event)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Hanya admin yang boleh menghapus acara.',
            ], 403);
        }

        $event->delete();

        return response()->json([
            'message' => 'Acara berhasil dihapus.',
        ]);
    }
}
