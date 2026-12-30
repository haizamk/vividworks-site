<?php

namespace App\Http\Controllers\Api\StayLoka;

use App\Http\Controllers\Controller;
use App\Models\StayLoka\StayLokaBooking;
use App\Models\StayLoka\StayLokaProperty;
use App\Services\StayLoka\StayLokaBookingService;
use App\Services\StayLoka\StayLokaPaymentGatewayService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StayLokaWebhookController extends Controller
{
    public function toyyibpay(
        Request $request,
        string $propertyId,
        StayLokaPaymentGatewayService $gateway,
        StayLokaBookingService $bookings,
    ): JsonResponse {
        $property = StayLokaProperty::query()->find($propertyId);
        if ($property === null) {
            return response()->json(['received' => false], 404);
        }

        $verification = $gateway->verifyToyyibPayCallback($property, $request->all());
        if (! $verification['verified']) {
            return response()->json(['received' => false], 400);
        }

        $booking = $this->findBooking($property, $verification['reference'], $verification['booking_number']);
        if ($booking !== null && $verification['paid']) {
            $bookings->confirmPaidBooking(
                $booking,
                (string) $verification['reference'],
                $verification['paid_amount_sen'],
                $request->all(),
            );
        }

        return response()->json(['received' => true, 'paid' => $verification['paid']]);
    }

    public function billplz(
        Request $request,
        string $propertyId,
        StayLokaPaymentGatewayService $gateway,
        StayLokaBookingService $bookings,
    ): JsonResponse {
        $property = StayLokaProperty::query()->find($propertyId);
        if ($property === null) {
            return response()->json(['received' => false], 404);
        }

        $verification = $gateway->verifyBillplzCallback($property, $request->all());
        if (! $verification['verified']) {
            return response()->json(['received' => false], 401);
        }

        $booking = $this->findBooking($property, $verification['reference'], (string) $request->input('reference_1', ''));
        if ($booking !== null && $verification['paid']) {
            $bookings->confirmPaidBooking(
                $booking,
                (string) $verification['reference'],
                $verification['paid_amount_sen'],
                $request->all(),
            );
        }

        return response()->json(['received' => true, 'paid' => $verification['paid']]);
    }

    private function findBooking(StayLokaProperty $property, ?string $reference, ?string $bookingNumber): ?StayLokaBooking
    {
        if ($reference !== null && $reference !== '') {
            $found = StayLokaBooking::query()
                ->where('property_id', $property->id)
                ->where('payment_reference', $reference)
                ->first();
            if ($found !== null) {
                return $found;
            }
        }

        if ($bookingNumber !== null && $bookingNumber !== '') {
            return StayLokaBooking::query()
                ->where('property_id', $property->id)
                ->where('booking_number', $bookingNumber)
                ->first();
        }

        return null;
    }
}
