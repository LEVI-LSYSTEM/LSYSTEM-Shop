<?php
// Письмо админу: заявка партнёра
// Переменные: $request, $siteName, $siteUrl
$r = $request;
?>
<!DOCTYPE html>
<html lang="ru">
<head><meta charset="UTF-8"><title>Заявка партнёра #<?= (int)$r['id'] ?></title></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Inter',Arial,sans-serif;color:#e0e0e0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:linear-gradient(145deg,#1a1a1a,#0f0f0f);border-radius:24px;border:1px solid rgba(212,180,140,0.15);overflow:hidden;">

<tr><td style="padding:28px 36px 16px;background:rgba(212,180,140,0.05);border-bottom:1px solid rgba(212,180,140,0.1);">
  <div style="font-size:12px;letter-spacing:2px;color:#d4b48c;text-transform:uppercase;font-weight:700;">
    Заявка партнёра #<?= (int)$r['id'] ?>
  </div>
  <div style="font-size:22px;font-weight:700;color:#f0ece6;margin-top:6px;">
    <?= htmlspecialchars($r['name'] ?: 'Без имени') ?>
  </div>
</td></tr>

<tr><td style="padding:24px 36px 20px;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td style="padding:8px 0;font-size:13px;color:rgba(255,255,255,0.5);width:120px;">Телефон</td>
      <td style="padding:8px 0;font-size:15px;color:#d4b48c;font-weight:600;">
        <a href="tel:<?= htmlspecialchars($r['phone']) ?>" style="color:#d4b48c;text-decoration:none;">
          <?= htmlspecialchars($r['phone']) ?>
        </a>
      </td>
    </tr>
    <tr>
      <td style="padding:8px 0;font-size:13px;color:rgba(255,255,255,0.5);">Компания</td>
      <td style="padding:8px 0;font-size:15px;color:#e0e0e0;"><?= htmlspecialchars($r['company'] ?: '—') ?></td>
    </tr>
    <tr>
      <td style="padding:8px 0;font-size:13px;color:rgba(255,255,255,0.5);vertical-align:top;">Комментарий</td>
      <td style="padding:8px 0;font-size:14px;color:rgba(255,255,255,0.75);line-height:1.6;">
        <?= nl2br(htmlspecialchars($r['comment'] ?: '—')) ?>
      </td>
    </tr>
  </table>
</td></tr>

<tr><td style="padding:16px 36px 24px;background:rgba(0,0,0,0.25);">
  <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.4);text-align:center;">
    Получено <?= htmlspecialchars($r['createdAt']) ?> UTC
  </p>
</td></tr>

</table>
</td></tr>
</table>
</body>
</html>