<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class RegisterController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        if (User::findByEmail($validated['email']) !== null) {
            throw ValidationException::withMessages([
                'email' => ['E-mel ini sudah didaftarkan.'],
            ]);
        }

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        try {
            event(new Registered($user));
        } catch (\Throwable $exception) {
            report($exception);
        }

        return response()->json([
            'message' => 'Pendaftaran berjaya. Sila sahkan e-mel anda.',
            'user_id' => $user->id,
        ], 201);
    }
}