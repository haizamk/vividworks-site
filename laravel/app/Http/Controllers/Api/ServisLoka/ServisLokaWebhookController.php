<?php

namespace App\Http\Controllers\Api\ServisLoka;

use App\Http\Controllers\Controller;
use App\Models\ServisLoka\ServisLokaBooking;
use App\Models\ServisLoka\ServisLokaBusiness;
use App\Services\ServisLoka\ServisLokaBookingService;
use App\Services\ServisLoka\ServisLokaPaymentGatewayService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServisLokaWebhookController extends Controller
{
    public function toyyibpay(
        Request $request,
        string $businessId,
        ServisLokaPaymentGatewayService $gateway,
        ServisLokaBookingService $service,
    ): JsonResponse {
        $business = ServisLokaBusiness::query()->find($businessId);
        if ($business === null) {
            return response()->json(['received' => false], 404);
        }

        $verification = $gateway->verifyToyyibPayCallback($business, $request->all());
        if (! $verification['verified']) {
            return response()->json(['received' => false], 400);
        }

        $booking = $this->findBooking($business, $verification['reference'], $verification['booking_number']);
        if ($booking !== null && $verification['paid']) {
            $service->markPaid($booking, (string) $verification['reference'], $verification['paid_amount_sen']);
        }

        return response()->json(['received' => true, 'paid' => $verification['paid']]);
    }

    public function billplz(
        Request $request,
        string $businessId,
        ServisLokaPaymentGatewayService $gateway,
        ServisLokaBookingService $service,
    ): JsonResponse {
        $business = ServisLokaBusiness::query()->find($businessId);
        if ($business === null) {
            return response()->json(['received' => false], 404);
        }

        $verification = $gateway->verifyBillplzCallback($business, $request->all());
        if (! $verification['verified']) {
            return response()->json(['received' => false], 401);
        }

        $booking = $this->findBooking($business, $verification['reference'], (string) $request->input('reference_1', ''));
        if ($booking !== null && $verification['paid']) {
            $service->markPaid($booking, (string) $verification['reference'], $verification['paid_amount_sen']);
        }

        return response()->json(['received' => true, 'paid' => $verification['paid']]);
    }

    private function findBooking(ServisLokaBusiness $business, ?string $reference, ?string $bookingNumber): ?ServisLokaBooking
    {
        if ($reference !== null && $reference !== '') {
            $found = ServisLokaBooking::query()
                ->where('business_id', $business->id)
                ->where('payment_reference', $reference)
                ->first();
            if ($found !== null) {
                return $found;
            }
        }

        if ($bookingNumber !== null && $bookingNumber !== '') {
            return ServisLokaBooking::query()
                ->where('business_id', $business->id)
                ->where('booking_number', $bookingNumber)
                ->first();
        }

        return null;
    }
}
