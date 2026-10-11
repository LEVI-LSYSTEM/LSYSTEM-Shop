<?php
// ============================================
// admin.php — API админки LSYSTEM
//
// Все эндпоинты требуют админской сессии.
//
// Endpoints:
//   GET  ?action=stats
//   GET  ?action=orders&status=&limit=&offset=
//   GET  ?action=orders-export&status=
//   GET  ?action=order-get&id=...
//   POST ?action=order-update-status  { id, status }
//   POST ?action=order-delete         { id }
//   GET  ?action=partners&filter=all|new|processed&limit=&offset=
//   GET  ?action=partners-export&filter=all|new|processed
//   POST ?action=partner-mark-processed { id, processed }
//   GET  ?action=promocodes
//   POST ?action=promocode-create   { code, type, value, minTotal, maxUses, expiresAt, isActive }
//   POST ?action=promocode-update   { code, type, value, minTotal, maxUses, expiresAt, isActive }
//   POST ?action=promocode-delete   { code }
// ============================================

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/mail.php';

define('ORDER_STATUSES', ['Сборка', 'В пути', 'Можно получать', 'Получен', 'Отменён']);

$action = $_GET['action'] ?? '';

match ($action) {
    'stats'                 => admin_stats(),
    'orders'                => admin_orders(),
    'orders-export'         => admin_orders_export(),
    'order-get'             => admin_order_get(),
    'order-update-status'   => admin_order_update_status(),
    'order-delete'          => admin_order_delete(),
    'partners'              => admin_partners(),
    'partners-export'       => admin_partners_export(),
    'partner-mark-processed'=> admin_partner_mark_processed(),
    'promocodes'            => admin_promocodes(),
    'promocode-create'      => admin_promocode_create(),
    'promocode-update'      => admin_promocode_update(),
    'promocode-delete'      => admin_promocode_delete(),
    default                 => json_error('unknown_action', 404),
};

// ============================================
// GET ?action=stats
// ============================================

