<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * privacy_accepted_at: kapan warga menyetujui kebijakan privasi saat daftar.
     * status_note: alasan dari pengurus saat usaha ditolak atau diturunkan,
     * supaya pemiliknya tahu apa yang perlu diperbaiki.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('privacy_accepted_at')->nullable()->after('role');
        });

        Schema::table('umkm_profiles', function (Blueprint $table) {
            $table->string('status_note', 255)->nullable()->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('privacy_accepted_at');
        });

        Schema::table('umkm_profiles', function (Blueprint $table) {
            $table->dropColumn('status_note');
        });
    }
};
