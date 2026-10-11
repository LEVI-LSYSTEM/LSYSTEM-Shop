<?php
// ============================================
// favorites.php — Избранное LSYSTEM
//
// Endpoints:
//   GET  /api/favorites.php?action=list
//   POST /api/favorites.php?action=add      { id }
//   POST /api/favorites.php?action=remove   { id }
//   POST /api/favorites.php?action=toggle   { id }   → { isFavorite }
//   POST /api/favorites.php?action=clear             → { ids: [], count: 0 }
//
// Все эндпоинты требуют авторизации.
// ============================================

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

$action = $_GET['action'] ?? '';

match ($action) {
    'list'   => fav_list(),
    'add'    => fav_add(),
    'remove' => fav_remove(),
    'toggle' => fav_toggle(),
    'clear'  => fav_clear(),
    default  => json_error('unknown_action', 404),
};

// ============================================
// GET ?action=list
// ============================================

function fav_list(): void
{
    $user = require_auth();
    $ids = fav_get_ids((int)$user['id']);

    json_ok([
        'ids'   => $ids,
        'count' => count($ids),
    ]);
}

// ============================================
// POST ?action=add { id }
// ============================================

function fav_add(): void
{
    require_method('POST');
    require_csrf();

    $user = require_auth();
    $body = read_json_body();
    $id   = input_string($body, 'id');

    if ($id === '') json_error('missing_id', 400);

    $pdo = db();
    $pdo->prepare(
        'INSERT OR IGNORE INTO favorites (user_id, product_id, added_at)
         VALUES (?, ?, ?)'
    )->execute([$user['id'], $id, now_sql()]);

    fav_list();
}

// ============================================
// POST ?action=remove { id }
// ============================================

function fav_remove(): void
{
    require_method('POST');
    require_csrf();

    $user = require_auth();
    $body = read_json_body();
    $id   = input_string($body, 'id');

    if ($id === '') json_error('missing_id', 400);

    $pdo = db();
    $pdo->prepare('DELETE FROM favorites WHERE user_id = ? AND product_id = ?')
        ->execute([$user['id'], $id]);

    fav_list();
}

// ============================================
// POST ?action=toggle { id }
// ============================================

function fav_toggle(): void
{
    require_method('POST');
    require_csrf();

    $user = require_auth();
    $body = read_json_body();
    $id   = input_string($body, 'id');

    if ($id === '') json_error('missing_id', 400);

    $pdo = db();

    $stmt = $pdo->prepare('SELECT 1 FROM favorites WHERE user_id = ? AND product_id = ?');
    $stmt->execute([$user['id'], $id]);
    $exists = (bool)$stmt->fetchColumn();

    if ($exists) {
        $pdo->prepare('DELETE FROM favorites WHERE user_id = ? AND product_id = ?')
            ->execute([$user['id'], $id]);
        $isFavorite = false;
    } else {
        $pdo->prepare(
            'INSERT INTO favorites (user_id, product_id, added_at) VALUES (?, ?, ?)'
        )->execute([$user['id'], $id, now_sql()]);
        $isFavorite = true;
    }

    $ids = fav_get_ids((int)$user['id']);

    json_ok([
        'isFavorite' => $isFavorite,
        'ids'        => $ids,
        'count'      => count($ids),
    ]);
}

// ============================================
// POST ?action=clear
// ============================================

function fav_clear(): void
{
    require_method('POST');
    require_csrf();

    $user = require_auth();
    $pdo  = db();

    $pdo->prepare('DELETE FROM favorites WHERE user_id = ?')
        ->execute([$user['id']]);

    json_ok([
        'ids'   => [],
        'count' => 0,
    ]);
}

// ============================================
// ХЕЛПЕР
// ============================================

/**
 * @return string[]  массив product_id
 */
function fav_get_ids(int $userId): array
{
    $pdo = db();
    $stmt = $pdo->prepare(
        'SELECT product_id FROM favorites WHERE user_id = ? ORDER BY added_at DESC'
    );
    $stmt->execute([$userId]);
    return array_map('strval', $stmt->fetchAll(PDO::FETCH_COLUMN));
}