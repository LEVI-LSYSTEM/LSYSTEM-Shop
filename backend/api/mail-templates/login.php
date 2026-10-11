<?php
// ============================================
// Шаблон письма: вход в LSYSTEM (magic link)
// Переменные: $link, $ttl, $siteName, $siteUrl
// ============================================
?>
<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <title>Вход в <?= htmlspecialchars($siteName, ENT_QUOTES) ?></title>
</head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Inter',Arial,sans-serif;color:#e0e0e0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:linear-gradient(145deg,#1a1a1a,#0f0f0f);border-radius:24px;border:1px solid rgba(212,180,140,0.12);overflow:hidden;">

          <!-- Логотип -->
          <tr>
            <td align="center" style="padding:40px 40px 20px;">
              <div style="font-size:32px;font-weight:900;letter-spacing:4px;color:#d4b48c;text-transform:uppercase;">
                <?= htmlspecialchars($siteName, ENT_QUOTES) ?>
              </div>
              <div style="font-size:13px;color:rgba(255,255,255,0.4);letter-spacing:2px;margin-top:6px;">
                ТВОЯ СЦЕНА ВЕЗДЕ
              </div>
            </td>
          </tr>

          <!-- Заголовок -->
          <tr>
            <td style="padding:20px 40px 8px;">
              <h1 style="margin:0;font-size:24px;font-weight:700;color:#f0ece6;text-align:center;">
                Вход в аккаунт
              </h1>
            </td>
          </tr>

          <!-- Текст -->
          <tr>
            <td style="padding:8px 40px 24px;">
              <p style="margin:0;font-size:15px;line-height:1.6;color:rgba(255,255,255,0.65);text-align:center;">
                Нажмите на кнопку ниже, чтобы войти. Ссылка действует
                <b style="color:#d4b48c;"><?= (int)$ttl ?> минут</b>.
              </p>
            </td>
          </tr>

          <!-- Кнопка -->
          <tr>
            <td align="center" style="padding:8px 40px 32px;">
              <a href="<?= htmlspecialchars($link, ENT_QUOTES) ?>"
                 style="display:inline-block;padding:16px 48px;background:#ff2e1c;color:#ffffff;text-decoration:none;border-radius:60px;font-weight:700;font-size:16px;letter-spacing:0.5px;">
                Войти в <?= htmlspecialchars($siteName, ENT_QUOTES) ?>
              </a>
            </td>
          </tr>

          <!-- Резервная ссылка -->
          <tr>
            <td style="padding:0 40px 24px;">
              <p style="margin:0 0 8px;font-size:12px;color:rgba(255,255,255,0.4);text-align:center;">
                Если кнопка не работает — скопируйте ссылку:
              </p>
              <p style="margin:0;font-size:12px;line-height:1.5;color:#d4b48c;text-align:center;word-break:break-all;">
                <a href="<?= htmlspecialchars($link, ENT_QUOTES) ?>" style="color:#d4b48c;text-decoration:none;">
                  <?= htmlspecialchars($link, ENT_QUOTES) ?>
                </a>
              </p>
            </td>
          </tr>

          <!-- Разделитель -->
          <tr>
            <td style="padding:0 40px;">
              <div style="height:1px;background:rgba(212,180,140,0.12);"></div>
            </td>
          </tr>

          <!-- Подвал -->
          <tr>
            <td style="padding:24px 40px 32px;">
              <p style="margin:0;font-size:13px;line-height:1.6;color:rgba(255,255,255,0.4);text-align:center;">
                Если вы не запрашивали вход — просто проигнорируйте это письмо.<br>
                Никому не передавайте ссылку из этого письма.
              </p>
            </td>
          </tr>

          <!-- Копирайт -->
          <tr>
            <td style="padding:16px 40px 24px;background:rgba(0,0,0,0.25);">
              <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.3);text-align:center;">
                © <?= date('Y') ?> <?= htmlspecialchars($siteName, ENT_QUOTES) ?>. Все права защищены.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>