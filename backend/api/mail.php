<?php
// ============================================
// mail.php — Отправка писем
// Транспорты: file (локально) / smtp (хостинг)
// ============================================

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

/**
 * Главная функция. Отправляет письмо.
 *
 * @param string      $to       Email получателя
 * @param string      $subject  Тема
 * @param string      $html     HTML-тело
 * @param string|null $text     Plain-text тело (опционально)
 * @param string|null $replyTo  Reply-To (опционально)
 */
function send_mail(
    string $to,
    string $subject,
    string $html,
    ?string $text = null,
    ?string $replyTo = null
): bool {
    $cfg = config('mail');

    if ($cfg['transport'] === 'file') {
        return mail_transport_file($to, $subject, $html, $text, $replyTo);
    }

    if ($cfg['transport'] === 'smtp') {
        return mail_transport_smtp($to, $subject, $html, $text, $replyTo);
    }

    log_error("mail: неизвестный транспорт '{$cfg['transport']}'");
    return false;
}

// ============================================
// FILE ТРАНСПОРТ (локально)
// ============================================

function mail_transport_file(
    string $to,
    string $subject,
    string $html,
    ?string $text,
    ?string $replyTo
): bool {
    $dir = __DIR__ . '/logs';
    if (!is_dir($dir)) @mkdir($dir, 0775, true);

    $site = config('site');
    $sep  = str_repeat('=', 70);
    $time = gmdate('Y-m-d H:i:s');

    $body = $text ?: strip_tags(str_replace(['<br>', '</p>'], "\n", $html));

    $entry  = "\n{$sep}\n";
    $entry .= "{$time}\n";
    $entry .= "From:    {$site['from_name']} <{$site['from_email']}>\n";
    $entry .= "To:      {$to}\n";
    $entry .= "Subject: {$subject}\n";
    if ($replyTo) $entry .= "Reply-To: {$replyTo}\n";
    $entry .= "{$sep}\n\n";
    $entry .= $body . "\n";
    $entry .= "{$sep}\n";

    $ok = @file_put_contents($dir . '/mail.log', $entry, FILE_APPEND);

    if ($ok === false) {
        log_error("mail/file: не удалось записать письмо для {$to}");
        return false;
    }

    log_info("mail/file: письмо для {$to} записано в mail.log");
    return true;
}

// ============================================
// SMTP ТРАНСПОРТ (хостинг) — подключим позже
// ============================================

function mail_transport_smtp(
    string $to,
    string $subject,
    string $html,
    ?string $text,
    ?string $replyTo
): bool {
    // Заглушка. Реализация — на этапе деплоя,
    // когда подключим PHPMailer и SMTP-креды.
    log_error('mail/smtp: транспорт пока не настроен');
    return false;
}

// ============================================
// РЕНДЕР ШАБЛОНОВ
// ============================================

/**
 * Рендерит HTML-письмо из api/mail-templates/{name}.php
 *
 * @param string $name  Имя шаблона без .php
 * @param array  $vars  Переменные, доступные внутри шаблона
 */
function render_template(string $name, array $vars = []): string
{
    $file = __DIR__ . '/mail-templates/' . $name . '.php';
    if (!file_exists($file)) {
        log_error("mail: шаблон '{$name}' не найден");
        return '';
    }

    extract($vars, EXTR_SKIP);
    ob_start();
    include $file;
    return (string)ob_get_clean();
}