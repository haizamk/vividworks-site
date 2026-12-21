<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class VerifyEmailController extends Controller
{
    public function __invoke(Request $request, string $id, string $hash): JsonResponse|Response
    {
        if (! $request->hasValidSignature()) {
            $msg = 'Pautan pengesahan ini tidak sah atau telah tamat tempoh. Sila log masuk untuk menghantar semula e-mel pengesahan.';
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Tandatangan pautan tidak sah atau tamat tempoh.'], 403);
            }

            return response()->view('auth.email-verified', [
                'title' => 'Pautan Tidak Sah',
                'eyebrow' => 'Pengesahan Gagal',
                'heading' => 'Pautan pengesahan tidak sah atau tamat tempoh',
                'message' => $msg,
                'email' => null,
                'isError' => true,
            ], 403);
        }

        $user = User::query()->findOrFail($id);

        if (! hash_equals($hash, sha1($user->getEmailForVerification()))) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Hash pengesahan tidak sah.'], 403);
            }

            return response()->view('auth.email-verified', [
                'title' => 'Pautan Tidak Sah',
                'eyebrow' => 'Pengesahan Gagal',
                'heading' => 'Pautan pengesahan tidak sah',
                'message' => 'Pautan pengesahan ini tidak sepadan dengan akaun yang didaftarkan.',
                'email' => null,
                'isError' => true,
            ], 403);
        }

        $alreadyVerified = $user->hasVerifiedEmail();
        if (! $alreadyVerified && $user->markEmailAsVerified()) {
            event(new Verified($user));
        }

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $alreadyVerified ? 'E-mel sudah disahkan.' : 'E-mel disahkan.',
            ]);
        }

        return response()->view('auth.email-verified', [
            'title' => $alreadyVerified ? 'E-mel Sudah Disahkan' : 'E-mel Berjaya Disahkan',
            'eyebrow' => $alreadyVerified ? 'Akaun Sudah Aktif' : 'Pengesahan Berjaya',
            'heading' => $alreadyVerified ? 'E-mel anda sudah disahkan' : 'E-mel anda berjaya disahkan',
            'message' => $alreadyVerified
                ? 'Akaun GOSME anda sudah aktif dan sedia digunakan. Tekan butang di bawah untuk terus ke Studio.'
                : 'Tahniah! Akaun GOSME anda kini aktif sepenuhnya. Anda boleh mula membina laman web perniagaan anda sekarang.',
            'email' => $user->email,
            'isError' => false,
        ]);
    }
}
