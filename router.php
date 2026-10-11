<?php
// ============================================
// router.php — LSYSTEM Shop (локальная разработка)
// ============================================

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
$uri = preg_replace('#/+#', '/', $uri);
$uri = str_replace(["\0", '..'], '', $uri);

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
    if (!is_file($path)) return false;

    $mtime = filemtime($path);
    $size  = filesize($path);
    $etag  = '"' . md5($path . '|' . $mtime . '|' . $size) . '"';

    // 304 Not Modified
    $clientEtag = $_SERVER['HTTP_IF_NONE_MATCH'] ?? '';
    if ($clientEtag !== '' && trim($clientEtag, '"') === trim($etag, '"')) {
        http_response_code(304);
        header('ETag: ' . $etag);
        header('Cache-Control: ' . ($cacheSeconds > 0
            ? 'public, max-age=' . $cacheSeconds
            : 'no-cache, must-revalidate'));
        return true;
    }

    header('Content-Type: ' . mime_for($path));
    header('Content-Length: ' . $size);
    header('ETag: ' . $etag);
    header('Last-Modified: ' . gmdate('D, d M Y H:i:s', $mtime) . ' GMT');

    if ($cacheSeconds > 0) {
        header('Cache-Control: public, max-age=' . $cacheSeconds);
    } else {
        header('Cache-Control: no-cache, must-revalidate');
    }

    readfile($path);
    return true;
}

function serve_404(string $message = '404 Not Found'): void
{
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    echo $message;
    exit;
}

function serve_json_404(): void
{
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'not_found']);
    exit;
}

// ============================================
// 1. СЛУЖЕБНЫЕ ПУТИ — ЗАКРЫТЫ
// ============================================

if (preg_match('#^/backend(?:/|$)#', $uri)) {
    serve_404();
}

if (preg_match('#^/admin(?:/|$)#', $uri)) {
    serve_404();
}

// ============================================
// 2. /api/*.php → backend/api/*.php
//    Только файлы в корне /api/, без вложенности.
// ============================================

if (preg_match('#^/api/([a-z0-9_-]+\.php)$#i', $uri, $m)) {
    $file = $API_DIR . '/' . $m[1];
    if (!is_file($file)) {
        serve_json_404();
    }
    require $file;
    return true;
}

// Любой другой /api/* → 404
if (preg_match('#^/api(?:/|$)#', $uri)) {
    serve_json_404();
}

// ============================================
// 3. /data/* → backend/data/*
// ============================================

if (preg_match('#^/data(?:/(.*))?$#', $uri, $m)) {
    $rel = $m[1] ?? '';

    if ($rel === '') {
        serve_404();
    }

    // Whitelist: только безопасные расширения
    if (!preg_match('/\.(json|jpg|jpeg|png|webp|avif|gif|svg|ico)$/i', $rel)) {
        serve_404();
    }

    $file = $DATA_DIR . '/' . $rel;

    if (!is_file($file)) {
        serve_404();
    }

    $cache = preg_match('/\.(jpg|jpeg|png|webp|avif|gif|svg|ico)$/i', $rel) ? 86400 : 0;

    serve_file($file, $cache);
    return true;
}

// ============================================
// 4. frontend/ — ФИЗИЧЕСКИЕ ФАЙЛЫ
// ============================================

if ($uri === '/' || $uri === '') {
    $index = $FRONTEND . '/index.html';
    if (is_file($index)) {
        serve_file($index);
        return true;
    }
    serve_404();
}

$file = $FRONTEND . $uri;

if (is_file($file)) {
    if (preg_match('/\.php$/i', $file)) {
        serve_404();
    }

    $cache = 0;
    if (preg_match('/\.(jpg|jpeg|png|webp|avif|gif|svg|ico|woff|woff2|ttf|otf)$/i', $file)) {
        $cache = 86400;
    }

    serve_file($file, $cache);
    return true;
}

if (is_dir($file)) {
    $index = rtrim($file, '/\\') . '/index.html';
    if (is_file($index)) {
        serve_file($index);
        return true;
    }
}

// ============================================
// 5. ВСЁ ОСТАЛЬНОЕ — 404
//    SPA-роутинга нет — все страницы .html
// ============================================

serve_404();