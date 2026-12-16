<?php

use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\FavoriteController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\UmkmProfileController;
use App\Http\Controllers\UploadController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Route publik, tidak butuh login untuk diakses
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:register');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');

Route::get('/umkm', [UmkmProfileController::class, 'index']);
Route::get('/umkm/pending', [UmkmProfileController::class, 'pending'])->middleware('auth:sanctum');
Route::get('/umkm/{umkm}', [UmkmProfileController::class, 'show']);

Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/{product}', [ProductController::class, 'show']);

Route::get('/events', [EventController::class, 'index']);
Route::get('/events/{event}', [EventController::class, 'show']);

Route::get('/categories', [CategoryController::class, 'index']);

// Route yang butuh login (harus menyertakan token Sanctum yang valid)
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);

    // Profil yang sedang login, beserta ringkasan aktivitasnya untuk halaman Akun
    Route::get('/user', function (Request $request) {
        return $request->user()->loadCount([
            'favoriteProducts as favorites_count',
            'reviews',
            'umkmProfiles',
        ]);
    });

    Route::put('/user', [AuthController::class, 'updateProfile']);
    Route::delete('/user', [AuthController::class, 'destroyAccount'])->middleware('throttle:login');
    Route::put('/user/password', [AuthController::class, 'changePassword'])->middleware('throttle:login');

    Route::get('/admin/users', [AdminUserController::class, 'index']);
    Route::post('/admin/users/{user}/reset-password', [AdminUserController::class, 'resetPassword']);

    Route::get('/my-umkm', [UmkmProfileController::class, 'myUmkm']);
    Route::post('/umkm', [UmkmProfileController::class, 'store']);
    Route::put('/umkm/{umkm}', [UmkmProfileController::class, 'update']);
    Route::patch('/umkm/{umkm}/approve', [UmkmProfileController::class, 'approve']);
    Route::patch('/umkm/{umkm}/reject', [UmkmProfileController::class, 'reject']);
    Route::patch('/umkm/{umkm}/resubmit', [UmkmProfileController::class, 'resubmit']);
    Route::patch('/umkm/{umkm}/feature', [UmkmProfileController::class, 'feature']);

    Route::post('/umkm/{umkm}/products', [ProductController::class, 'store']);
    Route::put('/products/{product}', [ProductController::class, 'update']);
    Route::patch('/products/{product}/stock', [ProductController::class, 'toggleStock']);
    Route::delete('/products/{product}', [ProductController::class, 'destroy']);

    Route::post('/products/{product}/reviews', [ReviewController::class, 'store']);
    Route::delete('/reviews/{review}', [ReviewController::class, 'destroy']);

    Route::post('/products/{product}/favorite', [FavoriteController::class, 'store']);
    Route::delete('/products/{product}/favorite', [FavoriteController::class, 'destroy']);
    Route::get('/my-favorites', [FavoriteController::class, 'myFavorites']);

    Route::post('/events', [EventController::class, 'store']);
    Route::put('/events/{event}', [EventController::class, 'update']);
    Route::delete('/events/{event}', [EventController::class, 'destroy']);
    Route::post('/events/{event}/participants', [EventController::class, 'addParticipant']);
    Route::delete('/events/{event}/participants/{umkm}', [EventController::class, 'removeParticipant']);

    Route::post('/uploads', [UploadController::class, 'store'])->middleware('throttle:uploads');
});
