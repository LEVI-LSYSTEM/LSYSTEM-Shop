<?php
// ============================================
// helpers.php — Общие утилиты LSYSTEM
// ============================================

// ============================================
// КОНФИГ
// ============================================

function config(?string $section = null)
{
    static $cfg = null;
    if ($cfg === null) {
        $cfg = require __DIR__ . '/config.php';
    }
    return $section === null ? $cfg : ($cfg[$section] ?? null);
}

// ============================================
// ЛОГИ
// ============================================

function log_write(string $level, string $message): void
{
    $dir = __DIR__ . '/logs';
    if (!is_dir($dir)) @mkdir($dir, 0775, true);

    $line = sprintf("[%s] %s: %s\n", gmdate('Y-m-d H:i:s'), $level, $message);
    @file_put_contents($dir . '/error.log', $line, FILE_APPEND);
}

function log_info(string $m): void    { log_write('INFO',    $m); }
function log_warning(string $m): void { log_write('WARNING', $m); }
function log_error(string $m): void   { log_write('ERROR',   $m); }

// ============================================
// ВРЕМЯ
// ============================================

function now_sql(): string { return gmdate('Y-m-d H:i:s'); }
function sql_plus_minutes(int $m): string { return gmdate('Y-m-d H:i:s', time() + $m * 60); }
function sql_plus_days(int $d): string   { return gmdate('Y-m-d H:i:s', time() + $d * 86400); }

// ============================================
// JSON ОТВЕТЫ
// ============================================

function json_response($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function json_ok($data = []): void
{
    json_response(['ok' => true] + (array)$data);
}

function json_error(string $message, int $status = 400, array $extra = []): void
{
    json_response(['ok' => false, 'error' => $message] + $extra, $status);
}

// ============================================
// ВВОД
// ============================================

function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function require_method(string $method): void
{
    $actual = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (strtoupper($actual) !== strtoupper($method)) {
        json_error('method_not_allowed', 405);
    }
}

function input_string(array $src, string $key, string $default = ''): string
{
    $v = $src[$key] ?? $default;
    return is_string($v) ? trim($v) : $default;
}

// ============================================
// CSRF
// ============================================

function csrf_token(): string
{
    if (session_status() !== PHP_SESSION_ACTIVE) @session_start();
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(16));
    }
    return $_SESSION['csrf'];
}

function require_csrf(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['_csrf'] ?? '');
    if (!hash_equals(csrf_token(), (string)$token)) {
        json_error('csrf_failed', 403);
    }
}

// ============================================
// IP
// ============================================

function client_ip(): string
{
    foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_X_FORWARDED_FOR', 'REMOTE_ADDR'] as $k) {
        if (!empty($_SERVER[$k])) {
            $ip = explode(',', $_SERVER[$k])[0];
            return trim($ip);
        }
    }
    return '0.0.0.0';
}

// ============================================
// RATE LIMIT
// ============================================

function rate_limit_check(string $scope, string $key, int $max, int $window_minutes): bool
{
    $pdo = db();
    $cutoff = gmdate('Y-m-d H:i:s', time() - $window_minutes * 60);

    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM login_attempts WHERE scope = ? AND key = ? AND attempted_at >= ?'
    );
    $stmt->execute([$scope, $key, $cutoff]);
    if ((int)$stmt->fetchColumn() >= $max) {
        log_warning("rate_limit: {$scope}/{$key} превышен");
        return false;
    }

    $pdo->prepare('INSERT INTO login_attempts (scope, key, attempted_at) VALUES (?, ?, ?)')
        ->execute([$scope, $key, now_sql()]);
    return true;
}

// ============================================
// ВАЛИДАЦИЯ
// ============================================

function validate_email(string $email): bool
{
    if (strlen($email) > 254) return false;
    return (bool)filter_var($email, FILTER_VALIDATE_EMAIL);
}

function normalize_email(string $email): string { return mb_strtolower(trim($email)); }

function validate_phone(string $phone): bool
{
    $digits = preg_replace('/\D/', '', $phone);
    return strlen($digits) >= 10 && strlen($digits) <= 15;
}

function normalize_phone(string $phone): string
{
    $digits = preg_replace('/\D/', '', $phone);
    if (strlen($digits) === 11 && $digits[0] === '8') $digits = '7' . substr($digits, 1);
    if (strlen($digits) === 10) $digits = '7' . $digits;
    return '+' . $digits;
}

