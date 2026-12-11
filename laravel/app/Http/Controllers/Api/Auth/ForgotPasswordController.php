<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

class ForgotPasswordController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $request->validate([
            'email' => ['required', 'string', 'email'],
        ]);

        $user = User::findByEmail((string) $request->input('email'));
        if ($user === null) {
            return response()->json([
                'message' => 'Jika e-mel ini berdaftar, pautan set semula kata laluan akan dihantar.',
            ]);
        }

        $status = Password::sendResetLink([
            'email' => (string) $user->getAttributes()['email'],
        ]);

        if ($status === Password::RESET_THROTTLED) {
            throw ValidationException::withMessages([
                'email' => [__($status)],
            ]);
        }

        return response()->json([
            'message' => 'Jika e-mel ini berdaftar, pautan set semula kata laluan akan dihantar.',
        ]);
    }
}