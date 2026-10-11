<?php
// ============================================
// admin.php — API для админки LSYSTEM
//
// Все эндпоинты требуют админского email.
//
// Endpoints:
//   GET  /api/admin.php?action=stats
//   GET  /api/admin.php?action=orders&status=&limit=&offset=
//   POST /api/admin.php?action=update-order-status  (проксируется в orders.php)
//   GET  /api/admin.php?action=partners
// ============================================

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

$action = $_GET['action'] ?? '';

match ($action) {
    'stats'  => admin_stats(),
    'orders' => admin_orders(),
    'partners' => admin_partners(),
    default  => json_error('unknown_action', 404),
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

    $stats = [
        'ordersTotal'   => (int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
        'ordersToday'   => (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE created_at >= " . $pdo->quote($today))->fetchColumn(),
        'ordersWeek'    => (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE created_at >= " . $pdo->quote($week))->fetchColumn(),
        'ordersMonth'   => (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE created_at >= " . $pdo->quote($month))->fetchColumn(),
        'revenueMonth'  => (int)$pdo->query("SELECT COALESCE(SUM(total),0) FROM orders WHERE status != 'Отменён' AND created_at >= " . $pdo->quote($month))->fetchColumn(),
        'usersTotal'    => (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn(),
        'partnerTotal'  => (int)$pdo->query('SELECT COUNT(*) FROM partner_requests')->fetchColumn(),
        'partnerToday'  => (int)$pdo->query("SELECT COUNT(*) FROM partner_requests WHERE created_at >= " . $pdo->quote($today))->fetchColumn(),
    ];

    json_ok(['stats' => $stats]);
}

// ============================================
// GET ?action=orders&status=&limit=&offset=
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
            'id'        => (string)$r['id'],
            'email'     => (string)$r['email'],
            'customer'  => json_decode($r['customer_json'], true) ?: [],
            'delivery'  => json_decode($r['delivery_json'], true) ?: [],
            'itemsCount'=> count($items),
            'total'     => (int)$r['total'],
            'status'    => (string)$r['status'],
            'createdAt' => (string)$r['created_at'],
        ];
    }, $rows);

    json_ok(['orders' => $orders]);
}

// ============================================
// GET ?action=partners
// ============================================

function admin_partners(): void
{
    require_admin();

    $pdo  = db();
    $rows = $pdo->query(
        'SELECT * FROM partner_requests ORDER BY created_at DESC LIMIT 200'
    )->fetchAll();

    json_ok([
        'requests' => array_map(fn($r) => [
            'id'        => (int)$r['id'],
            'phone'     => (string)$r['phone'],
            'name'      => (string)($r['name'] ?? ''),
            'company'   => (string)($r['company'] ?? ''),
            'comment'   => (string)($r['comment'] ?? ''),
            'createdAt' => (string)$r['created_at'],
        ], $rows),
    ]);
}