function admin_stats(): void
{
    require_admin();
    $pdo = db();

    $today = gmdate('Y-m-d') . ' 00:00:00';
    $week  = gmdate('Y-m-d H:i:s', time() - 7 * 86400);
    $month = gmdate('Y-m-d H:i:s', time() - 30 * 86400);

    $byStatus = [];
    $rows = $pdo->query('SELECT status, COUNT(*) AS cnt FROM orders GROUP BY status')->fetchAll();
    foreach ($rows as $r) $byStatus[$r['status']] = (int)$r['cnt'];

    $catalog = catalog_read();

    $stats = [
        'ordersTotal'     => (int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
        'ordersToday'     => (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE created_at >= " . $pdo->quote($today))->fetchColumn(),
        'ordersWeek'      => (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE created_at >= " . $pdo->quote($week))->fetchColumn(),
        'ordersMonth'     => (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE created_at >= " . $pdo->quote($month))->fetchColumn(),
        'ordersCancelled' => (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE status = 'Отменён'")->fetchColumn(),
        'revenueMonth'    => (int)$pdo->query("SELECT COALESCE(SUM(total),0) FROM orders WHERE status != 'Отменён' AND created_at >= " . $pdo->quote($month))->fetchColumn(),
        'ordersByStatus'  => $byStatus,
        'usersTotal'      => (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn(),
        'partnersTotal'   => (int)$pdo->query('SELECT COUNT(*) FROM partner_requests')->fetchColumn(),
        'partnersNew'     => (int)$pdo->query('SELECT COUNT(*) FROM partner_requests WHERE processed_at IS NULL')->fetchColumn(),
        'partnersToday'   => (int)$pdo->query("SELECT COUNT(*) FROM partner_requests WHERE created_at >= " . $pdo->quote($today))->fetchColumn(),
        'promocodesTotal' => (int)$pdo->query('SELECT COUNT(*) FROM promocodes')->fetchColumn(),
        'promocodesActive'=> (int)$pdo->query('SELECT COUNT(*) FROM promocodes WHERE is_active = 1')->fetchColumn(),
        'catalogCounts'   => [
            'categories'    => count($catalog['categories']),
            'subcategories' => count($catalog['subcategories']),
            'products'      => count($catalog['products']),
            'faq'           => count($catalog['faq']),
            'social'        => count($catalog['social']),
        ],
    ];

    json_ok(['stats' => $stats]);
}

// ============================================
// GET ?action=orders
// ============================================

function admin_orders(): void
{
    require_admin();

    $status = trim($_GET['status'] ?? '');
    $limit  = max(1, min(200, (int)($_GET['limit'] ?? 50)));
    $offset = max(0, (int)($_GET['offset'] ?? 0));

    $pdo  = db();
    $sql  = 'SELECT * FROM orders WHERE 1=1';
    $args = [];

    if ($status !== '') {
        if (!in_array($status, ORDER_STATUSES, true)) json_error('invalid_status', 400);
        $sql .= ' AND status = ?';
        $args[] = $status;
    }

    $sql .= ' ORDER BY created_at DESC LIMIT ' . $limit . ' OFFSET ' . $offset;

    $stmt = $pdo->prepare($sql);
    $stmt->execute($args);
    $rows = $stmt->fetchAll();

    $orders = array_map(function ($r) {
        $items = json_decode($r['items_json'], true) ?: [];
        return [
            'id'         => (string)$r['id'],
            'email'      => (string)$r['email'],
            'customer'   => json_decode($r['customer_json'], true) ?: [],
            'delivery'   => json_decode($r['delivery_json'], true) ?: [],
            'itemsCount' => array_sum(array_column($items, 'qty')),
            'total'      => (int)$r['total'],
            'status'     => (string)$r['status'],
            'createdAt'  => (string)$r['created_at'],
            'updatedAt'  => (string)$r['updated_at'],
        ];
    }, $rows);

    json_ok([
        'orders' => $orders,
        'limit'  => $limit,
        'offset' => $offset,
    ]);
}

// ============================================
// GET ?action=orders-export&status=
// ============================================

function admin_orders_export(): void
{
    require_admin();

    $status = trim($_GET['status'] ?? '');

    $pdo  = db();
    $sql  = 'SELECT * FROM orders WHERE 1=1';
    $args = [];

    if ($status !== '') {
        if (!in_array($status, ORDER_STATUSES, true)) json_error('invalid_status', 400);
        $sql .= ' AND status = ?';
        $args[] = $status;
    }

    $sql .= ' ORDER BY created_at DESC LIMIT 10000';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($args);
    $rows = $stmt->fetchAll();

    $filename = 'orders_' . gmdate('Y-m-d_His') . '.csv';

    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="' . $filename . '"');
    header('Cache-Control: no-cache, no-store, must-revalidate');

    $out = fopen('php://output', 'w');

    fwrite($out, "\xEF\xBB\xBF");

    fputcsv($out, [
        'ID', 'Дата', 'Статус',
        'Email', 'Имя', 'Телефон',
        'Способ доставки', 'Город', 'Адрес', 'ПВЗ', 'Индекс',
        'Позиций', 'Подытог', 'Скидка', 'Промокод', 'Итого', 'Комментарий',
    ], ';');

    $deliveryLabels = [
        'courier' => 'Курьер',
        'ozon'    => 'Ozon',
        'yandex'  => 'Яндекс Доставка',
        'post'    => 'Почта России',
        'pickup'  => 'Самовывоз',
    ];

    foreach ($rows as $r) {
        $customer = json_decode($r['customer_json'], true) ?: [];
        $delivery = json_decode($r['delivery_json'], true) ?: [];
        $items    = json_decode($r['items_json'],    true) ?: [];
        $promo    = !empty($r['promocode_json']) ? json_decode($r['promocode_json'], true) : null;

        $itemsCount = array_sum(array_column($items, 'qty'));

        fputcsv($out, [
            $r['id'],
            $r['created_at'],
            $r['status'],
            $r['email'],
            $customer['name']  ?? '',
            $customer['phone'] ?? '',
            $deliveryLabels[$delivery['method'] ?? ''] ?? ($delivery['method'] ?? ''),
            $delivery['city']       ?? '',
            $delivery['address']    ?? '',
            $delivery['pvz']        ?? '',
            $delivery['postalCode'] ?? '',
            $itemsCount,
            $r['subtotal'],
            (int)($r['discount'] ?? 0),
            $promo['code'] ?? '',
            $r['total'],
            $r['comment'] ?? '',
        ], ';');
    }

    fclose($out);
    log_info('admin/orders-export: выгружено ' . count($rows) . ' заказов, status=' . ($status ?: 'all'));
    exit;
}

// ============================================
// GET ?action=order-get&id=...
// ============================================

function admin_order_get(): void
{
    require_admin();

    $id = trim($_GET['id'] ?? '');
    if ($id === '') json_error('missing_id', 400);

    $pdo = db();
    $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) json_error('not_found', 404);

    json_ok(['order' => admin_order_row($row)]);
}

// ============================================
// POST ?action=order-update-status
// ============================================

function admin_order_update_status(): void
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
        json_ok(['order' => admin_order_row($row), 'changed' => false]);
    }

    $pdo->prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?')
        ->execute([$status, now_sql(), $id]);

    $row['status']     = $status;
    $row['updated_at'] = now_sql();
    $order = admin_order_row($row);

    log_info("admin/order-update-status: {$id} {$oldStatus} → {$status}");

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
        log_error("admin/order-update-status: письмо не ушло: {$e->getMessage()}");
    }

    json_ok(['order' => $order, 'changed' => true]);
}

// ============================================
// POST ?action=order-delete
// ============================================

function admin_order_delete(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $id   = input_string($body, 'id');

    if ($id === '') json_error('missing_id', 400);

    $pdo = db();
    $stmt = $pdo->prepare('SELECT id, email, total FROM orders WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) json_error('not_found', 404);

    $pdo->prepare('DELETE FROM orders WHERE id = ?')->execute([$id]);

    log_warning("admin/order-delete: {$id} email={$row['email']} total={$row['total']}");

    json_ok(['id' => $id]);
}

// ============================================
// GET ?action=partners&filter=...
// ============================================

function admin_partners(): void
{
    require_admin();

    $filter = trim($_GET['filter'] ?? 'all');
    $limit  = max(1, min(200, (int)($_GET['limit'] ?? 50)));
    $offset = max(0, (int)($_GET['offset'] ?? 0));

    $pdo = db();

    $sql = 'SELECT * FROM partner_requests';
    if ($filter === 'new')       $sql .= ' WHERE processed_at IS NULL';
    if ($filter === 'processed') $sql .= ' WHERE processed_at IS NOT NULL';
    $sql .= ' ORDER BY created_at DESC LIMIT ' . $limit . ' OFFSET ' . $offset;

    $rows = $pdo->query($sql)->fetchAll();

    json_ok([
        'requests' => array_map(fn($r) => [
            'id'          => (int)$r['id'],
            'phone'       => (string)$r['phone'],
            'name'        => (string)($r['name'] ?? ''),
            'company'     => (string)($r['company'] ?? ''),
            'comment'     => (string)($r['comment'] ?? ''),
            'ip'          => (string)($r['ip'] ?? ''),
            'createdAt'   => (string)$r['created_at'],
            'processedAt' => $r['processed_at'] ? (string)$r['processed_at'] : null,
        ], $rows),
        'limit'  => $limit,
        'offset' => $offset,
    ]);
}

// ============================================
// GET ?action=partners-export&filter=
// ============================================

function admin_partners_export(): void
{
    require_admin();

    $filter = trim($_GET['filter'] ?? 'all');

    $pdo = db();
    $sql = 'SELECT * FROM partner_requests';

    if ($filter === 'new')       $sql .= ' WHERE processed_at IS NULL';
    if ($filter === 'processed') $sql .= ' WHERE processed_at IS NOT NULL';

    $sql .= ' ORDER BY created_at DESC LIMIT 10000';

    $rows = $pdo->query($sql)->fetchAll();

    $filename = 'partners_' . gmdate('Y-m-d_His') . '.csv';

    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="' . $filename . '"');
    header('Cache-Control: no-cache, no-store, must-revalidate');

    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");

    fputcsv($out, [
        'ID', 'Дата', 'Имя', 'Компания', 'Телефон',
        'Комментарий', 'IP', 'Обработана',
    ], ';');

    foreach ($rows as $r) {
        fputcsv($out, [
            $r['id'],
            $r['created_at'],
            $r['name']    ?? '',
            $r['company'] ?? '',
            $r['phone'],
            $r['comment'] ?? '',
            $r['ip']      ?? '',
            $r['processed_at'] ? 'Да (' . $r['processed_at'] . ')' : 'Нет',
        ], ';');
    }

    fclose($out);
    log_info('admin/partners-export: выгружено ' . count($rows) . ' заявок, filter=' . $filter);
    exit;
}

// ============================================
// POST ?action=partner-mark-processed
// ============================================

function admin_partner_mark_processed(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body      = read_json_body();
    $id        = (int)($body['id'] ?? 0);
    $processed = (bool)($body['processed'] ?? true);

    if ($id <= 0) json_error('invalid_id', 400);

    $pdo = db();
    $stmt = $pdo->prepare('SELECT id FROM partner_requests WHERE id = ?');
    $stmt->execute([$id]);
    if (!$stmt->fetchColumn()) json_error('not_found', 404);

    $pdo->prepare('UPDATE partner_requests SET processed_at = ? WHERE id = ?')
        ->execute([$processed ? now_sql() : null, $id]);

    log_info("admin/partner-mark-processed: #{$id} processed=" . ($processed ? '1' : '0'));

    json_ok(['id' => $id, 'processed' => $processed]);
}

// ============================================
// GET ?action=promocodes
// ============================================

function admin_promocodes(): void
{
    require_admin();

    $pdo = db();
    $rows = $pdo->query('SELECT * FROM promocodes ORDER BY created_at DESC LIMIT 200')->fetchAll();

    json_ok([
        'promocodes' => array_map(fn($r) => [
            'code'       => (string)$r['code'],
            'type'       => (string)$r['type'],
            'value'      => (int)$r['value'],
            'minTotal'   => (int)$r['min_total'],
            'maxUses'    => $r['max_uses'] !== null ? (int)$r['max_uses'] : null,
            'usedCount'  => (int)$r['used_count'],
            'expiresAt'  => $r['expires_at'] ?: null,
            'isActive'   => (bool)$r['is_active'],
            'createdAt'  => (string)$r['created_at'],
            'updatedAt'  => (string)$r['updated_at'],
        ], $rows),
    ]);
}

// ============================================
// POST ?action=promocode-create
// ============================================

function admin_promocode_create(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();

    $code      = strtoupper(trim((string)($body['code'] ?? '')));
    $type      = trim((string)($body['type'] ?? ''));
    $value     = (int)($body['value'] ?? 0);
    $minTotal  = (int)($body['minTotal'] ?? 0);
    $maxUses   = isset($body['maxUses']) && $body['maxUses'] !== null && $body['maxUses'] !== ''
        ? (int)$body['maxUses'] : null;
    $expiresAt = trim((string)($body['expiresAt'] ?? ''));
    $isActive  = (bool)($body['isActive'] ?? true);

    if ($code === '' || strlen($code) > 50) json_error('invalid_code', 400);
    if (!preg_match('/^[A-Z0-9_-]+$/', $code)) json_error('invalid_code', 400);
    if (!in_array($type, ['percent', 'fixed'], true)) json_error('invalid_type', 400);
    if ($value <= 0) json_error('invalid_value', 400);
    if ($type === 'percent' && $value > 100) json_error('invalid_value', 400);
    if ($minTotal < 0) json_error('invalid_min_total', 400);
    if ($maxUses !== null && $maxUses <= 0) json_error('invalid_max_uses', 400);

    if ($expiresAt !== '') {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}/', $expiresAt)) {
            json_error('invalid_expires_at', 400);
        }
        $expiresAt = substr($expiresAt, 0, 10) . ' 23:59:59';
    } else {
        $expiresAt = null;
    }

    $pdo = db();
    $stmt = $pdo->prepare('SELECT 1 FROM promocodes WHERE code = ?');
    $stmt->execute([$code]);
    if ($stmt->fetchColumn()) json_error('code_exists', 409);

    $now = now_sql();
    $pdo->prepare(
        'INSERT INTO promocodes
         (code, type, value, min_total, max_uses, used_count, expires_at, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)'
    )->execute([
        $code, $type, $value, $minTotal, $maxUses, $expiresAt, $isActive ? 1 : 0, $now, $now,
    ]);

    log_info("admin/promocode-create: {$code}");

    json_ok(['code' => $code]);
}

// ============================================
// POST ?action=promocode-update
// ============================================

function admin_promocode_update(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $code = strtoupper(trim((string)($body['code'] ?? '')));
    if ($code === '') json_error('missing_code', 400);

    $type      = trim((string)($body['type'] ?? ''));
    $value     = (int)($body['value'] ?? 0);
    $minTotal  = (int)($body['minTotal'] ?? 0);
    $maxUses   = isset($body['maxUses']) && $body['maxUses'] !== null && $body['maxUses'] !== ''
        ? (int)$body['maxUses'] : null;
    $expiresAt = trim((string)($body['expiresAt'] ?? ''));
    $isActive  = (bool)($body['isActive'] ?? true);

    if (!in_array($type, ['percent', 'fixed'], true)) json_error('invalid_type', 400);
    if ($value <= 0) json_error('invalid_value', 400);
    if ($type === 'percent' && $value > 100) json_error('invalid_value', 400);
    if ($minTotal < 0) json_error('invalid_min_total', 400);
    if ($maxUses !== null && $maxUses <= 0) json_error('invalid_max_uses', 400);

    if ($expiresAt !== '') {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}/', $expiresAt)) json_error('invalid_expires_at', 400);
        $expiresAt = substr($expiresAt, 0, 10) . ' 23:59:59';
    } else {
        $expiresAt = null;
    }

    $pdo = db();
    $stmt = $pdo->prepare('SELECT 1 FROM promocodes WHERE code = ?');
    $stmt->execute([$code]);
    if (!$stmt->fetchColumn()) json_error('not_found', 404);

    $now = now_sql();
    $pdo->prepare(
        'UPDATE promocodes
         SET type = ?, value = ?, min_total = ?, max_uses = ?, expires_at = ?, is_active = ?, updated_at = ?
         WHERE code = ?'
    )->execute([
        $type, $value, $minTotal, $maxUses, $expiresAt, $isActive ? 1 : 0, $now, $code,
    ]);

    log_info("admin/promocode-update: {$code}");

    json_ok(['code' => $code]);
}