// ============================================
// ТОКЕНЫ
// ============================================

function random_token(int $bytes = 32): string
{
    return bin2hex(random_bytes($bytes));
}

// ============================================
// КАТАЛОГ (data.json)
// ============================================

function catalog_path(): string
{
    return config('catalog')['path'];
}

function catalog_read(): array
{
    $file = catalog_path();
    if (!is_file($file)) {
        log_warning('catalog_read: файл не найден: ' . $file);
        return ['categories' => [], 'subcategories' => [], 'products' => [], 'partners' => [], 'faq' => [], 'social' => []];
    }

    $raw = file_get_contents($file);
    if ($raw === false) {
        log_error('catalog_read: не удалось прочитать: ' . $file);
        return ['categories' => [], 'subcategories' => [], 'products' => [], 'partners' => [], 'faq' => [], 'social' => []];
    }

    $data = json_decode($raw, true);
    if (!is_array($data)) {
        log_error('catalog_read: некорректный JSON');
        return ['categories' => [], 'subcategories' => [], 'products' => [], 'partners' => [], 'faq' => [], 'social' => []];
    }

    foreach (['categories', 'subcategories', 'products', 'partners', 'faq', 'social'] as $k) {
        if (!isset($data[$k]) || !is_array($data[$k])) $data[$k] = [];
    }
    return $data;
}

function catalog_write(array $data): bool
{
    $file = catalog_path();
    $dir  = dirname($file);
    if (!is_dir($dir)) @mkdir($dir, 0775, true);

    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        log_error('catalog_write: json_encode failed');
        return false;
    }

    $tmp = $file . '.tmp.' . bin2hex(random_bytes(4));
    if (file_put_contents($tmp, $json, LOCK_EX) === false) {
        log_error('catalog_write: не удалось записать tmp');
        return false;
    }

    if (!@rename($tmp, $file)) {
        @unlink($tmp);
        log_error('catalog_write: не удалось переименовать tmp → file');
        return false;
    }

    return true;
}

function get_products_map(): array
{
    static $map = null;
    if ($map !== null) return $map;

    $data = catalog_read();
    $map = [];
    foreach ($data['products'] as $p) {
        if (isset($p['id'])) $map[(string)$p['id']] = $p;
    }
    return $map;
}

function calculate_subtotal(array $items): int
{
    $map = get_products_map();
    $sum = 0;
    foreach ($items as $item) {
        $id  = (string)($item['id'] ?? '');
        $qty = (int)($item['qty'] ?? 0);
        if ($id === '' || $qty < 1) continue;
        if (!isset($map[$id])) continue;
        $sum += (int)($map[$id]['price'] ?? 0) * $qty;
    }
    return $sum;
}

// ============================================
// ID-ГЕНЕРАТОРЫ
// ============================================

function generate_order_id(): string
{
    $pdo = db();
    for ($i = 0; $i < 5; $i++) {
        $id = 'ord_' . gmdate('Ymd') . '_' . bin2hex(random_bytes(4));
        $stmt = $pdo->prepare('SELECT 1 FROM orders WHERE id = ?');
        $stmt->execute([$id]);
        if (!$stmt->fetchColumn()) return $id;
    }
    return 'ord_' . gmdate('Ymd') . '_' . bin2hex(random_bytes(6));
}

function generate_catalog_id(string $prefix): string
{
    return $prefix . '_' . gmdate('YmdHis') . '_' . bin2hex(random_bytes(3));
}

// ============================================
// ПОЛЬЗОВАТЕЛЬ (СЕССИЯ ПОКУПАТЕЛЯ)
// ============================================

function current_user(): ?array
{
    static $cached = false, $user = null;
    if ($cached) return $user;
    $cached = true;

    $cookieName = config('auth')['cookie_name'];
    $token = $_COOKIE[$cookieName] ?? '';
    if ($token === '' || !preg_match('/^[a-f0-9]{64}$/', $token)) return null;

    $pdo = db();
    $stmt = $pdo->prepare(
        'SELECT u.* FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ? AND s.expires_at > ?
         LIMIT 1'
    );
    $stmt->execute([$token, now_sql()]);
    return $user = ($stmt->fetch() ?: null);
}

function require_auth(): array
{
    $user = current_user();
    if (!$user) json_error('auth_required', 401);
    return $user;
}

// ============================================
// СЕССИЯ АДМИНА
// ============================================

function admin_cookie_name(): string
{
    return config('admin')['cookie_name'];
}

