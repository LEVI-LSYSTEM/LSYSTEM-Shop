<?php
// ============================================
// orders.php — Заказы LSYSTEM
// ============================================

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/mail.php';

// ============================================
// ДОПУСТИМЫЕ СТАТУСЫ И СПОСОБЫ ДОСТАВКИ
// ============================================

define('ORDER_STATUSES', ['Сборка', 'В пути', 'Можно получать', 'Получен', 'Отменён']);
define('DELIVERY_METHODS', ['courier', 'ozon', 'yandex', 'post', 'pickup']);

// ============================================
// РОУТИНГ
// ============================================

$action = $_GET['action'] ?? '';

match ($action) {
    'create'        => order_create(),
    'list'          => order_list(),
    'get'           => order_get(),
    'update-status' => order_update_status(),
    default         => json_error('unknown_action', 404),
};

// ============================================
// POST ?action=create
// ============================================

function order_create(): void
{
    require_method('POST');

    $body = read_json_body();

    // --------------------------------------------------
    // Rate limit по IP (гость может не иметь CSRF)
    // --------------------------------------------------
    $rl = config('rate_limit');
    $ip = client_ip();
    if (!rate_limit_check('order_ip', $ip, $rl['order_per_ip']['max'], $rl['order_per_ip']['window_minutes'])) {
        json_error('too_many_requests', 429);
    }

    // --------------------------------------------------
    // Авторизация — опциональна
    // --------------------------------------------------
    $user = current_user();
    if ($user) {
        require_csrf();
    }

    // --------------------------------------------------
    // Валидация customer
    // --------------------------------------------------
    $customer = $body['customer'] ?? [];
    if (!is_array($customer)) json_error('invalid_customer', 400);

    $name  = input_string($customer, 'name');
    $phone = input_string($customer, 'phone');
    $email = normalize_email(input_string($customer, 'email'));

    if ($name === '' || mb_strlen($name) < 2 || mb_strlen($name) > 100) {
        json_error('invalid_name', 400);
    }
    if (!validate_phone($phone)) json_error('invalid_phone', 400);
    if (!validate_email($email)) json_error('invalid_email', 400);

    $customerClean = [
        'name'  => $name,
        'phone' => normalize_phone($phone),
        'email' => $email,
    ];

    // --------------------------------------------------
    // Валидация delivery
    // --------------------------------------------------
    $delivery = $body['delivery'] ?? [];
    if (!is_array($delivery)) json_error('invalid_delivery', 400);

    $method = input_string($delivery, 'method');
    if (!in_array($method, DELIVERY_METHODS, true)) {
        json_error('invalid_delivery_method', 400);
    }

    $deliveryClean = ['method' => $method];

    switch ($method) {
        case 'courier':
            $address = input_string($delivery, 'address');
            if ($address === '') json_error('invalid_delivery', 400);
            $deliveryClean['address'] = $address;
            break;

        case 'ozon':
            $city = input_string($delivery, 'city');
            $pvz  = input_string($delivery, 'pvz');
            if ($city === '' || $pvz === '') json_error('invalid_delivery', 400);
            $deliveryClean += ['city' => $city, 'pvz' => $pvz];
            break;

        case 'yandex':
            $city    = input_string($delivery, 'city');
            $address = input_string($delivery, 'address');
            $pvz     = input_string($delivery, 'pvz');
            if ($city === '') json_error('invalid_delivery', 400);
            if ($address === '' && $pvz === '') json_error('invalid_delivery', 400);
            $deliveryClean += ['city' => $city];
            if ($address !== '') $deliveryClean['address'] = $address;
            if ($pvz !== '')     $deliveryClean['pvz'] = $pvz;
            break;

        case 'post':
            $postal  = input_string($delivery, 'postalCode');
            $city    = input_string($delivery, 'city');
            $address = input_string($delivery, 'address');
            if ($postal === '' || $city === '' || $address === '') {
                json_error('invalid_delivery', 400);
            }
            $deliveryClean += ['postalCode' => $postal, 'city' => $city, 'address' => $address];
            break;

        case 'pickup':
            $point = input_string($delivery, 'point');
            if ($point !== '') $deliveryClean['point'] = $point;
            break;
    }

    // --------------------------------------------------
    // Валидация items
    // --------------------------------------------------
    $rawItems = $body['items'] ?? [];
    if (!is_array($rawItems) || empty($rawItems)) json_error('empty_cart', 400);

    $products = get_products_map();
    $itemsClean = [];

    foreach ($rawItems as $raw) {
        if (!is_array($raw)) continue;
        $id  = (string)($raw['id'] ?? '');
        $qty = (int)($raw['qty'] ?? 0);
        if ($id === '' || $qty < 1 || $qty > 99) continue;
        if (!isset($products[$id])) continue;

        $p = $products[$id];
        $itemsClean[] = [
            'id'    => $id,
            'sku'   => (string)($p['sku'] ?? ''),
            'title' => (string)($p['title'] ?? ''),
            'price' => (int)($p['price'] ?? 0),
            'qty'   => $qty,
            'sum'   => (int)($p['price'] ?? 0) * $qty,
        ];
    }

    if (empty($itemsClean)) json_error('no_valid_items', 400);

    $subtotal = array_sum(array_column($itemsClean, 'sum'));

    // --------------------------------------------------
    // Промокод (опционально)
    // --------------------------------------------------
    $promoCode    = strtoupper(trim((string)($body['promocode'] ?? '')));
    $discount     = 0;
    $promoApplied = null;

    if ($promoCode !== '') {
        $pdo = db();
        $stmt = $pdo->prepare('SELECT * FROM promocodes WHERE code = ?');
        $stmt->execute([$promoCode]);
        $promo = $stmt->fetch();

        if ($promo) {
            $now          = now_sql();
            $isActive     = (int)$promo['is_active'] === 1;
            $notExpired   = $promo['expires_at'] === null || $promo['expires_at'] >= $now;
            $notExhausted = $promo['max_uses'] === null
                || (int)$promo['used_count'] < (int)$promo['max_uses'];
            $meetsMin     = $subtotal >= (int)$promo['min_total'];

            if ($isActive && $notExpired && $notExhausted && $meetsMin) {
                $discount = calculate_promo_discount($promo, $subtotal);
                if ($discount > 0) {
                    $promoApplied = [
                        'code'     => $promo['code'],
                        'type'     => $promo['type'],
                        'value'    => (int)$promo['value'],
                        'discount' => $discount,
                    ];
                }
            }
        }
    }

    $total = max(0, $subtotal - $discount);

    $comment = input_string($body, 'comment');
    if (mb_strlen($comment) > 1000) $comment = mb_substr($comment, 0, 1000);

    // --------------------------------------------------
    // Сохранение
    // --------------------------------------------------
    $orderId = generate_order_id();
    $now     = now_sql();

    $pdo = db();
    $pdo->prepare(
        'INSERT INTO orders
         (id, user_id, email, customer_json, delivery_json, items_json,
          subtotal, discount, total, status, comment, promocode_json,
          created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $orderId,
        $user['id'] ?? null,
        $email,
        json_encode($customerClean, JSON_UNESCAPED_UNICODE),
        json_encode($deliveryClean, JSON_UNESCAPED_UNICODE),
        json_encode($itemsClean, JSON_UNESCAPED_UNICODE),
        $subtotal,
        $discount,
        $total,
        'Сборка',
        $comment ?: null,
        $promoApplied ? json_encode($promoApplied, JSON_UNESCAPED_UNICODE) : null,
        $now,
        $now,
    ]);

    // Инкремент used_count, если промокод реально применён
    if ($promoApplied !== null) {
        $pdo->prepare('UPDATE promocodes SET used_count = used_count + 1, updated_at = ? WHERE code = ?')
            ->execute([$now, $promoApplied['code']]);
    }

    log_info("orders/create: {$orderId} user=" . ($user['id'] ?? 'guest')
        . " subtotal={$subtotal} discount={$discount} total={$total}");

    if ($user) {
        $pdo->prepare('DELETE FROM cart_items WHERE user_id = ?')->execute([$user['id']]);
    }

    // --------------------------------------------------
    // Письма
    // --------------------------------------------------
    $site  = config('site');
    $stmt  = $pdo->prepare("SELECT * FROM orders WHERE id = ?");
    $stmt->execute([$orderId]);
    $order = order_row_to_array($stmt->fetch());

    // 1. Покупателю
    try {
        $html = render_template('order-customer', [
            'order'    => $order,
            'siteName' => $site['name'],
            'siteUrl'  => $site['url'],
        ]);
        $text = order_customer_text($order, $site);
        send_mail($email, "Заказ {$orderId} принят — {$site['name']}", $html, $text);
    } catch (Throwable $e) {
        log_error("orders/create: письмо покупателю не ушло: {$e->getMessage()}");
    }

    // 2. Админу
    if (!empty($site['admin_email'])) {
        try {
            $html = render_template('order-admin', [
                'order'    => $order,
                'siteName' => $site['name'],
                'siteUrl'  => $site['url'],
            ]);
            $text = order_admin_text($order, $site);
            send_mail($site['admin_email'], "Новый заказ {$orderId}", $html, $text);
        } catch (Throwable $e) {
            log_error("orders/create: письмо админу не ушло: {$e->getMessage()}");
        }
    }

    json_ok([
        'order' => [
            'id'       => $orderId,
            'subtotal' => $subtotal,
            'discount' => $discount,
            'total'    => $total,
            'status'   => 'Сборка',
            'promocode' => $promoApplied,
        ],
    ]);
}

