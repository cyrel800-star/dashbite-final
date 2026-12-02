<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Laravel\Socialite\Facades\Socialite;
use App\Models\User;
use App\Enums\UserRole;
use App\Enums\AccountStatus;
use Illuminate\Support\Str;

class GoogleController extends Controller
{
    public function redirectToGoogle()
    {
        // Idinagdag ang stateless() para gumana sa API routes
        return Socialite::driver('google')->stateless()->redirect();
    }

    public function handleGoogleCallback()
    {
        try {
            // Idinagdag ang stateless() para gumana sa API routes
            $googleUser = Socialite::driver('google')->stateless()->user();
            
            $user = User::firstOrCreate(
                ['email' => $googleUser->getEmail()],
                [
                    'name' => $googleUser->getName(),
                    'password' => bcrypt(Str::random(16)),
                    'role' => UserRole::Customer,
                    'account_status' => AccountStatus::Approved,
                ]
            );

            // IDINAGDAG: Magpadala ng Welcome Notification kung bagong user
            if ($user->wasRecentlyCreated) {
                $user->notify(new \App\Notifications\WelcomeNotification());
            }

            $token = $user->createToken('auth')->plainTextToken;

            $frontendUrl = env('FRONTEND_URL', 'http://localhost:5173');
            return redirect("{$frontendUrl}/?token={$token}&role={$user->role->value}");

        } catch (\Exception $e) {
            $frontendUrl = env('FRONTEND_URL', 'http://localhost:5173');
            return redirect("{$frontendUrl}/?error=google_auth_failed");
        }
    }
}