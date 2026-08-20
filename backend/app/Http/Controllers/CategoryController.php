<?php

namespace App\Http\Controllers;

use App\Models\Category;

class CategoryController extends Controller
{
    /**
     * Daftar semua kategori UMKM, dipakai untuk dropdown/filter di frontend.
     */
    public function index()
    {
        return response()->json(Category::all());
    }
}