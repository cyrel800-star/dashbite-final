<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class AIService
{
    public function analyzeRestaurant($restaurantName, $menuItems, $averageRating)
    {
        $apiKey = env('AI_API_KEY');
        $url = env('AI_BASE_URL');

        // Gagawa tayo ng prompt base sa format nila
        $userPrompt = "Analyze the restaurant '{$restaurantName}' which has a rating of {$averageRating} stars. ";
        $userPrompt .= "The menu includes: " . implode(', ', $menuItems) . ". ";
        $userPrompt .= "Give a short, 2-sentence recommendation on what food to try and why.";

        try {
            $response = Http::withToken($apiKey)
                ->post($url, [
                    'system_prompt' => 'You are a helpful food critic for DashBite.',
                    'knowledge' => 'DashBite is a food delivery app. Give appetizing and concise recommendations.',
                    'message' => $userPrompt, // Ito ang key nila para sa tanong
                ]);

            if ($response->successful()) {
                $data = $response->json();
                
                // Base sa screenshot, nasa 'message' yung sagot nila
                if (isset($data['message'])) {
                    return $data['message'];
                }
                
                return "Walang message sa response: " . json_encode($data);
            }
            
            return "Error from Repohive (HTTP " . $response->status() . "): " . $response->body();

        } catch (\Exception $e) {
            return "Error connecting to AI: " . $e->getMessage();
        }
    }
        public function generalChat($userMessage)
    {
        $apiKey = env('AI_API_KEY');
        $url = env('AI_BASE_URL');

        try {
            $response = Http::withToken($apiKey)
                ->post($url, [
                    'system_prompt' => 'You are DashBot, a helpful and friendly AI assistant for DashBite, a local food delivery app. Answer briefly and help users with their food delivery questions.',
                    'knowledge' => 'DashBite delivers food from local approved restaurants.',
                    'message' => $userMessage,
                ]);

            if ($response->successful()) {
                $data = $response->json();
                return $data['message'] ?? "Sorry, I didn't understand that.";
            }
            
            return "I'm having trouble connecting right now.";
        } catch (\Exception $e) {
            return "Error: " . $e->getMessage();
        }
    }
        public function chatWithContext($userMessage)
    {
        $apiKey = env('AI_API_KEY');
        $url = env('AI_BASE_URL');

        // 1. KUNIN ANG DATA MULA SA DATABASE
        $restaurants = \App\Models\Restaurant::with('menuItems')->get();
        $knowledgeBase = "Here is the list of restaurants and their menus in DashBite:\n";

        foreach ($restaurants as $r) {
            // Kalkulahin ang average rating
            $avgRating = \App\Models\Rating::whereHas('order', function($q) use ($r) {
                $q->where('restaurant_id', $r->id);
            })->avg('restaurant_rating') ?? "4.5";

            $menuNames = $r->menuItems->where('is_available', true)->pluck('name')->implode(', ');
            
            $knowledgeBase .= "- Restaurant: {$r->name} | Rating: {$avgRating} stars | Menu: {$menuNames}\n";
        }

        try {
            $response = Http::withToken($apiKey)
                ->post($url, [
                    'system_prompt' => 'You are DashBot, a smart AI assistant for DashBite. Use the provided knowledge base to answer questions accurately. If asked for recommendations, suggest a highly-rated restaurant and specific dishes from their menu.',
                    'knowledge' => $knowledgeBase, // Dito natin ipinapasok ang totoong data
                    'message' => $userMessage,
                ]);

            if ($response->successful()) {
                $data = $response->json();
                return $data['message'] ?? "Sorry, I couldn't process that.";
            }
            
            return "I'm having trouble connecting right now.";
        } catch (\Exception $e) {
            return "Error: " . $e->getMessage();
        }
    }
}