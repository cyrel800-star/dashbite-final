<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use App\Models\User;

class PasswordResetController extends Controller
{
    public function sendResetLink(Request $request)
    {
        // Optional: Kung gusto mo pa ring gumana ang email link reset
        $request->validate(['email' => 'required|email']);
        return response()->json(['message' => 'Please use the OTP code sent to your email.']);
    }

    public function reset(Request $request)
    {
        $request->validate([
            'token'    => 'required|string', // Ito ang magiging OTP code
            'email'    => 'required|email',
            'password' => 'required|min:8|confirmed',
        ]);

        // 1. Hanapin ang OTP sa Cache (galing sa OtpController)
        $cachedOtp = Cache::get('otp_' . $request->email);

        // 2. I-check kung tama at existing pa ang OTP
        if (!$cachedOtp || $request->token !== (string) $cachedOtp) {
            return response()->json([
                'error' => 'INVALID_OTP', 
                'message' => 'The verification code is incorrect or has expired.'
            ], 400);
        }

        // 3. Hanapin ang User
        $user = User::where('email', $request->email)->first();

        if (! $user) {
            return response()->json([
                'error' => 'USER_NOT_FOUND',
                'message' => "We can't find a user with that email address."
            ], 404);
        }

        // 4. Palitan ang password
        $user->forceFill([
            'password' => Hash::make($request->password)
        ])->save();

        // 5. Burahin ang OTP para hindi na magamit muli
        Cache::forget('otp_' . $request->email);

        return response()->json(['message' => 'Password reset successfully.']);
    }
}