// ============================================
// GET ?action=list
// ============================================

function order_list(): void
{
    $user = require_auth();
    $pdo  = db();

    $stmt = $pdo->prepare(
        'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100'
    );
    $stmt->execute([$user['id']]);

    $rows = array_map('order_row_to_array', $stmt->fetchAll());
    json_ok(['orders' => $rows]);
}

// ============================================
// GET ?action=get&id=...&email=...
// ============================================

function order_get(): void
{
    $id = trim($_GET['id'] ?? '');
    if ($id === '') json_error('missing_id', 400);

    $pdo = db();
    $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();

    if (!$row) json_error('not_found', 404);

    $user = current_user();
    if ($user) {
        if ((int)$row['user_id'] !== (int)$user['id']) json_error('not_found', 404);
    } else {
        $email = normalize_email($_GET['email'] ?? '');
        if ($email === '' || $email !== $row['email']) json_error('not_found', 404);
    }

    json_ok(['order' => order_row_to_array($row)]);
}

// ============================================
// POST ?action=update-status — только админ
// ============================================

function order_update_status(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body   = read_json_body();
    $id     = input_string($body, 'id');
    $status = input_string($body, 'status');

    if ($id === '') json_error('missing_id', 400);
    if (!in_array($status, ORDER_STATUSES, true)) json_error('invalid_status', 400);

    $pdo = db();
    $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) json_error('not_found', 404);

    $oldStatus = $row['status'];
    if ($oldStatus === $status) {
        json_ok(['order' => order_row_to_array($row), 'changed' => false]);
    }

    $pdo->prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?')
        ->execute([$status, now_sql(), $id]);

    $row['status']     = $status;
    $row['updated_at'] = now_sql();
    $order = order_row_to_array($row);

    log_info("orders/update-status: {$id} {$oldStatus} → {$status}");

    $site = config('site');
    try {
        if ($status === 'В пути') {
            $html = render_template('order-shipped', [
                'order' => $order, 'siteName' => $site['name'], 'siteUrl' => $site['url'],
            ]);
            $text = "Ваш заказ {$id} отправлен.\n\nСледить: {$site['url']}/pages/account.html\n";
            send_mail($order['email'], "Заказ {$id} в пути — {$site['name']}", $html, $text);
        } elseif ($status === 'Получен') {
            $html = render_template('order-delivered', [
                'order' => $order, 'siteName' => $site['name'], 'siteUrl' => $site['url'],
            ]);
            $text = "Заказ {$id} доставлен. Спасибо!\n";
            send_mail($order['email'], "Заказ {$id} доставлен — {$site['name']}", $html, $text);
        }
    } catch (Throwable $e) {
        log_error("orders/update-status: письмо не ушло: {$e->getMessage()}");
    }

    json_ok(['order' => $order, 'changed' => true]);
}

