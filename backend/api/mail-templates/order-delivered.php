<?php
// Письмо: заказ доставлен
// Переменные: $order, $siteName, $siteUrl
?>
<!DOCTYPE html>
<html lang="ru">
<head><meta charset="UTF-8"><title>Заказ <?= htmlspecialchars($order['id']) ?> доставлен</title></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Inter',Arial,sans-serif;color:#e0e0e0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:linear-gradient(145deg,#1a1a1a,#0f0f0f);border-radius:24px;border:1px solid rgba(102,221,136,0.15);overflow:hidden;">

<tr><td align="center" style="padding:40px 40px 12px;">
  <div style="font-size:26px;font-weight:900;letter-spacing:4px;color:#d4b48c;"><?= htmlspecialchars($siteName) ?></div>
</td></tr>

<tr><td align="center" style="padding:8px 40px 8px;">
  <div style="width:64px;height:64px;margin:0 auto 12px;border-radius:50%;background:rgba(102,221,136,0.12);display:flex;align-items:center;justify-content:center;">
    <span style="font-size:32px;">✓</span>
  </div>
  <h1 style="margin:0;font-size:24px;font-weight:700;color:#f0ece6;text-align:center;">
    Заказ доставлен
  </h1>
</td></tr>

<tr><td style="padding:8px 40px 24px;">
  <p style="margin:0;font-size:15px;line-height:1.6;color:rgba(255,255,255,0.65);text-align:center;">
    Заказ <b style="color:#d4b48c;"><?= htmlspecialchars($order['id']) ?></b> успешно доставлен.<br>
    Спасибо, что выбрали <?= htmlspecialchars($siteName) ?>!
  </p>
</td></tr>

<tr><td align="center" style="padding:8px 40px 32px;">
  <a href="<?= htmlspecialchars($siteUrl) ?>#catalog"
     style="display:inline-block;padding:14px 36px;background:#d4b48c;color:#0a0a0a;text-decoration:none;border-radius:60px;font-weight:700;font-size:15px;">
    Перейти в каталог
  </a>
</td></tr>

<tr><td style="padding:16px 40px 24px;background:rgba(0,0,0,0.25);">
  <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.3);text-align:center;">
    © <?= date('Y') ?> <?= htmlspecialchars($siteName) ?>
  </p>
</td></tr>

</table>
</td></tr>
</table>
</body>
</html>