<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminUserController extends Controller
{
    /**
     * Huruf dan angka untuk password sementara. Huruf/angka yang mirip
     * (0/o, 1/l/i) dibuang supaya mudah dibacakan lewat WhatsApp.
     */
    private const TEMPORARY_PASSWORD_CHARACTERS = 'abcdefghjkmnpqrstuvwxyz23456789';

    private const TEMPORARY_PASSWORD_LENGTH = 8;

    /**
     * Cari warga berdasarkan nama atau nomor WhatsApp, untuk membantu
     * warga yang lupa password. Hanya admin.
     */
    public function index(Request $request): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Hanya admin yang boleh melihat daftar warga.',
            ], 403);
        }

        $search = trim((string) $request->query('search', ''));

        $users = User::query()
            ->select(['id', 'name', 'phone_whatsapp', 'role', 'created_at'])
            ->when($search !== '', fn ($query) => $query->where(function ($query) use ($search) {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('phone_whatsapp', 'like', "%{$search}%");
            }))
            ->orderBy('name')
            ->limit(20)
            ->get();

        return response()->json($users);
    }

    /**
     * Atur ulang password warga yang lupa. Password sementara dikembalikan
     * sekali saja untuk dikirim admin ke warga, dan semua sesi login warga
     * itu dicabut. Akun admin lain tidak bisa diatur ulang lewat sini.
     */
    public function resetPassword(Request $request, User $user): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Hanya admin yang boleh mengatur ulang password.',
            ], 403);
        }

        if ($user->role === 'admin') {
            return response()->json([
                'message' => 'Password admin tidak bisa diatur ulang dari sini.',
            ], 403);
        }

        $temporaryPassword = $this->generateTemporaryPassword();

        $user->update(['password_hash' => Hash::make($temporaryPassword)]);
        $user->tokens()->delete();

        return response()->json([
            'message' => 'Password berhasil diatur ulang.',
            'temporary_password' => $temporaryPassword,
        ]);
    }

    private function generateTemporaryPassword(): string
    {
        $characters = self::TEMPORARY_PASSWORD_CHARACTERS;
        $password = '';

        for ($index = 0; $index < self::TEMPORARY_PASSWORD_LENGTH; $index++) {
            $password .= $characters[random_int(0, strlen($characters) - 1)];
        }

        return $password;
    }
}
