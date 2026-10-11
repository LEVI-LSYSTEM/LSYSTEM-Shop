<?php
// ============================================
// auth.php — Авторизация LSYSTEM
//
// Покупатели:
//   POST /api/auth.php?action=request      { email }
//   GET  /api/auth.php?action=verify&token=...
//   GET  /api/auth.php?action=me
//   POST /api/auth.php?action=logout
//   POST /api/auth.php?action=merge-guest
//
// Админ:
//   POST /api/auth.php?action=admin-login   { email, password }
//   POST /api/auth.php?action=admin-logout
//   GET  /api/auth.php?action=admin-me
// ============================================

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/mail.php';

$action = $_GET['action'] ?? '';

match ($action) {
    'request'      => auth_request(),
    'verify'       => auth_verify(),
    'me'           => auth_me(),
    'logout'       => auth_logout(),
    'merge-guest'  => auth_merge_guest(),
    'admin-login'  => auth_admin_login(),
    'admin-logout' => auth_admin_logout(),
    'admin-me'     => auth_admin_me(),
    default        => json_error('unknown_action', 404),
};

// ============================================
// ПОКУПАТЕЛЬ: POST ?action=request
// ============================================

function auth_request(): void
{
    require_method('POST');

    $body  = read_json_body();
    $email = normalize_email(input_string($body, 'email'));

    if (!validate_email($email)) {
        json_error('invalid_email', 400);
    }

    $rl = config('rate_limit');
    $ip = client_ip();

    if (!rate_limit_check('login_email', $email, $rl['login_per_email']['max'], $rl['login_per_email']['window_minutes'])) {
        json_error('too_many_requests', 429, ['retry_after' => 900]);
    }
    if (!rate_limit_check('login_ip', $ip, $rl['login_per_ip']['max'], $rl['login_per_ip']['window_minutes'])) {
        json_error('too_many_requests', 429, ['retry_after' => 900]);
    }

    $pdo = db();
    $pdo->prepare('DELETE FROM login_tokens WHERE email = ? AND used_at IS NULL')
        ->execute([$email]);

    $token = random_token(32);
    $ttl   = (int)config('auth')['token_ttl_minutes'];

    $pdo->prepare(
        'INSERT INTO login_tokens (token, email, created_at, expires_at, ip, user_agent)
         VALUES (?, ?, ?, ?, ?, ?)'
    )->execute([
        $token,
        $email,
        now_sql(),
        sql_plus_minutes($ttl),
        $ip,
        mb_substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 500),
    ]);

    $site = config('site');
    $link = $site['url'] . '/api/auth.php?action=verify&token=' . urlencode($token);

    $html = render_template('login', [
        'link'     => $link,
        'ttl'      => $ttl,
        'siteName' => $site['name'],
        'siteUrl'  => $site['url'],
    ]);

    $text = "Вход в {$site['name']}\n\n"
          . "Ссылка для входа (действует {$ttl} мин):\n{$link}\n\n"
          . "Если вы не запрашивали вход — просто проигнорируйте это письмо.\n";

    $sent = send_mail($email, "Вход в {$site['name']}", $html, $text);

    if (!$sent) {
        log_error("auth/request: не удалось отправить письмо на {$email}");
        json_error('mail_send_failed', 500);
    }

    json_ok([
        'message' => 'Если email верный, письмо отправлено',
        'ttl'     => $ttl,
    ]);
}

// ============================================
// ПОКУПАТЕЛЬ: GET ?action=verify
// ============================================

function auth_verify(): void
{
    $token = trim($_GET['token'] ?? '');

    if ($token === '' || !preg_match('/^[a-f0-9]{64}$/', $token)) {
        auth_verify_fail('Неверная ссылка входа');
        return;
    }

    $pdo = db();
    $stmt = $pdo->prepare('SELECT * FROM login_tokens WHERE token = ?');
    $stmt->execute([$token]);
    $row = $stmt->fetch();

    if (!$row) {
        auth_verify_fail('Ссылка не найдена или уже использована');
        return;
    }
    if ($row['used_at'] !== null) {
        auth_verify_fail('Ссылка уже была использована');
        return;
    }
    if ($row['expires_at'] < now_sql()) {
        auth_verify_fail('Ссылка истекла. Запросите новую');
        return;
    }

    $email = $row['email'];

    $pdo->prepare('UPDATE login_tokens SET used_at = ? WHERE token = ?')
        ->execute([now_sql(), $token]);

    $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user) {
        $name = explode('@', $email)[0];
        $pdo->prepare(
            'INSERT INTO users (email, name, created_at, last_login_at)
             VALUES (?, ?, ?, ?)'
        )->execute([$email, $name, now_sql(), now_sql()]);

        $userId = (int)$pdo->lastInsertId();
    } else {
        $userId = (int)$user['id'];
        $pdo->prepare('UPDATE users SET last_login_at = ? WHERE id = ?')
            ->execute([now_sql(), $userId]);
    }

    $sessionToken = random_token(32);
    $ttlDays      = (int)config('auth')['session_ttl_days'];

    $pdo->prepare(
        'INSERT INTO sessions (token, user_id, created_at, expires_at, ip, user_agent)
         VALUES (?, ?, ?, ?, ?, ?)'
    )->execute([
        $sessionToken,
        $userId,
        now_sql(),
        sql_plus_days($ttlDays),
        client_ip(),
        mb_substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 500),
    ]);

    set_session_cookie($sessionToken, $ttlDays);

    log_info("auth/verify: вход user_id={$userId} email={$email}");

    $site = config('site');
    header('Location: ' . $site['url'] . '/pages/account.html?welcome=1');
    exit;
}

