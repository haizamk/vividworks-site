<?php

namespace App\Services\ServisLoka;

use App\Models\ServisLoka\ServisLokaBooking;
use App\Models\ServisLoka\ServisLokaBusiness;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class ServisLokaPaymentGatewayService
{
    /**
     * Creates a BYO ToyyibPay/Billplz bill for an `fpx_prepay` booking. 0% GOSME fee.
     *
     * @return array{reference: string, payment_url: string}
     */
    public function createPayment(
        ServisLokaBusiness $business,
        ServisLokaBooking $booking,
        string $returnUrl,
        string $callbackUrl,
    ): array {
        $amountSen = (int) ($booking->final_total_sen > 0 ? $booking->final_total_sen : $booking->estimated_total_sen);
        if ($amountSen < 100) {
            throw new RuntimeException('Jumlah pembayaran minimum ialah RM1.00.');
        }

        $provider = strtolower(trim((string) $business->payment_provider));
        $creds = is_array($business->payment_credentials_encrypted) ? $business->payment_credentials_encrypted : [];

        if ($provider === 'toyyibpay') {
            return $this->createToyyibPayBill($business, $booking, $creds, $amountSen, $returnUrl, $callbackUrl);
        }

        if ($provider === 'billplz') {
            return $this->createBillplzBill($business, $booking, $creds, $amountSen, $returnUrl, $callbackUrl);
        }

        throw new RuntimeException('Gerbang pembayaran FPX belum dikonfigurasi.');
    }

    /**
     * Server-to-server ToyyibPay verification.
     *
     * @param  array<string, mixed>  $payload
     * @return array{verified: bool, paid: bool, reference: ?string, booking_number: ?string, paid_amount_sen: ?int}
     */
    public function verifyToyyibPayCallback(ServisLokaBusiness $business, array $payload): array
    {
        $billCode = trim((string) ($payload['billcode'] ?? $payload['billCode'] ?? ''));
        $bookingNo = trim((string) ($payload['order_id'] ?? $payload['billExternalReferenceNo'] ?? ''));
        if ($billCode === '') {
            return ['verified' => false, 'paid' => false, 'reference' => null, 'booking_number' => null, 'paid_amount_sen' => null];
        }

        $base = rtrim((string) config(
            $business->payment_sandbox ? 'commerce.toyyibpay.sandbox_base' : 'commerce.toyyibpay.live_base',
            'https://dev.toyyibpay.com',
        ), '/');

        $response = Http::asForm()
            ->timeout(15)
            ->post("{$base}/index.php/api/getBillTransactions", [
                'billCode' => $billCode,
            ]);

        if (! $response->ok()) {
            return [
                'verified' => false,
                'paid' => false,
                'reference' => $billCode,
                'booking_number' => $bookingNo !== '' ? $bookingNo : null,
                'paid_amount_sen' => null,
            ];
        }

        $rows = $response->json();
        $first = is_array($rows) && isset($rows[0]) && is_array($rows[0]) ? $rows[0] : [];
        $txStatus = (string) ($first['billpaymentStatus'] ?? '');
        $extRef = trim((string) ($first['billExternalReferenceNo'] ?? $bookingNo));
        $paidAmountSen = isset($first['billpaymentAmount'])
            ? (int) round(((float) $first['billpaymentAmount']) * 100, 0, PHP_ROUND_HALF_UP)
            : null;

        return [
            'verified' => true,
            'paid' => $txStatus === '1',
            'reference' => $billCode,
            'booking_number' => $extRef !== '' ? $extRef : null,
            'paid_amount_sen' => $paidAmountSen,
        ];
    }

    /**
     * HMAC-SHA256 verified Billplz callback check.
     *
     * @param  array<string, mixed>  $payload
     * @return array{verified: bool, paid: bool, reference: ?string, paid_amount_sen: ?int}
     */
    public function verifyBillplzCallback(ServisLokaBusiness $business, array $payload): array
    {
        $creds = is_array($business->payment_credentials_encrypted) ? $business->payment_credentials_encrypted : [];
        $xSigKey = trim((string) ($creds['x_signature_key'] ?? ''));
        $receivedSig = trim((string) ($payload['x_signature'] ?? ''));
        $billId = trim((string) ($payload['id'] ?? ''));

        if ($xSigKey === '' || $receivedSig === '' || $billId === '') {
            return ['verified' => false, 'paid' => false, 'reference' => $billId ?: null, 'paid_amount_sen' => null];
        }

        $filtered = $payload;
        unset($filtered['x_signature']);
        ksort($filtered);

        $parts = [];
        foreach ($filtered as $key => $value) {
            if (is_array($value)) {
                continue;
            }
            $parts[] = $key.($value ?? '');
        }
        $expected = hash_hmac('sha256', implode('|', $parts), $xSigKey);

        if (! hash_equals($expected, $receivedSig)) {
            return ['verified' => false, 'paid' => false, 'reference' => $billId, 'paid_amount_sen' => null];
        }

        $paid = filter_var($payload['paid'] ?? false, FILTER_VALIDATE_BOOLEAN)
            && strtolower((string) ($payload['state'] ?? '')) === 'paid';
        $paidAmountSen = isset($payload['paid_amount']) ? (int) $payload['paid_amount'] : null;

        return ['verified' => true, 'paid' => $paid, 'reference' => $billId, 'paid_amount_sen' => $paidAmountSen];
    }

    /**
     * @param  array<string, mixed>  $creds
     * @return array{reference: string, payment_url: string}
     */
    private function createToyyibPayBill(
        ServisLokaBusiness $business,
        ServisLokaBooking $booking,
        array $creds,
        int $amountSen,
        string $returnUrl,
        string $callbackUrl,
    ): array {
        $secretKey = trim((string) ($creds['user_secret_key'] ?? ''));
        $categoryCode = trim((string) ($creds['category_code'] ?? ''));
        if ($secretKey === '' || $categoryCode === '') {
            throw new RuntimeException('Kunci API ToyyibPay belum lengkap.');
        }

        $base = rtrim((string) config(
            $business->payment_sandbox ? 'commerce.toyyibpay.sandbox_base' : 'commerce.toyyibpay.live_base',
            'https://dev.toyyibpay.com',
        ), '/');

        $response = Http::asForm()
            ->timeout(20)
            ->post("{$base}/index.php/api/createBill", [
                'userSecretKey' => $secretKey,
                'categoryCode' => $categoryCode,
                'billName' => mb_substr("Servis {$booking->booking_number}", 0, 30),
                'billDescription' => mb_substr("Bayaran tempahan {$booking->booking_number} - {$business->business_name}", 0, 100),
                'billPriceSetting' => 1,
                'billPayorInfo' => 1,
                'billAmount' => $amountSen,
                'billReturnUrl' => $returnUrl,
                'billCallbackUrl' => $callbackUrl,
                'billExternalReferenceNo' => $booking->booking_number,
                'billTo' => mb_substr($booking->customer_name, 0, 80),
                'billEmail' => $booking->customer_email ?: 'pelanggan@gosme.my',
                'billPhone' => preg_replace('/\D+/', '', $booking->customer_phone) ?: '0123456789',
            ]);

        if (! $response->ok()) {
            throw new RuntimeException('Gagal mencipta bil ToyyibPay.');
        }

        $data = $response->json();
        $billCode = is_array($data) && isset($data[0]['BillCode']) ? trim((string) $data[0]['BillCode']) : '';
        if ($billCode === '') {
            throw new RuntimeException('ToyyibPay tidak memulangkan kod bil yang sah.');
        }

        return [
            'reference' => $billCode,
            'payment_url' => "{$base}/{$billCode}",
        ];
    }

    /**
     * @param  array<string, mixed>  $creds
     * @return array{reference: string, payment_url: string}
     */
    private function createBillplzBill(
        ServisLokaBusiness $business,
        ServisLokaBooking $booking,
        array $creds,
        int $amountSen,
        string $returnUrl,
        string $callbackUrl,
    ): array {
        $apiKey = trim((string) ($creds['api_key'] ?? ''));
        $collectionId = trim((string) ($creds['collection_id'] ?? ''));
        if ($apiKey === '' || $collectionId === '') {
            throw new RuntimeException('Kunci API Billplz belum lengkap.');
        }

        $base = rtrim((string) config(
            $business->payment_sandbox ? 'commerce.billplz.sandbox_base' : 'commerce.billplz.live_base',
            'https://www.billplz-sandbox.com/api/v3',
        ), '/');

        $response = Http::withBasicAuth($apiKey, '')
            ->asJson()
            ->timeout(20)
            ->post("{$base}/bills", [
                'collection_id' => $collectionId,
                'email' => $booking->customer_email ?: 'pelanggan@gosme.my',
                'mobile' => preg_replace('/\D+/', '', $booking->customer_phone) ?: null,
                'name' => mb_substr($booking->customer_name, 0, 120),
                'amount' => $amountSen,
                'callback_url' => $callbackUrl,
                'redirect_url' => $returnUrl,
                'reference_1_label' => 'No. Rujukan',
                'reference_1' => $booking->booking_number,
                'description' => mb_substr("Servis {$booking->booking_number} - {$business->business_name}", 0, 200),
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('Gagal mencipta bil Billplz.');
        }

        $data = $response->json();
        $id = trim((string) ($data['id'] ?? ''));
        $url = trim((string) ($data['url'] ?? ''));
        if ($id === '' || $url === '') {
            throw new RuntimeException('Billplz tidak memulangkan pautan pembayaran yang sah.');
        }

        return [
            'reference' => $id,
            'payment_url' => $url,
        ];
    }
}