// ============================================
// ХЕЛПЕРЫ
// ============================================

function order_row_to_array(array $row): array
{
    return [
        'id'         => (string)$row['id'],
        'userId'     => $row['user_id'] !== null ? (int)$row['user_id'] : null,
        'email'      => (string)$row['email'],
        'customer'   => json_decode($row['customer_json'], true) ?: [],
        'delivery'   => json_decode($row['delivery_json'], true) ?: [],
        'items'      => json_decode($row['items_json'],    true) ?: [],
        'subtotal'   => (int)$row['subtotal'],
        'discount'   => (int)($row['discount'] ?? 0),
        'total'      => (int)$row['total'],
        'status'     => (string)$row['status'],
        'comment'    => $row['comment'] ?: '',
        'promocode'  => !empty($row['promocode_json'])
            ? json_decode($row['promocode_json'], true) : null,
        'createdAt'  => (string)$row['created_at'],
        'updatedAt'  => (string)$row['updated_at'],
    ];
}

function order_customer_text(array $o, array $site): string
{
    $lines = [
        "Спасибо за заказ в {$site['name']}!",
        "",
        "Номер заказа: {$o['id']}",
        "Сумма: " . number_format($o['total'], 0, '.', ' ') . " ₽",
    ];

    if (!empty($o['discount']) && $o['discount'] > 0) {
        $lines[] = "Скидка: -" . number_format($o['discount'], 0, '.', ' ') . " ₽";
    }
    if (!empty($o['promocode']['code'])) {
        $lines[] = "Промокод: {$o['promocode']['code']}";
    }

    $lines[] = "Статус: {$o['status']}";
    $lines[] = "";
    $lines[] = "Состав заказа:";

    foreach ($o['items'] as $it) {
        $lines[] = sprintf("  • %s × %d = %s ₽",
            $it['title'], $it['qty'],
            number_format($it['sum'], 0, '.', ' '));
    }
    $lines[] = "";
    $lines[] = "Отследить заказ: {$site['url']}/pages/account.html";
    return implode("\n", $lines);
}

