<?php
// Письмо админу: новый заказ
// Переменные: $order, $siteName, $siteUrl
$c = $order['customer'];
$d = $order['delivery'];
$methodLabel = match ($d['method'] ?? '') {
    'courier' => 'Курьер',
    'ozon'    => 'Ozon',
    'yandex'  => 'Яндекс Доставка',
    'post'    => 'Почта России',
    'pickup'  => 'Самовывоз',
    default   => '—',
};
?>
<!DOCTYPE html>
<html lang="ru">
<head><meta charset="UTF-8"><title>Новый заказ <?= htmlspecialchars($order['id']) ?></title></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Inter',Arial,sans-serif;color:#e0e0e0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:linear-gradient(145deg,#1a1a1a,#0f0f0f);border-radius:24px;border:1px solid rgba(255,46,28,0.15);overflow:hidden;">

<tr><td style="padding:28px 36px 16px;background:rgba(255,46,28,0.05);border-bottom:1px solid rgba(255,46,28,0.1);">
  <div style="font-size:12px;letter-spacing:2px;color:#ff4a3a;text-transform:uppercase;font-weight:700;">
    Новый заказ
  </div>
  <div style="font-size:24px;font-weight:900;color:#d4b48c;letter-spacing:1px;margin-top:4px;">
    <?= htmlspecialchars($order['id']) ?>
  </div>
</td></tr>

<tr><td style="padding:24px 36px 8px;">
  <h2 style="margin:0 0 12px;font-size:14px;color:#d4b48c;text-transform:uppercase;letter-spacing:1px;">Покупатель</h2>
  <p style="margin:0;font-size:14px;line-height:1.7;color:#e0e0e0;">
    <b><?= htmlspecialchars($c['name']) ?></b><br>
    <a href="tel:<?= htmlspecialchars($c['phone']) ?>" style="color:#d4b48c;text-decoration:none;"><?= htmlspecialchars($c['phone']) ?></a><br>
    <a href="mailto:<?= htmlspecialchars($c['email']) ?>" style="color:#d4b48c;text-decoration:none;"><?= htmlspecialchars($c['email']) ?></a>
  </p>
</td></tr>

<tr><td style="padding:16px 36px 8px;">
  <h2 style="margin:0 0 12px;font-size:14px;color:#d4b48c;text-transform:uppercase;letter-spacing:1px;">Доставка — <?= htmlspecialchars($methodLabel) ?></h2>
  <p style="margin:0;font-size:14px;line-height:1.7;color:rgba(255,255,255,0.75);">
    <?php foreach ($d as $k => $v): ?>
      <?php if ($k === 'method') continue; ?>
      <b style="color:#e0e0e0;"><?= htmlspecialchars($k) ?>:</b> <?= htmlspecialchars((string)$v) ?><br>
    <?php endforeach; ?>
  </p>
</td></tr>

<tr><td style="padding:16px 36px 8px;">
  <h2 style="margin:0 0 12px;font-size:14px;color:#d4b48c;text-transform:uppercase;letter-spacing:1px;">Состав</h2>
  <table width="100%" cellpadding="0" cellspacing="0">
  <?php foreach ($order['items'] as $it): ?>
    <tr>
      <td style="padding:6px 0;font-size:14px;color:#e0e0e0;"><?= htmlspecialchars($it['title']) ?></td>
      <td style="padding:6px 0;font-size:14px;color:rgba(255,255,255,0.5);text-align:center;">× <?= (int)$it['qty'] ?></td>
      <td style="padding:6px 0;font-size:14px;color:#d4b48c;text-align:right;font-weight:600;">
        <?= number_format($it['sum'], 0, '.', ' ') ?> ₽
      </td>
    </tr>
  <?php endforeach; ?>
  </table>
  <p style="margin:16px 0 0;padding-top:12px;border-top:1px solid rgba(212,180,140,0.12);font-size:18px;font-weight:700;color:#d4b48c;text-align:right;">
    Итого: <?= number_format($order['total'], 0, '.', ' ') ?> ₽
  </p>
</td></tr>

<?php if (!empty($order['comment'])): ?>
<tr><td style="padding:16px 36px 0;">
  <h2 style="margin:0 0 8px;font-size:14px;color:#d4b48c;text-transform:uppercase;letter-spacing:1px;">Комментарий</h2>
  <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.7);"><?= htmlspecialchars($order['comment']) ?></p>
</td></tr>
<?php endif; ?>

<tr><td style="padding:24px 36px 16px;background:rgba(0,0,0,0.25);">
  <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.4);text-align:center;">
    Заказ создан <?= htmlspecialchars($order['createdAt']) ?> UTC
  </p>
</td></tr>

</table>
</td></tr>
</table>
</body>
</html>