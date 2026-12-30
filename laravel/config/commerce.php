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

    'included_suite_slots_by_plan' => [
        'pro' => 1,
        'professional' => 1,
        'elite' => 5,
        'business' => 5,
    ],

    'suite_slot_addon' => [
        'monthly_myr' => 29.00,
        'yearly_myr' => 240.00,
        'currency' => 'MYR',
        'max_quantity_per_order' => 10,
    ],

    'suite_template_prefixes' => [
        'kedai-moden',
        'sajian-moden',
        'stayloka',
        'servisloka',
        'autopro',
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
            'name' => 'StayLoka — Tempahan Homestay & Chalet',
            'summary' => 'Kalendar ketersediaan setiap unit, harga hari biasa/hujung minggu/musim, anti-double-booking, deposit FPX % & WhatsApp Google Maps.',
            'status' => 'active',
        ],
        [
            'key' => 'servisloka',
            'name' => 'ServisLoka — Aircond & Pembaikan',
            'summary' => 'Katalog servis aircond, slot masa dengan kawalan kapasiti, mod pengesahan hibrid, sebut harga pembaikan, pautan tracking & WhatsApp Pilihan 3 + BYO Fonnte.',
            'status' => 'active',
        ],
        [
            'key' => 'autopro',
            'name' => 'AutoPro Garage — Bengkel & Pembaikan Kereta',
            'summary' => 'Profil pelbagai kenderaan, pengurusan mekanik & work bay, sebut harga berversi (upah/alat ganti), carian plat PDPA-safe & WhatsApp hibrid + templat boleh ubah.',
            'status' => 'active',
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
