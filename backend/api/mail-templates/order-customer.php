<?php
// Письмо покупателю: подтверждение заказа
// Переменные: $order, $siteName, $siteUrl

$statusColors = [
    'Сборка'         => '#d4b48c',
    'В пути'         => '#66ccff',
    'Можно получать' => '#66dd88',
    'Получен'        => '#66dd88',
    'Отменён'        => '#ff4a4a',
];
$color = $statusColors[$order['status']] ?? '#d4b48c';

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
<head><meta charset="UTF-8"><title>Заказ <?= htmlspecialchars($order['id']) ?></title></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Inter',Arial,sans-serif;color:#e0e0e0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:linear-gradient(145deg,#1a1a1a,#0f0f0f);border-radius:24px;border:1px solid rgba(212,180,140,0.12);overflow:hidden;">

<tr><td align="center" style="padding:36px 40px 16px;">
  <div style="font-size:26px;font-weight:900;letter-spacing:4px;color:#d4b48c;"><?= htmlspecialchars($siteName) ?></div>
</td></tr>

<tr><td style="padding:8px 40px 4px;">
  <h1 style="margin:0;font-size:24px;font-weight:700;color:#f0ece6;text-align:center;">
    Спасибо за заказ!
  </h1>
</td></tr>

<tr><td style="padding:8px 40px 20px;">
  <p style="margin:0;font-size:14px;line-height:1.6;color:rgba(255,255,255,0.6);text-align:center;">
    Номер заказа: <b style="color:#d4b48c;"><?= htmlspecialchars($order['id']) ?></b>
  </p>
  <p style="margin:6px 0 0;font-size:14px;text-align:center;">
    Статус: <b style="color:<?= $color ?>;"><?= htmlspecialchars($order['status']) ?></b>
  </p>
</td></tr>

<tr><td style="padding:0 40px;">
  <div style="height:1px;background:rgba(212,180,140,0.12);"></div>
</td></tr>

<tr><td style="padding:20px 40px 4px;">
  <h2 style="margin:0 0 12px;font-size:15px;color:#d4b48c;text-transform:uppercase;letter-spacing:1px;">Состав заказа</h2>
  <table width="100%" cellpadding="0" cellspacing="0">
  <?php foreach ($order['items'] as $it): ?>
    <tr>
      <td style="padding:8px 0;font-size:14px;color:#e0e0e0;"><?= htmlspecialchars($it['title']) ?></td>
      <td style="padding:8px 0;font-size:14px;color:rgba(255,255,255,0.5);text-align:center;white-space:nowrap;">× <?= (int)$it['qty'] ?></td>
      <td style="padding:8px 0;font-size:14px;color:#d4b48c;text-align:right;white-space:nowrap;font-weight:600;">
        <?= number_format($it['sum'], 0, '.', ' ') ?> ₽
      </td>
    </tr>
  <?php endforeach; ?>
  </table>
</td></tr>

<tr><td style="padding:8px 40px 0;">
  <div style="height:1px;background:rgba(212,180,140,0.12);"></div>
</td></tr>

<tr><td style="padding:12px 40px 20px;">
  <table width="100%">
    <tr>
      <td style="font-size:15px;color:rgba(255,255,255,0.6);">Итого</td>
      <td style="font-size:20px;font-weight:700;color:#d4b48c;text-align:right;">
        <?= number_format($order['total'], 0, '.', ' ') ?> ₽
      </td>
    </tr>
  </table>
</td></tr>

<tr><td style="padding:0 40px 8px;">
  <h2 style="margin:0 0 10px;font-size:15px;color:#d4b48c;text-transform:uppercase;letter-spacing:1px;">Доставка</h2>
  <p style="margin:0;font-size:14px;line-height:1.7;color:rgba(255,255,255,0.75);">
    <b style="color:#f0ece6;"><?= htmlspecialchars($methodLabel) ?></b><br>
    <?php if (!empty($d['city'])):        echo htmlspecialchars($d['city']) . '<br>'; endif; ?>
    <?php if (!empty($d['postalCode'])):  echo 'Индекс: ' . htmlspecialchars($d['postalCode']) . '<br>'; endif; ?>
    <?php if (!empty($d['address'])):     echo htmlspecialchars($d['address']) . '<br>'; endif; ?>
    <?php if (!empty($d['pvz'])):         echo 'ПВЗ: ' . htmlspecialchars($d['pvz']) . '<br>'; endif; ?>
    <?php if (!empty($d['point'])):       echo htmlspecialchars($d['point']) . '<br>'; endif; ?>
  </p>
</td></tr>

<?php if (!empty($order['comment'])): ?>
<tr><td style="padding:8px 40px 0;">
  <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.5);">
    Комментарий: <?= htmlspecialchars($order['comment']) ?>
  </p>
</td></tr>
<?php endif; ?>

<tr><td align="center" style="padding:24px 40px 8px;">
  <a href="<?= htmlspecialchars($siteUrl) ?>/pages/account.html"
     style="display:inline-block;padding:14px 36px;background:#d4b48c;color:#0a0a0a;text-decoration:none;border-radius:60px;font-weight:700;font-size:15px;">
    Отследить заказ
  </a>
</td></tr>

<tr><td style="padding:20px 40px 24px;">
  <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.4);text-align:center;line-height:1.6;">
    Если у вас есть вопросы, свяжитесь с нами по телефону или email.
  </p>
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