<?php
// ============================================
// db.php — SQLite: подключение + автосхема
// ============================================

require_once __DIR__ . '/helpers.php';

function db(): PDO
{
    static $pdo = null;
    if ($pdo !== null) return $pdo;

    $config = config('db');
    $path   = $config['path'];
    $dir    = dirname($path);

    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }

    $fresh = !file_exists($path);

    try {
        $pdo = new PDO('sqlite:' . $path, null, null, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
    } catch (PDOException $e) {
        log_error('db: не удалось открыть БД: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'db_connection_failed']);
        exit;
    }

    $pdo->exec('PRAGMA journal_mode = WAL');
    $pdo->exec('PRAGMA synchronous = NORMAL');
    $pdo->exec('PRAGMA foreign_keys = ON');
    $pdo->exec('PRAGMA busy_timeout = 5000');

    db_migrate($pdo);

    if ($fresh) {
        log_info('db: создана новая база ' . $path);
    }

    return $pdo;
}

function db_migrate(PDO $pdo): void
{
    $pdo->exec(<<<SQL
        CREATE TABLE IF NOT EXISTS users (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            email         TEXT    NOT NULL UNIQUE,
            name          TEXT,
            created_at    TEXT    NOT NULL,
            last_login_at TEXT
        );

        CREATE TABLE IF NOT EXISTS login_tokens (
            token      TEXT PRIMARY KEY,
            email      TEXT NOT NULL,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            used_at    TEXT,
            ip         TEXT,
            user_agent TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_login_tokens_expires ON login_tokens(expires_at);
        CREATE INDEX IF NOT EXISTS idx_login_tokens_email   ON login_tokens(email);

        CREATE TABLE IF NOT EXISTS sessions (
            token      TEXT PRIMARY KEY,
            user_id    INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            ip         TEXT,
            user_agent TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
        CREATE INDEX IF NOT EXISTS idx_sessions_user    ON sessions(user_id);

        CREATE TABLE IF NOT EXISTS cart_items (
            user_id    INTEGER NOT NULL,
            product_id TEXT    NOT NULL,
            qty        INTEGER NOT NULL DEFAULT 1,
            added_at   TEXT    NOT NULL,
            PRIMARY KEY (user_id, product_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS favorites (
            user_id    INTEGER NOT NULL,
            product_id TEXT    NOT NULL,
            added_at   TEXT    NOT NULL,
            PRIMARY KEY (user_id, product_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS orders (
            id             TEXT PRIMARY KEY,
            user_id        INTEGER,
            email          TEXT NOT NULL,
            customer_json  TEXT NOT NULL,
            delivery_json  TEXT NOT NULL,
            items_json     TEXT NOT NULL,
            subtotal       INTEGER NOT NULL DEFAULT 0,
            total          INTEGER NOT NULL DEFAULT 0,
            status         TEXT NOT NULL DEFAULT 'Сборка',
            comment        TEXT,
            created_at     TEXT NOT NULL,
            updated_at     TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
        );
        CREATE INDEX IF NOT EXISTS idx_orders_user  ON orders(user_id);
        CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(email);
        CREATE INDEX IF NOT EXISTS idx_orders_date  ON orders(created_at);

        CREATE TABLE IF NOT EXISTS partner_requests (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            phone        TEXT NOT NULL,
            name         TEXT,
            company      TEXT,
            comment      TEXT,
            ip           TEXT,
            created_at   TEXT NOT NULL,
            processed_at TEXT
        );

        CREATE TABLE IF NOT EXISTS login_attempts (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            scope        TEXT NOT NULL,
            key          TEXT NOT NULL,
            attempted_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_attempts_scope_key ON login_attempts(scope, key);
        CREATE INDEX IF NOT EXISTS idx_attempts_time      ON login_attempts(attempted_at);

        CREATE TABLE IF NOT EXISTS admin_sessions (
            token      TEXT PRIMARY KEY,
            email      TEXT NOT NULL,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            ip         TEXT,
            user_agent TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);

        CREATE TABLE IF NOT EXISTS promocodes (
            code         TEXT PRIMARY KEY,
            type         TEXT NOT NULL,
            value        INTEGER NOT NULL,
            min_total    INTEGER NOT NULL DEFAULT 0,
            max_uses     INTEGER,
            used_count   INTEGER NOT NULL DEFAULT 0,
            expires_at   TEXT,
            is_active    INTEGER NOT NULL DEFAULT 1,
            created_at   TEXT NOT NULL,
            updated_at   TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_promocodes_active ON promocodes(is_active);
SQL
    );

    // ---- Миграция: partner_requests.processed_at ----
    $cols = $pdo->query("PRAGMA table_info(partner_requests)")->fetchAll();
    $hasProcessed = false;
    foreach ($cols as $c) {
        if ($c['name'] === 'processed_at') { $hasProcessed = true; break; }
    }
    if (!$hasProcessed) {
        $pdo->exec('ALTER TABLE partner_requests ADD COLUMN processed_at TEXT');
    }

    // ---- Миграция: orders.discount, orders.promocode_json ----
    $cols = $pdo->query("PRAGMA table_info(orders)")->fetchAll();
    $hasDiscount = false;
    $hasPromo    = false;
    foreach ($cols as $c) {
        if ($c['name'] === 'discount')       $hasDiscount = true;
        if ($c['name'] === 'promocode_json') $hasPromo = true;
    }
    if (!$hasDiscount) {
        $pdo->exec('ALTER TABLE orders ADD COLUMN discount INTEGER NOT NULL DEFAULT 0');
    }
    if (!$hasPromo) {
        $pdo->exec('ALTER TABLE orders ADD COLUMN promocode_json TEXT');
    }
}

function db_gc(): void
{
    $pdo = db();
    $now = now_sql();

    $pdo->prepare('DELETE FROM login_tokens WHERE expires_at < ? OR used_at IS NOT NULL')->execute([$now]);
    $pdo->prepare('DELETE FROM sessions WHERE expires_at < ?')->execute([$now]);
    $pdo->prepare('DELETE FROM admin_sessions WHERE expires_at < ?')->execute([$now]);
    $pdo->prepare('DELETE FROM login_attempts WHERE attempted_at < ?')
        ->execute([gmdate('Y-m-d H:i:s', time() - 86400)]);
}