<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    /**
     * Registrasi warga baru. Role selalu 'warga' secara default,
     * tidak bisa dipilih sendiri oleh pengguna lewat API.
     */
    public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:150',
            'phone_whatsapp' => 'required|string|max:20|unique:users,phone_whatsapp',
            'address' => 'required|string|max:255',
            'password' => 'required|string|min:8',
            'accept_privacy' => 'accepted',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = User::create([
            'name' => $request->name,
            'phone_whatsapp' => $request->phone_whatsapp,
            'address' => $request->address,
            'role' => 'warga',
            'password_hash' => Hash::make($request->password),
            'privacy_accepted_at' => now(),
        ]);

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Registrasi berhasil.',
            'user' => $user,
            'token' => $token,
        ], 201);
    }

    /**
     * Login memakai nomor WhatsApp dan password.
     */
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'phone_whatsapp' => 'required|string',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = User::where('phone_whatsapp', $request->phone_whatsapp)->first();

        if (! $user || ! Hash::check($request->password, $user->password_hash)) {
            return response()->json([
                'message' => 'Nomor WhatsApp atau password salah.',
            ], 401);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Login berhasil.',
            'user' => $user,
            'token' => $token,
        ]);
    }

    /**
     * Logout, mencabut token yang sedang dipakai saat request ini.
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout berhasil.',
        ]);
    }

    /**
     * Ganti password sendiri, misalnya setelah menerima password sementara
     * dari admin. Sesi login di perangkat lain ikut dicabut.
     */
    public function changePassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->user();

        if (! Hash::check($request->current_password, $user->password_hash)) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => ['current_password' => ['Password lama salah.']],
            ], 422);
        }

        $user->update(['password_hash' => Hash::make($request->password)]);

        $currentToken = $user->currentAccessToken();
        $user->tokens()
            ->when($currentToken instanceof PersonalAccessToken, fn ($tokens) => $tokens->whereKeyNot($currentToken->getKey()))
            ->delete();

        return response()->json([
            'message' => 'Password berhasil diganti.',
        ]);
    }

    /**
     * Ubah data diri sendiri: nama, alamat, nomor WhatsApp.
     */
    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:150',
            'phone_whatsapp' => ['required', 'string', 'max:20', Rule::unique('users', 'phone_whatsapp')->ignore($user->id)],
            'address' => 'required|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user->update($validator->validated());

        return response()->json([
            'message' => 'Profil berhasil diperbarui.',
            'user' => $user,
        ]);
    }

    /**
     * Hapus akun sendiri beserta semua datanya: usaha, produk, ulasan,
     * favorit, foto yang diunggah, dan sesi login. Tidak bisa dibatalkan,
     * jadi wajib memasukkan password. Akun admin tidak bisa dihapus dari sini.
     */
    public function destroyAccount(Request $request)
    {
        $user = $request->user();

        if ($user->role === 'admin') {
            return response()->json([
                'message' => 'Akun admin tidak bisa dihapus dari aplikasi. Ubah perannya dulu lewat database.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        if (! Hash::check($request->password, $user->password_hash)) {
            return response()->json([
                'message' => 'Data yang dikirim tidak valid.',
                'errors' => ['password' => ['Password salah.']],
            ], 422);
        }

        $user->load('umkmProfiles.products');
        $photoUrls = $user->umkmProfiles
            ->flatMap(fn ($umkm) => $umkm->products->pluck('photo_url')->push($umkm->photo_url))
            ->filter();

        $user->tokens()->delete();
        $user->delete(); // usaha, produk, ulasan, dan favorit ikut terhapus (cascade)

        $storagePrefix = '/storage/';
        foreach ($photoUrls as $photoUrl) {
            $path = parse_url($photoUrl, PHP_URL_PATH) ?? '';
            if (str_starts_with($path, $storagePrefix)) {
                Storage::disk('public')->delete(substr($path, strlen($storagePrefix)));
            }
        }

        return response()->json([
            'message' => 'Akun dan semua datamu sudah dihapus.',
        ]);
    }
}
