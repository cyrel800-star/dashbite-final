<?php

use App\Http\Controllers\Api\AdminMonitoringController;
use App\Http\Controllers\Api\AdminPaymentController;
use App\Http\Controllers\Api\AdminSettingController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\CheckoutController;
use App\Http\Controllers\Api\ComplaintController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\RatingController;
use App\Http\Controllers\Api\RestaurantMenuController;
use App\Http\Controllers\Api\RestaurantOrderController;
use App\Http\Controllers\Api\RiderController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\OtpController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\GoogleController;


// Google OAuth Routes
Route::get('/auth/google/redirect', [GoogleController::class, 'redirectToGoogle']);
Route::get('/auth/google/callback', [GoogleController::class, 'handleGoogleCallback']);

Route::post('/ai/chat', [\App\Http\Controllers\Api\AIChatController::class, 'chat']);
Route::get('/ai/recommendation/{restaurantId}', [\App\Http\Controllers\Api\AIRecommendationController::class, 'getRecommendation']);
// ============================================
// AUTH (public)
// ============================================
Route::prefix('auth')->group(function () {
    Route::post('register', [LoginController::class, 'register']);
    Route::post('login', [LoginController::class, 'login'])->middleware('throttle:login')->name('login');
    Route::post('forgot-password', [\App\Http\Controllers\Auth\PasswordResetController::class, 'sendResetLink']);
    Route::post('reset-password', [\App\Http\Controllers\Auth\PasswordResetController::class, 'reset']);
    Route::post('otp/request', [OtpController::class, 'request'])->middleware('throttle:otp');
    Route::post('otp/verify', [OtpController::class, 'verify'])->middleware('throttle:otp');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [LoginController::class, 'logout']);
        Route::get('me', [LoginController::class, 'me']);
    });
});

Route::middleware('auth:sanctum')->prefix('notifications')->group(function () {
    Route::get('/', [NotificationController::class, 'index']);
    Route::patch('{id}/read', [NotificationController::class, 'markAsRead']);
    Route::post('read-all', [NotificationController::class, 'markAllAsRead']);
});

// ============================================
// CHAT / MESSAGES (order-scoped, all roles)
// ============================================
Route::middleware('auth:sanctum')->group(function () {
    Route::get('orders/{order}/messages', [MessageController::class, 'index']);
    Route::post('orders/{order}/messages', [MessageController::class, 'store']);
});

// ============================================
// CATALOG (public — customer view)
// ============================================
Route::prefix('catalog')->group(function () {
    Route::get('restaurants', [CatalogController::class, 'restaurants']);
    Route::get('restaurants/{id}', [CatalogController::class, 'showRestaurant']);
    Route::get('restaurants/{id}/menu', [CatalogController::class, 'menu']);
});

// ============================================
// PRIMARY CONTRACT ENDPOINTS (Orders & Dispatch)
// ============================================
Route::middleware(['auth:sanctum', 'role:customer', 'approved'])->group(function () {
    // Endpoint 2: Create Order (POST /api/orders)
    Route::post('orders', [CheckoutController::class, 'store']);
    Route::get('orders', [CheckoutController::class, 'index']);
    Route::get('orders/{id}', [CheckoutController::class, 'show']);
    Route::post('orders/{id}/rate', [RatingController::class, 'store']);
    
    // ADDED CANCEL ROUTE HERE:
    Route::post('orders/{id}/cancel', [CheckoutController::class, 'cancel']);
});

Route::middleware(['auth:sanctum', 'role:rider', 'approved'])->prefix('dispatch')->group(function () {
    // Endpoint 3: Rider Atomic Claim (POST /api/dispatch/accept-offer)
    Route::post('accept-offer', [RiderController::class, 'claimOffer']);
    Route::post('orders/{id}/timeout', [RiderController::class, 'timeoutRing']);
});

