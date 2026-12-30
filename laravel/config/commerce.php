<?php

return [
    'enabled' => (bool) env('COMMERCE_ENABLED', true),

    'allowed_plans' => ['pro', 'professional', 'elite', 'business'],

    'max_products_by_plan' => [
        'pro' => 300,
        'professional' => 300,
        'elite' => 5000,
        'business' => 5000,
    ],

    'default_currency' => 'MYR',

    'toyyibpay' => [
        'sandbox_base' => 'https://dev.toyyibpay.com',
        'live_base' => 'https://toyyibpay.com',
    ],

    'billplz' => [
        'sandbox_base' => 'https://www.billplz-sandbox.com/api/v3',
        'live_base' => 'https://www.billplz.com/api/v3',
    ],

    'modules' => [
        [
            'key' => 'ecommerce',
            'name' => 'E-Commerce & Kedai Online',
            'summary' => 'Katalog produk, troli, pembayaran FPX (ToyyibPay/Billplz) & WhatsApp, shipping Malaysia, kupon, pesanan & CRM.',
            'status' => 'active',
        ],
        [
            'key' => 'booking',
            'name' => 'Sistem Tempahan & Janji Temu',
            'summary' => 'Kalendar tempahan slot masa untuk klinik, salon, bengkel, homestay & servis.',
            'status' => 'coming_soon',
        ],
        [
            'key' => 'digital_lms',
            'name' => 'Produk Digital & Akademi',
            'summary' => 'Jual e-book, tiket webinar & kelas online dengan akses automatik.',
            'status' => 'coming_soon',
        ],
        [
            'key' => 'custom_ops',
            'name' => 'Pilihan Modul Tambahan',
            'summary' => 'Modul perniagaan tambahan (invois, inventori lanjutan, ejen/affiliate) yang akan ditentukan.',
            'status' => 'planned',
        ],
    ],
];