function is_admin_email(string $email): bool
{
    $list = config('admin')['emails'] ?? [];
    return in_array(mb_strtolower($email), array_map('mb_strtolower', $list), true);
}

function current_admin(): ?array
{
    static $cached = false, $admin = null;
    if ($cached) return $admin;
    $cached = true;

    $cookieName = admin_cookie_name();
    $token = $_COOKIE[$cookieName] ?? '';
    if ($token === '' || !preg_match('/^[a-f0-9]{64}$/', $token)) return null;

    $pdo = db();
    $stmt = $pdo->prepare(
        'SELECT * FROM admin_sessions WHERE token = ? AND expires_at > ? LIMIT 1'
    );
    $stmt->execute([$token, now_sql()]);
    $row = $stmt->fetch();
    if (!$row) return null;

    return $admin = [
        'email' => (string)$row['email'],
        'token' => (string)$row['token'],
    ];
}

function require_admin(): array
{
    $admin = current_admin();
    if (!$admin) {
        json_error('admin_required', 401);
    }
    return $admin;
}

function set_admin_cookie(string $token, int $days): void
{
    $cfg = config('admin');
    setcookie($cfg['cookie_name'], $token, [
        'expires'  => time() + $days * 86400,
        'path'     => '/',
        'secure'   => (bool)config('auth')['cookie_secure'],
        'httponly' => true,
        'samesite' => config('auth')['cookie_samesite'],
    ]);
}

// ============================================
// СЛИЯНИЕ ГОСТЕВЫХ ДАННЫХ
// ============================================

function merge_guest_cart_and_favorites(int $userId, array $cartIds, array $favIds): void
{
    $pdo = db();
    $now = now_sql();

    if (!empty($cartIds)) {
        $stmt = $pdo->prepare(
            'INSERT INTO cart_items (user_id, product_id, qty, added_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(user_id, product_id) DO UPDATE SET
                qty = MAX(cart_items.qty, excluded.qty)'
        );
        foreach ($cartIds as $item) {
            $pid = (string)($item['id'] ?? '');
            $qty = (int)($item['qty'] ?? 1);
            if ($pid === '' || $qty < 1) continue;
            $stmt->execute([$userId, $pid, min($qty, 99), $now]);
        }
    }

    if (!empty($favIds)) {
        $stmt = $pdo->prepare(
            'INSERT OR IGNORE INTO favorites (user_id, product_id, added_at) VALUES (?, ?, ?)'
        );
        foreach ($favIds as $pid) {
            $pid = (string)$pid;
            if ($pid === '') continue;
            $stmt->execute([$userId, $pid, $now]);
        }
    }
}

// ============================================
// GC
// ============================================

function maybe_gc(): void
{
    if (random_int(1, 100) !== 1) return;
    if (function_exists('db_gc')) {
        try { db_gc(); } catch (Throwable $e) { log_error('gc: ' . $e->getMessage()); }
    }
}

// ============================================
// ТЕСТОВЫЙ РЕЖИМ
// ============================================

function handle_test_mode(): void
{
    if (!isset($_GET['test'])) return;
    if (!config('debug')) return;

    $t = $_GET['test'];

    if ($t === '1') {
        json_ok([
            'php_version' => PHP_VERSION,
            'sqlite'      => (new PDO('sqlite::memory:'))->query('SELECT sqlite_version()')->fetchColumn(),
            'config_ok'   => true,
        ]);
    }
    if ($t === 'db') {
        db();
        json_ok(['db' => 'ok', 'path' => config('db')['path']]);
    }
    if ($t === 'catalog') {
        $data = catalog_read();
        json_ok([
            'catalog' => 'ok',
            'path'    => catalog_path(),
            'counts'  => [
                'categories'    => count($data['categories']),
                'subcategories' => count($data['subcategories']),
                'products'      => count($data['products']),
                'faq'           => count($data['faq']),
                'social'        => count($data['social']),
            ],
        ]);
    }
    if ($t === 'mail') {
        require_once __DIR__ . '/mail.php';
        send_mail('test@example.com', 'Тест LSYSTEM',
            '<p>Тестовое письмо.</p>', "Тестовое письмо.\n");
        json_ok(['mail' => 'sent', 'check' => 'backend/api/logs/mail.log']);
    }
    json_error('unknown_test', 404);
}

if (PHP_SAPI !== 'cli') {
    handle_test_mode();
    maybe_gc();
}