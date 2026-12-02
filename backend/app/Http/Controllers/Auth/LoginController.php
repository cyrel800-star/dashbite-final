<?php

namespace App\Http\Controllers\Auth;

use App\Enums\AccountStatus;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class LoginController extends Controller
{
    /**
     * Endpoint 1: User Login
     * POST /api/auth/login
     */

    /**
     * Register a new account.
     * POST /api/auth/register
     */
                public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email',
            'phone' => 'nullable|string|max:20',
            'password' => 'required|string|min:8',
            'role' => 'required|string',
        ]);

        $roleValue = strtolower(trim($validated['role']));
        
        if ($roleValue === 'rider') {
            $roleEnum = \App\Enums\UserRole::Rider;
            $status = \App\Enums\AccountStatus::Pending;
        } elseif ($roleValue === 'restaurant') {
            $roleEnum = \App\Enums\UserRole::Restaurant;
            $status = \App\Enums\AccountStatus::Pending;
        } elseif ($roleValue === 'customer') {
            $roleEnum = \App\Enums\UserRole::Customer;
            $status = \App\Enums\AccountStatus::Approved;
        } else {
            return response()->json(['error' => 'INVALID_ROLE', 'message' => 'Invalid role selected.'], 422);
        }

        $user = \App\Models\User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => $validated['password'],
            'role' => $roleEnum,
            'account_status' => $status,
        ]);

        // ✅ KUNG RESTAURANT, GUMAWA AGAD NG RESTAURANT PROFILE
        if ($roleEnum === \App\Enums\UserRole::Restaurant) {
            $restaurant = \App\Models\Restaurant::create([
                'name' => $validated['name'] . "'s Restaurant", // Default name (pwede nilang palitan later)
                'address' => 'Please update address', // Placeholder
                'phone' => $validated['phone'] ?? null,
                'is_open' => false, // Naka-close muna hanggang ma-approve
                'is_disabled' => false,
                'service_boundary' => [
                    'lat_center' => 14.5995,
                    'lng_center' => 120.9842,
                    'radius_km' => 5,
                ],
            ]);
            
            $user->update(['restaurant_id' => $restaurant->id]);
        }

        $user->notify(new \App\Notifications\WelcomeNotification());

        return response()->json([
            'message' => 'Account created successfully.',
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->toContract(),
                'account_status' => $user->account_status->toContract(),
            ]
        ], 201);
    }
    
    public function login(Request $request)
    {
        $email = $request->input('email');
        $password = $request->input('password');

        if (! $email || ! $password) {
            return response()->json([
                'error'   => 'INVALID_CREDENTIALS',
                'message' => 'Login failed.',
            ], 401);
        }

        $user = User::where('email', $email)->first();

        // Generic error, prevent account enumeration
        if (! $user || ! Hash::check($password, $user->password)) {
            return response()->json([
                'error'   => 'INVALID_CREDENTIALS',
                'message' => 'Login failed.',
            ], 401);
        }

        // Flowchart W1.03: Account status check
        // Disabled: Sign-in is blocked completely.
        if ($user->account_status === AccountStatus::Disabled) {
            return response()->json([
                'error'          => 'ACCOUNT_DISABLED',
                'message'        => 'This account has been disabled.',
                'account_status' => 'DISABLED',
            ], 403);
        }

        // Issue token for approved and pending_approval accounts (pending is routed to waiting state)
        $token = $user->createToken('auth')->plainTextToken;

        return response()->json([
            'token'  => $token,
            'role'   => $user->role->toContract(),
            'status' => $user->account_status->toContract(),
            'user'   => [
                'id'             => $user->id,
                'name'           => $user->name,
                'email'          => $user->email,
                'role'           => $user->role->toContract(),
                'account_status' => $user->account_status->toContract(),
                'restaurant_id'  => $user->restaurant_id,
            ],
        ], 200);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out.']);
    }

    public function me(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'id'             => $user->id,
            'name'           => $user->name,
            'email'          => $user->email,
            'role'           => $user->role->toContract(),
            'account_status' => $user->account_status->toContract(),
            'restaurant_id'  => $user->restaurant_id,
        ]);
    }
}