// ============================================
// CHECKOUT ALIASES (Backward compatibility)
// ============================================
Route::middleware(['auth:sanctum', 'role:customer', 'approved'])->prefix('checkout')->group(function () {
    Route::post('/', [CheckoutController::class, 'store']);
    Route::get('orders', [CheckoutController::class, 'index']);
    Route::get('orders/{id}', [CheckoutController::class, 'show']);
    Route::post('orders/{id}/rate', [RatingController::class, 'store']);
    Route::post('complaints', [ComplaintController::class, 'store']);
    Route::post('orders/{id}/cancel', [CheckoutController::class, 'cancel']);
});

// ============================================
// RESTAURANT PORTAL (protected — role:restaurant + approved)
// ============================================
Route::middleware(['auth:sanctum', 'role:restaurant', 'approved'])->prefix('restaurant')->group(function () {
    // Menu
    Route::get('menu', [RestaurantMenuController::class, 'index']);
    Route::post('menu/items', [RestaurantMenuController::class, 'store']);
    Route::put('menu/items/{id}', [RestaurantMenuController::class, 'update']);
    Route::post('menu/items/{id}', [RestaurantMenuController::class, 'update']); // Fallback for file uploads
    Route::patch('menu/items/{id}/availability', [RestaurantMenuController::class, 'toggleAvailability']);
    Route::delete('menu/items/{id}', [RestaurantMenuController::class, 'destroy']);

    // Orders
    Route::get('orders', [RestaurantOrderController::class, 'index']);
    Route::get('orders/{id}', [RestaurantOrderController::class, 'show']);
    Route::post('orders/external', [RestaurantOrderController::class, 'storeExternal']);
    Route::post('orders/{id}/accept', [RestaurantOrderController::class, 'accept']);
    Route::post('orders/{id}/reject', [RestaurantOrderController::class, 'reject']);
    Route::patch('orders/{id}/preparing', [RestaurantOrderController::class, 'markPreparing']);
    Route::patch('orders/{id}/ready', [RestaurantOrderController::class, 'markReady']);
});

// ============================================
// RIDER PORTAL (protected — role:rider + approved)
// ============================================
Route::middleware(['auth:sanctum', 'role:rider', 'approved'])->prefix('rider')->group(function () {
    Route::get('status', [RiderController::class, 'status']);
    Route::get('deliveries', [RiderController::class, 'deliveries']);
    Route::post('availability', [RiderController::class, 'setAvailability']);
    Route::patch('location', [RiderController::class, 'updateLocation']);
    Route::get('offers', [RiderController::class, 'offers']);
    Route::post('offers/{id}/accept', [RiderController::class, 'acceptOffer']); // Alias
    Route::patch('orders/{id}/pickup', [RiderController::class, 'markPickedUp']);
    Route::patch('orders/{id}/delivered', [RiderController::class, 'markDelivered']);
});

// ============================================
// ADMIN (protected — role:admin)
// ============================================
Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
    Route::get('users', [AdminUserController::class, 'index']);
    Route::post('users/{id}/approve', [AdminUserController::class, 'approve']);
    Route::post('users/{id}/toggle-status', [AdminUserController::class, 'toggleStatus']);
    Route::get('settings', [AdminSettingController::class, 'showSettings']);
    Route::patch('settings/fee', [AdminSettingController::class, 'updateFee']);
    Route::patch('settings/boundary', [AdminSettingController::class, 'updateBoundary']);
    
    // Payments & Settlement (including Discrepancy Queue)
    Route::get('payments', [AdminPaymentController::class, 'index']);
    Route::get('payments/discrepancies', [AdminPaymentController::class, 'discrepancies']);
    Route::get('payments/{id}', [AdminPaymentController::class, 'show']);
    Route::post('payments/{id}/remittance', [AdminPaymentController::class, 'recordRemittance']);
    Route::post('payments/{id}/payout', [AdminPaymentController::class, 'recordPayout']);
    Route::post('payments/{id}/resolve-discrepancy', [AdminPaymentController::class, 'resolveDiscrepancy']);

    // Monitoring
    Route::get('ratings', [AdminMonitoringController::class, 'ratings']);
    Route::get('attendance', [AdminMonitoringController::class, 'attendance']);
    Route::get('complaints', [AdminMonitoringController::class, 'complaints']);
    Route::post('complaints/{id}/resolve', [AdminMonitoringController::class, 'resolveComplaint']);
});