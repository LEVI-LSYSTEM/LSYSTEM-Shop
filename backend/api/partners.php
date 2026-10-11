<?php
// ============================================
// partners.php — Заявки партнёров
//
// Endpoints:
//   POST /api/partners.php?action=create  { phone, name?, company?, comment? }
//   GET  /api/partners.php?action=list    (только админ)
// ============================================

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/mail.php';

$action = $_GET['action'] ?? '';

match ($action) {
    'create' => partner_create(),
    'list'   => partner_list(),
    default  => json_error('unknown_action', 404),
};

// ============================================
// POST ?action=create
// ============================================

function partner_create(): void
{
    require_method('POST');

    $ip = client_ip();
    if (!rate_limit_check('partner_ip', $ip, 5, 60)) {
        json_error('too_many_requests', 429);
    }

    $body    = read_json_body();
    $phone   = input_string($body, 'phone');
    $name    = input_string($body, 'name');
    $company = input_string($body, 'company');
    $comment = input_string($body, 'comment');

    if (!validate_phone($phone)) json_error('invalid_phone', 400);

    if (mb_strlen($name) > 100)    $name    = mb_substr($name, 0, 100);
    if (mb_strlen($company) > 200) $company = mb_substr($company, 0, 200);
    if (mb_strlen($comment) > 2000) $comment = mb_substr($comment, 0, 2000);

    $phoneClean = normalize_phone($phone);

    $pdo = db();
    $pdo->prepare(
        'INSERT INTO partner_requests (phone, name, company, comment, ip, created_at)
         VALUES (?, ?, ?, ?, ?, ?)'
    )->execute([
        $phoneClean,
        $name ?: null,
        $company ?: null,
        $comment ?: null,
        $ip,
        now_sql(),
    ]);

    $id = (int)$pdo->lastInsertId();
    log_info("partners/create: #{$id} phone={$phoneClean}");

    // Письмо админу
    $site = config('site');
    if (!empty($site['admin_email'])) {
        try {
            $request = [
                'id'       => $id,
                'phone'    => $phoneClean,
                'name'     => $name,
                'company'  => $company,
                'comment'  => $comment,
                'createdAt'=> now_sql(),
            ];
            $html = render_template('partner-admin', [
                'request'  => $request,
                'siteName' => $site['name'],
                'siteUrl'  => $site['url'],
            ]);
            $text = "Новая заявка партнёра #{$id}\n\n"
                  . "Телефон: {$phoneClean}\n"
                  . "Имя: " . ($name ?: '—') . "\n"
                  . "Компания: " . ($company ?: '—') . "\n"
                  . "Комментарий: " . ($comment ?: '—') . "\n";
            send_mail($site['admin_email'], "Заявка партнёра #{$id}", $html, $text);
        } catch (Throwable $e) {
            log_error("partners/create: письмо не ушло: {$e->getMessage()}");
        }
    }

    json_ok(['id' => $id]);
}

// ============================================
// GET ?action=list — только админ
// ============================================

function partner_list(): void
{
    require_admin();

    $pdo = db();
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