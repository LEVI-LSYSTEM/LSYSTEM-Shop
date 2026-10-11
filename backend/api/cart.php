<?php
// ============================================
// cart.php — Корзина LSYSTEM (только для авторизованных)
// ============================================

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

$action = $_GET['action'] ?? '';

match ($action) {
    'list'   => cart_list(),
    'add'    => cart_add(),
    'setQty' => cart_set_qty(),
    'remove' => cart_remove(),
    'clear'  => cart_clear(),
    default  => json_error('unknown_action', 404),
};

function cart_list(): void
{
    $user  = require_auth();
    $items = cart_get_items((int)$user['id']);

    json_ok([
        'items'    => $items,
        'count'    => array_sum(array_column($items, 'qty')),
        'subtotal' => calculate_subtotal($items),
    ]);
}

function cart_add(): void
{
    require_method('POST');
    require_csrf();
    $user = require_auth();
    $body = read_json_body();

    $id  = input_string($body, 'id');
    $qty = (int)($body['qty'] ?? 1);
    if ($id === '') json_error('missing_id', 400);
    if ($qty < 1)   $qty = 1;
    if ($qty > 99)  $qty = 99;

    $pdo = db();
    $pdo->prepare(
        'INSERT INTO cart_items (user_id, product_id, qty, added_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id, product_id) DO UPDATE SET
            qty = MIN(cart_items.qty + excluded.qty, 99)'
    )->execute([$user['id'], $id, $qty, now_sql()]);

    cart_list();
}

function cart_set_qty(): void
{
    require_method('POST');
    require_csrf();
    $user = require_auth();
    $body = read_json_body();

    $id  = input_string($body, 'id');
    $qty = (int)($body['qty'] ?? 1);
    if ($id === '') json_error('missing_id', 400);

    $pdo = db();
    if ($qty <= 0) {
        $pdo->prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?')
            ->execute([$user['id'], $id]);
    } else {
        if ($qty > 99) $qty = 99;
        $pdo->prepare(
            'INSERT INTO cart_items (user_id, product_id, qty, added_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(user_id, product_id) DO UPDATE SET qty = excluded.qty'
        )->execute([$user['id'], $id, $qty, now_sql()]);
    }
    cart_list();
}

function cart_remove(): void
{
    require_method('POST');
    require_csrf();
    $user = require_auth();
    $body = read_json_body();
    $id   = input_string($body, 'id');
    if ($id === '') json_error('missing_id', 400);

    db()->prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?')
        ->execute([$user['id'], $id]);
    cart_list();
}

function cart_clear(): void
{
    require_method('POST');
    require_csrf();
    $user = require_auth();

    db()->prepare('DELETE FROM cart_items WHERE user_id = ?')->execute([$user['id']]);
    cart_list();
}

function cart_get_items(int $userId): array
{
    $stmt = db()->prepare(
        'SELECT product_id AS id, qty FROM cart_items WHERE user_id = ? ORDER BY added_at DESC'
    );
    $stmt->execute([$userId]);
    return array_map(
        fn($r) => ['id' => (string)$r['id'], 'qty' => (int)$r['qty']],
        $stmt->fetchAll()
    );
}