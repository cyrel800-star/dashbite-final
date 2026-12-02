<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use App\Services\AIService;
use Illuminate\Http\Request;

class AIRecommendationController extends Controller
{
    public function getRecommendation(Request $request, $restaurantId, AIService $aiService)
    {
        $restaurant = Restaurant::with('menuItems')->find($restaurantId);

        if (!$restaurant) {
            return response()->json(['error' => 'Restaurant not found'], 404);
        }

        // Kunin ang mga available na pagkain
        $menuItems = $restaurant->menuItems->where('is_available', true)->pluck('name')->toArray();
        
        if (empty($menuItems)) {
            return response()->json(['recommendation' => 'This restaurant has no available items right now.']);
        }

        // Calculate average rating
        $avgRating = \App\Models\Rating::whereHas('order', function($q) use ($restaurantId) {
            $q->where('restaurant_id', $restaurantId);
        })->avg('restaurant_rating') ?? "4.5";

        // Tawagin ang AI Service
        $recommendation = $aiService->analyzeRestaurant($restaurant->name, $menuItems, $avgRating);

        return response()->json([
            'restaurant_name' => $restaurant->name,
            'recommendation' => $recommendation
        ]);
    }
}