function order_admin_text(array $o, array $site): string
{
    $d = $o['delivery'];
    $method = match ($d['method'] ?? '') {
        'courier' => 'Курьер',
        'ozon'    => 'Ozon',
        'yandex'  => 'Яндекс Доставка',
        'post'    => 'Почта России',
        'pickup'  => 'Самовывоз',
        default   => $d['method'] ?? '—',
    };
    $lines = [
        "Новый заказ {$o['id']}",
        "",
        "Сумма: " . number_format($o['total'], 0, '.', ' ') . " ₽",
    ];

    if (!empty($o['discount']) && $o['discount'] > 0) {
        $lines[] = "Скидка: -" . number_format($o['discount'], 0, '.', ' ') . " ₽";
    }
    if (!empty($o['promocode']['code'])) {
        $lines[] = "Промокод: {$o['promocode']['code']}";
    }

    $lines[] = "Способ доставки: {$method}";
    $lines[] = "";
    $lines[] = "Покупатель:";
    $lines[] = "  Имя:     {$o['customer']['name']}";
    $lines[] = "  Телефон: {$o['customer']['phone']}";
    $lines[] = "  Email:   {$o['customer']['email']}";
    $lines[] = "";
    $lines[] = "Доставка:";

    foreach ($d as $k => $v) {
        if ($k === 'method') continue;
        $lines[] = "  {$k}: {$v}";
    }
    $lines[] = "";
    $lines[] = "Состав:";
    foreach ($o['items'] as $it) {
        $lines[] = sprintf("  • %s × %d", $it['title'], $it['qty']);
    }
    return implode("\n", $lines);
}

/**
 * Скидка по промокоду. Считаем чисто, без побочных эффектов.
 */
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