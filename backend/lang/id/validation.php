<?php

/**
 * Pesan validasi bahasa Indonesia.
 *
 * Mencakup aturan yang dipakai di controller aplikasi ini beserta aturan
 * umum lain yang mungkin dipakai nanti. Aturan yang tidak ada di sini
 * akan jatuh ke pesan bawaan Laravel (bahasa Inggris).
 */
return [

    'accepted' => ':Attribute harus disetujui.',
    'array' => ':Attribute harus berupa daftar.',
    'between' => [
        'array' => ':Attribute harus berisi antara :min sampai :max item.',
        'file' => 'Ukuran :attribute harus antara :min sampai :max kilobyte.',
        'numeric' => ':Attribute harus bernilai antara :min sampai :max.',
        'string' => ':Attribute harus terdiri dari :min sampai :max karakter.',
    ],
    'boolean' => ':Attribute harus bernilai ya atau tidak.',
    'confirmed' => 'Konfirmasi :attribute tidak cocok.',
    'date' => ':Attribute bukan tanggal yang valid.',
    'email' => ':Attribute harus berupa alamat email yang valid.',
    'exists' => ':Attribute yang dipilih tidak ditemukan.',
    'file' => ':Attribute harus berupa file.',
    'image' => ':Attribute harus berupa gambar.',
    'in' => ':Attribute yang dipilih tidak valid.',
    'integer' => ':Attribute harus berupa bilangan bulat.',
    'max' => [
        'array' => ':Attribute tidak boleh lebih dari :max item.',
        'file' => 'Ukuran :attribute tidak boleh lebih dari :max kilobyte.',
        'numeric' => ':Attribute tidak boleh lebih dari :max.',
        'string' => ':Attribute tidak boleh lebih dari :max karakter.',
    ],
    'mimes' => ':Attribute harus berformat: :values.',
    'mimetypes' => ':Attribute harus berformat: :values.',
    'min' => [
        'array' => ':Attribute minimal berisi :min item.',
        'file' => 'Ukuran :attribute minimal :min kilobyte.',
        'numeric' => ':Attribute minimal bernilai :min.',
        'string' => ':Attribute minimal :min karakter.',
    ],
    'numeric' => ':Attribute harus berupa angka.',
    'required_with' => ':Attribute belum lengkap.',
    'required' => ':Attribute wajib diisi.',
    'string' => ':Attribute harus berupa teks.',
    'unique' => ':Attribute sudah terdaftar.',
    'uploaded' => ':Attribute gagal diunggah.',

    /*
    | Nama kolom yang ramah dibaca, menggantikan :attribute di pesan di atas.
    */
    'attributes' => [
        'address' => 'alamat',
        'business_name' => 'nama usaha',
        'category_id' => 'kategori',
        'accept_privacy' => 'kebijakan privasi',
        'comment' => 'komentar',
        'reason' => 'alasan',
        'current_password' => 'password lama',
        'description' => 'deskripsi',
        'event_date' => 'tanggal acara',
        'featured_until' => 'batas promosi',
        'is_featured' => 'status promosi',
        'latitude' => 'titik lokasi',
        'location_detail' => 'lokasi',
        'longitude' => 'titik lokasi',
        'name' => 'nama',
        'operating_hours' => 'jam operasional',
        'password' => 'password',
        'phone_whatsapp' => 'nomor WhatsApp',
        'photo' => 'foto',
        'photo_url' => 'foto',
        'price' => 'harga',
        'rating' => 'rating',
        'show_contact' => 'tampilkan kontak',
        'stock_status' => 'status stok',
        'title' => 'judul acara',
        'umkm_id' => 'UMKM',
    ],

];
