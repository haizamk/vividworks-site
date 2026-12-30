<?php

namespace App\Services\Commerce;

use App\Models\Commerce\CommerceOrder;
use App\Models\Commerce\CommerceStore;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class CommercePaymentGatewayService
{
    /**
     * @return array{reference: string, payment_url: string}
     */
    public function createPayment(
        CommerceStore $store,
        CommerceOrder $order,
        string $returnUrl,
        string $callbackUrl,
    ): array {
        $provider = strtolower(trim((string) $store->payment_provider));
        $creds = is_array($store->payment_credentials_encrypted) ? $store->payment_credentials_encrypted : [];

        if ($provider === 'toyyibpay') {
            return $this->createToyyibPayBill($store, $order, $creds, $returnUrl, $callbackUrl);
        }

        if ($provider === 'billplz') {
            return $this->createBillplzBill($store, $order, $creds, $returnUrl, $callbackUrl);
        }

        throw new RuntimeException('Gerbang pembayaran online belum dikonfigurasi.');
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{verified: bool, paid: bool, reference: ?string, order_number: ?string}
     */
    public function verifyToyyibPayCallback(CommerceStore $store, array $payload): array
    {
        $billCode = trim((string) ($payload['billcode'] ?? $payload['billCode'] ?? ''));
        $orderNo = trim((string) ($payload['order_id'] ?? $payload['billExternalReferenceNo'] ?? ''));
        if ($billCode === '') {
            return ['verified' => false, 'paid' => false, 'reference' => null, 'order_number' => null];
        }

        $base = rtrim((string) config(
            $store->payment_sandbox ? 'commerce.toyyibpay.sandbox_base' : 'commerce.toyyibpay.live_base',
            'https://dev.toyyibpay.com',
        ), '/');

        // Confirm directly server-to-server with ToyyibPay instead of trusting callback params.
        $response = Http::asForm()
            ->timeout(15)
            ->post("{$base}/index.php/api/getBillTransactions", [
                'billCode' => $billCode,
            ]);

        if (! $response->ok()) {
            return ['verified' => false, 'paid' => false, 'reference' => $billCode, 'order_number' => $orderNo ?: null];
        }

        $rows = $response->json();
        $first = is_array($rows) && isset($rows[0]) && is_array($rows[0]) ? $rows[0] : [];
        $txStatus = (string) ($first['billpaymentStatus'] ?? '');
        $extRef = trim((string) ($first['billExternalReferenceNo'] ?? $orderNo));

        return [
            'verified' => true,
            'paid' => $txStatus === '1',
            'reference' => $billCode,
            'order_number' => $extRef !== '' ? $extRef : null,
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{verified: bool, paid: bool, reference: ?string}
     */
    public function verifyBillplzCallback(CommerceStore $store, array $payload): array
    {
        $creds = is_array($store->payment_credentials_encrypted) ? $store->payment_credentials_encrypted : [];
        $xSigKey = trim((string) ($creds['x_signature_key'] ?? ''));
        $receivedSig = trim((string) ($payload['x_signature'] ?? ''));
        $billId = trim((string) ($payload['id'] ?? ''));

        if ($xSigKey === '' || $receivedSig === '' || $billId === '') {
            return ['verified' => false, 'paid' => false, 'reference' => $billId ?: null];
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
            return ['verified' => false, 'paid' => false, 'reference' => $billId];
        }

        $paid = filter_var($payload['paid'] ?? false, FILTER_VALIDATE_BOOLEAN)
            && strtolower((string) ($payload['state'] ?? '')) === 'paid';

        return ['verified' => true, 'paid' => $paid, 'reference' => $billId];
    }

    /**
     * @param  array<string, mixed>  $creds
     * @return array{reference: string, payment_url: string}
     */
    private function createToyyibPayBill(
        CommerceStore $store,
        CommerceOrder $order,
        array $creds,
        string $returnUrl,
        string $callbackUrl,
    ): array {
        $secretKey = trim((string) ($creds['user_secret_key'] ?? ''));
        $categoryCode = trim((string) ($creds['category_code'] ?? ''));
        if ($secretKey === '' || $categoryCode === '') {
            throw new RuntimeException('Kunci API ToyyibPay belum lengkap.');
        }

        $base = rtrim((string) config(
            $store->payment_sandbox ? 'commerce.toyyibpay.sandbox_base' : 'commerce.toyyibpay.live_base',
            'https://dev.toyyibpay.com',
        ), '/');

        $response = Http::asForm()
            ->timeout(20)
            ->post("{$base}/index.php/api/createBill", [
                'userSecretKey' => $secretKey,
                'categoryCode' => $categoryCode,
                'billName' => mb_substr("Pesanan {$order->order_number}", 0, 30),
                'billDescription' => mb_substr("Pembayaran pesanan {$order->order_number} di {$store->store_name}", 0, 100),
                'billPriceSetting' => 1,
                'billPayorInfo' => 1,
                'billAmount' => (int) $order->total_sen,
                'billReturnUrl' => $returnUrl,
                'billCallbackUrl' => $callbackUrl,
                'billExternalReferenceNo' => $order->order_number,
                'billTo' => mb_substr($order->customer_name, 0, 80),
                'billEmail' => $order->customer_email ?: 'pelanggan@gosme.my',
                'billPhone' => preg_replace('/\D+/', '', $order->customer_phone) ?: '0123456789',
            ]);

        if (! $response->ok()) {
            throw new RuntimeException('Gagal mencipta bil ToyyibPay. Sila semak kunci API anda.');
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
        CommerceStore $store,
        CommerceOrder $order,
        array $creds,
        string $returnUrl,
        string $callbackUrl,
    ): array {
        $apiKey = trim((string) ($creds['api_key'] ?? ''));
        $collectionId = trim((string) ($creds['collection_id'] ?? ''));
        if ($apiKey === '' || $collectionId === '') {
            throw new RuntimeException('Kunci API Billplz belum lengkap.');
        }

        $base = rtrim((string) config(
            $store->payment_sandbox ? 'commerce.billplz.sandbox_base' : 'commerce.billplz.live_base',
            'https://www.billplz-sandbox.com/api/v3',
        ), '/');

        $response = Http::withBasicAuth($apiKey, '')
            ->asJson()
            ->timeout(20)
            ->post("{$base}/bills", [
                'collection_id' => $collectionId,
                'email' => $order->customer_email ?: 'pelanggan@gosme.my',
                'mobile' => preg_replace('/\D+/', '', $order->customer_phone) ?: null,
                'name' => mb_substr($order->customer_name, 0, 120),
                'amount' => (int) $order->total_sen,
                'callback_url' => $callbackUrl,
                'redirect_url' => $returnUrl,
                'reference_1_label' => 'No. Pesanan',
                'reference_1' => $order->order_number,
                'description' => mb_substr("Pesanan {$order->order_number} - {$store->store_name}", 0, 200),
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('Gagal mencipta bil Billplz. Sila semak kunci API anda.');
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