// ============================================
// POST ?action=promocode-delete
// ============================================

function admin_promocode_delete(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $code = strtoupper(trim((string)($body['code'] ?? '')));
    if ($code === '') json_error('missing_code', 400);

    $pdo = db();
    $stmt = $pdo->prepare('SELECT 1 FROM promocodes WHERE code = ?');
    $stmt->execute([$code]);
    if (!$stmt->fetchColumn()) json_error('not_found', 404);

    $pdo->prepare('DELETE FROM promocodes WHERE code = ?')->execute([$code]);

    log_warning("admin/promocode-delete: {$code}");

    json_ok(['code' => $code]);
}

// ============================================
// ХЕЛПЕР
// ============================================

function admin_order_row(array $row): array
{
    return [
        'id'        => (string)$row['id'],
        'userId'    => $row['user_id'] !== null ? (int)$row['user_id'] : null,
        'email'     => (string)$row['email'],
        'customer'  => json_decode($row['customer_json'], true) ?: [],
        'delivery'  => json_decode($row['delivery_json'], true) ?: [],
        'items'     => json_decode($row['items_json'],    true) ?: [],
        'subtotal'  => (int)$row['subtotal'],
        'discount'  => (int)($row['discount'] ?? 0),
        'total'     => (int)$row['total'],
        'status'    => (string)$row['status'],
        'comment'   => $row['comment'] ?: '',
        'promocode' => !empty($row['promocode_json'])
            ? json_decode($row['promocode_json'], true) : null,
        'createdAt' => (string)$row['created_at'],
        'updatedAt' => (string)$row['updated_at'],
    ];
}