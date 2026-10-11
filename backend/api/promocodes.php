<?php
// ============================================
// promocodes.php — Публичный API промокодов
//
//   POST /api/promocodes.php?action=validate  { code, subtotal }
// ============================================

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

$action = $_GET['action'] ?? '';

match ($action) {
    'validate' => promo_validate(),
    default    => json_error('unknown_action', 404),
};

// ============================================
// POST ?action=validate
// ============================================

function promo_validate(): void
{
    require_method('POST');

    $body     = read_json_body();
    $code     = strtoupper(trim((string)($body['code'] ?? '')));
    $subtotal = (int)($body['subtotal'] ?? 0);

    if ($code === '') json_error('missing_code', 400);
    if (strlen($code) > 50) json_error('invalid_code', 400);

    $pdo = db();
    $stmt = $pdo->prepare('SELECT * FROM promocodes WHERE code = ?');
    $stmt->execute([$code]);
    $promo = $stmt->fetch();

    if (!$promo)                   json_error('not_found', 404);
    if (!(int)$promo['is_active']) json_error('inactive', 400);

    if ($promo['expires_at'] !== null && $promo['expires_at'] < now_sql()) {
        json_error('expired', 400);
    }

    if ($promo['max_uses'] !== null && (int)$promo['used_count'] >= (int)$promo['max_uses']) {
        json_error('exhausted', 400);
    }

    if ($subtotal > 0 && $subtotal < (int)$promo['min_total']) {
        json_error('min_total', 400, ['min_total' => (int)$promo['min_total']]);
    }

    $discount = calculate_promo_discount($promo, $subtotal);

    json_ok([
        'promocode' => [
            'code'     => $promo['code'],
            'type'     => $promo['type'],
            'value'    => (int)$promo['value'],
            'discount' => $discount,
        ],
    ]);
}

// ============================================
// ХЕЛПЕР
// ============================================

function calculate_promo_discount(array $promo, int $subtotal): int
{
    $type  = (string)$promo['type'];
    $value = (int)$promo['value'];

    if ($type === 'percent') {
        $discount = (int)floor($subtotal * $value / 100);
    } elseif ($type === 'fixed') {
        $discount = $value;
    } else {
        $discount = 0;
    }

    if ($discount > $subtotal) $discount = $subtotal;
    if ($discount < 0) $discount = 0;

    return $discount;
}