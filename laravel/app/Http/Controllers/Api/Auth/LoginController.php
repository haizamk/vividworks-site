<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class LoginController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['sometimes', 'string', 'max:255'],
        ]);

        $user = User::findByEmail($validated['email']);

        if ($user === null || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Kelayakan tidak sah.'],
            ]);
        }

        $device = $validated['device_name'] ?? 'api';
        $token = $user->createToken($device)->plainTextToken;

        return response()->json([
            'token' => $token,
            'email_verified' => $user->hasVerifiedEmail(),
        ]);
    }
}