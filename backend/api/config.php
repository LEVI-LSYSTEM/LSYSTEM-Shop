<?php
// ============================================
// config.php — Настройки LSYSTEM Shop
// ============================================

return [

    // ============================================
    // САЙТ
    // ============================================
    'site' => [
        'name'        => 'LSYSTEM',
        'url'         => 'http://localhost:8000',
        'admin_email' => 'sheslev2009@yandex.ru',
        'from_email'  => 'noreply@lsystem.ru',
        'from_name'   => 'LSYSTEM',
    ],

    // ============================================
    // БАЗА ДАННЫХ
    // ============================================
    'db' => [
        'path' => __DIR__ . '/../data/lsystem.db',
    ],

    // ============================================
    // КАТАЛОГ (data.json)
    // ============================================
    'catalog' => [
        'path' => __DIR__ . '/../data/data.json',
    ],

    // ============================================
    // ПОЧТА
    // ============================================
    'mail' => [
        'transport' => 'file',
        'smtp' => [
            'host'     => 'smtp.yandex.ru',
            'port'     => 465,
            'secure'   => 'ssl',
            'username' => 'noreply@lsystem.ru',
            'password' => '',
        ],
    ],

    // ============================================
    // АВТОРИЗАЦИЯ (покупатели)
    // ============================================
    'auth' => [
        'token_ttl_minutes' => 15,
        'session_ttl_days'  => 30,
        'cookie_name'       => 'lsystem_session',
        'cookie_secure'     => false,
        'cookie_samesite'   => 'Lax',
    ],

    // ============================================
    // RATE LIMIT
    // ============================================
    'rate_limit' => [
        'login_per_email' => ['max' => 3,  'window_minutes' => 15],
        'login_per_ip'    => ['max' => 10, 'window_minutes' => 15],
        'order_per_ip'    => ['max' => 20, 'window_minutes' => 60],
    ],

    // ============================================
    // АДМИНКА
    // ============================================
    'admin' => [
        'emails' => [
            'sheslev2009@yandex.ru',
        ],
        'password_hash' => '$2y$12$Rsd.oIOM/EMI29dmA4KZM.PqHHr2epr4hWwrj68qtPw1d1oslmGrK',
        'cookie_name'   => 'lsystem_admin',
        'session_days'  => 14,
    ],

    // ============================================
    // CDN
    // ============================================
    'cdn' => [
        'prefix'             => '',
        'cloudflare_token'   => '',
        'cloudflare_zone_id' => '',
    ],

    // ============================================
    // РЕЖИМ
    // ============================================
    'debug' => true,
];