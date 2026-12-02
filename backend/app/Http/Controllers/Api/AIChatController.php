<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AIService;
use Illuminate\Http\Request;

class AIChatController extends Controller
{
        public function chat(Request $request, AIService $aiService)
    {
        $request->validate([
            'message' => 'required|string|max:500'
        ]);

        // Palitan ito ng chatWithContext
        $response = $aiService->chatWithContext($request->message);

        return response()->json([
            'reply' => $response
        ]);
    }
}