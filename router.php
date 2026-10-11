<?php
// ============================================
// router.php — LSYSTEM Shop (локальная разработка)
//
// Запуск из корня проекта:
//   cd "C:\LSYSTEM\LSYSTEM Shop"
//   php -S localhost:8000 router.php
//
// DocumentRoot = корень проекта.
// Роутер сам отдаёт файлы из frontend/, api/, data/.
// ============================================

// Только для локальной разработки
if (PHP_SAPI !== 'cli-server') {
    http_response_code(403);
    exit('router.php доступен только локально');
}

// ============================================
// КОНФИГ ПУТЕЙ
// ============================================

$ROOT     = __DIR__;
$FRONTEND = $ROOT . '/frontend';
$API_DIR  = $ROOT . '/backend/api';
$DATA_DIR = $ROOT . '/backend/data';

// ============================================
// НОРМАЛИЗАЦИЯ URI
// ============================================

$uri = $_SERVER['REQUEST_URI'] ?? '/';
$uri = urldecode($uri);
$uri = parse_url($uri, PHP_URL_PATH) ?: '/';
$uri = preg_replace('#/+#', '/', $uri);        // убрать //
$uri = str_replace(["\0", '..'], '', $uri);    // защита

// ============================================
// MIME-ТИПЫ
// ============================================

function mime_for(string $path): string
{
    $ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
    $map = [
        'html'  => 'text/html; charset=utf-8',
        'htm'   => 'text/html; charset=utf-8',
        'css'   => 'text/css; charset=utf-8',
        'js'    => 'application/javascript; charset=utf-8',
        'mjs'   => 'application/javascript; charset=utf-8',
        'json'  => 'application/json; charset=utf-8',
        'txt'   => 'text/plain; charset=utf-8',
        'xml'   => 'application/xml; charset=utf-8',
        'svg'   => 'image/svg+xml',
        'png'   => 'image/png',
        'jpg'   => 'image/jpeg',
        'jpeg'  => 'image/jpeg',
        'gif'   => 'image/gif',
        'webp'  => 'image/webp',
        'avif'  => 'image/avif',
        'ico'   => 'image/x-icon',
        'woff'  => 'font/woff',
        'woff2' => 'font/woff2',
        'ttf'   => 'font/ttf',
        'otf'   => 'font/otf',
        'mp3'   => 'audio/mpeg',
        'mp4'   => 'video/mp4',
    ];
    return $map[$ext] ?? 'application/octet-stream';
}

// ============================================
// ХЕЛПЕРЫ ОТВЕТА
// ============================================

function serve_file(string $path, int $cacheSeconds = 0): bool
{
    if (!is_file($path)) {
        return false;
    }

    header('Content-Type: ' . mime_for($path));
    header('Content-Length: ' . filesize($path));

    if ($cacheSeconds > 0) {
        header('Cache-Control: public, max-age=' . $cacheSeconds);
    } else {
        header('Cache-Control: no-store, no-cache, must-revalidate');
    }

    readfile($path);
    return true;
}

function serve_404(string $message = '404 Not Found'): bool
{
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    echo $message;
    return true;
}

function serve_json_404(): bool
{
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'not_found']);
    return true;
}

// ============================================
// 1. СЛУЖЕБНЫЕ ПУТИ — ЗАКРЫТЫ
// ============================================

if (preg_match('#^/(backend|admin)(/|$)#', $uri)) {
    return serve_404();
}

// ============================================
// 2. /api/* → backend/api/*.php
// ============================================

if (preg_match('#^/api(?:/(.*))?$#', $uri, $m)) {
    $rel = $m[1] ?? '';

    if ($rel === '' || !preg_match('/\.php$/i', $rel)) {
        return serve_json_404();
    }

    $file = $API_DIR . '/' . $rel;

    if (!is_file($file)) {
        return serve_json_404();
    }

    require $file;
    return true;
}

// ============================================
// 3. /data/* → backend/data/*
// ============================================

if (preg_match('#^/data(?:/(.*))?$#', $uri, $m)) {
    $rel = $m[1] ?? '';

    if ($rel === '') {
        return serve_404();
    }

    // Жёсткая защита служебных файлов
    if (preg_match('/\.(db|sqlite|sqlite3|db-wal|db-shm|log|env|bak|old|swp|tmp)$/i', $rel)) {
        return serve_404();
    }

    // Белый список расширений
    if (!preg_match('/\.(json|jpg|jpeg|png|webp|avif|gif|svg|ico)$/i', $rel)) {
        return serve_404();
    }

    $file = $DATA_DIR . '/' . $rel;

    if (!is_file($file)) {
        return serve_404();
    }

    $cache = preg_match('/\.(jpg|jpeg|png|webp|avif|gif|svg|ico)$/i', $rel) ? 86400 : 0;

    return serve_file($file, $cache);
}

// ============================================
// 4. ВСЁ ОСТАЛЬНОЕ → frontend/
// ============================================

if ($uri === '/' || $uri === '') {
    $index = $FRONTEND . '/index.html';
    if (is_file($index)) {
        return serve_file($index);
    }
    return serve_404();
}

$file = $FRONTEND . $uri;

if (is_file($file)) {
    if (preg_match('/\.php$/i', $file)) {
        return serve_404();
    }

    $cache = 0;
    if (preg_match('/\.(jpg|jpeg|png|webp|avif|gif|svg|ico|woff|woff2|ttf|otf)$/i', $file)) {
        $cache = 86400;
    } elseif (preg_match('/\.(css|js)$/i', $file)) {
        $cache = 300;
    }

    return serve_file($file, $cache);
}

if (is_dir($file)) {
    $index = rtrim($file, '/\\') . '/index.html';
    if (is_file($index)) {
        return serve_file($index);
    }
}

// SPA-fallback
$index = $FRONTEND . '/index.html';
if (is_file($index)) {
    return serve_file($index);
}

return serve_404();