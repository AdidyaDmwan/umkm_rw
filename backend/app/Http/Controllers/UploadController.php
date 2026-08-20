<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class UploadController extends Controller
{
    /**
     * Upload satu foto (produk atau profil UMKM), kembalikan URL publiknya.
     * Frontend memanggil ini DULU, baru menyertakan URL hasilnya ke
     * endpoint Product/UMKM (create/update) sebagai field photo_url.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'photo' => 'required|image|mimes:jpeg,jpg,png,webp|max:2048',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'File tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $path = $request->file('photo')->store('uploads', 'public');

        return response()->json([
            'message' => 'Foto berhasil diunggah.',
            'url' => Storage::url($path),
        ], 201);
    }
}