function auth_verify_fail(string $message): void
{
    $site = config('site');
    $url  = $site['url'] . '/pages/account.html?auth_error=' . urlencode($message);
    header('Location: ' . $url);
    exit;
}

// ============================================
// ПОКУПАТЕЛЬ: GET ?action=me
// ============================================

function auth_me(): void
{
    $user = current_user();

    if (!$user) {
        json_ok(['user' => null, 'csrf' => csrf_token()]);
        return;
    }

    json_ok([
        'user' => [
            'id'           => (int)$user['id'],
            'email'        => $user['email'],
            'name'         => $user['name'],
            'registeredAt' => $user['created_at'],
            'lastLoginAt'  => $user['last_login_at'],
            'isAdmin'      => is_admin_email($user['email']),
        ],
        'csrf' => csrf_token(),
    ]);
}

// ============================================
// ПОКУПАТЕЛЬ: POST ?action=logout
// ============================================

function auth_logout(): void
{
    require_method('POST');
    require_csrf();

    $cookieName = config('auth')['cookie_name'];
    $token      = $_COOKIE[$cookieName] ?? '';

    if ($token !== '') {
        $pdo = db();
        $pdo->prepare('DELETE FROM sessions WHERE token = ?')->execute([$token]);
    }

    setcookie($cookieName, '', [
        'expires'  => time() - 3600,
        'path'     => '/',
        'httponly' => true,
        'samesite' => config('auth')['cookie_samesite'],
        'secure'   => (bool)config('auth')['cookie_secure'],
    ]);

    json_ok(['message' => 'Выход выполнен']);
}

// ============================================
// ПОКУПАТЕЛЬ: POST ?action=merge-guest
// ============================================

function auth_merge_guest(): void
{
    require_method('POST');
    require_csrf();

    $user = require_auth();
    $body = read_json_body();

    $cart = $body['cart'] ?? [];
    $favs = $body['favorites'] ?? [];

    if (!is_array($cart)) $cart = [];
    if (!is_array($favs)) $favs = [];

    merge_guest_cart_and_favorites((int)$user['id'], $cart, $favs);

    log_info("auth/merge-guest: user_id={$user['id']} cart=" . count($cart) . " favs=" . count($favs));

    json_ok([
        'merged' => [
            'cart'      => count($cart),
            'favorites' => count($favs),
        ],
    ]);
}

// ============================================
// АДМИН: POST ?action=admin-login
// ============================================

function auth_admin_login(): void
{
    require_method('POST');

    $body     = read_json_body();
    $email    = normalize_email(input_string($body, 'email'));
    $password = (string)($body['password'] ?? '');

    if ($email === '' || $password === '') {
        json_error('missing_credentials', 400);
    }

    $ip = client_ip();
    if (!rate_limit_check('admin_login_ip', $ip, 10, 15)) {
        json_error('too_many_requests', 429);
    }

    $cfg = config('admin');
    $okEmail    = is_admin_email($email);
    $okPassword = password_verify($password, $cfg['password_hash']);

    if (!$okEmail || !$okPassword) {
        log_warning("auth/admin-login: неуспешная попытка email={$email} ip={$ip}");
        json_error('invalid_credentials', 401);
    }

    $pdo = db();
    $pdo->prepare('DELETE FROM admin_sessions WHERE email = ?')->execute([$email]);

    $token = random_token(32);
    $days  = (int)$cfg['session_days'];

    $pdo->prepare(
        'INSERT INTO admin_sessions (token, email, created_at, expires_at, ip, user_agent)
         VALUES (?, ?, ?, ?, ?, ?)'
    )->execute([
        $token,
        $email,
        now_sql(),
        sql_plus_days($days),
        $ip,
        mb_substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 500),
    ]);

    set_admin_cookie($token, $days);

    log_info("auth/admin-login: успех email={$email}");

    $csrf = csrf_token();

    json_ok([
        'admin' => [
            'email' => $email,
            'csrf'  => $csrf,
        ],
        'csrf' => $csrf,
    ]);
}

// ============================================
// АДМИН: POST ?action=admin-logout
// ============================================

function auth_admin_logout(): void
{
    require_method('POST');

    $cookieName = admin_cookie_name();
    $token      = $_COOKIE[$cookieName] ?? '';

    if ($token !== '') {
        $pdo = db();
        $pdo->prepare('DELETE FROM admin_sessions WHERE token = ?')->execute([$token]);
    }

    setcookie($cookieName, '', [
        'expires'  => time() - 3600,
        'path'     => '/',
        'httponly' => true,
        'samesite' => config('auth')['cookie_samesite'],
        'secure'   => (bool)config('auth')['cookie_secure'],
    ]);

    json_ok(['message' => 'Выход выполнен']);
}

// ============================================
// АДМИН: GET ?action=admin-me
// ============================================

function auth_admin_me(): void
{
    $admin = current_admin();

    if (!$admin) {
        json_ok(['admin' => null, 'csrf' => csrf_token()]);
        return;
    }

    json_ok([
        'admin' => [
            'email' => $admin['email'],
        ],
        'csrf' => csrf_token(),
    ]);
}

// ============================================
// ХЕЛПЕР: cookie сессии покупателя
// ============================================

function set_session_cookie(string $token, int $ttlDays): void
{
    $auth = config('auth');

    setcookie($auth['cookie_name'], $token, [
        'expires'  => time() + $ttlDays * 86400,
        'path'     => '/',
        'domain'   => '',
        'secure'   => (bool)$auth['cookie_secure'],
        'httponly' => true,
        'samesite' => $auth['cookie_samesite'],
    ]);
}