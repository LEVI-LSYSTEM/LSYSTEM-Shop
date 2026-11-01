// ============================================
// cart-page.js — Корзина LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. КОНСТАНТЫ / STATE
//   3. УТИЛИТЫ
//   4. РЕНДЕР ТОВАРОВ
//   5. ДОСТАВКА
//   6. ПАНЕЛЬ СНИЗУ
//   7. ФОРМА ОФОРМЛЕНИЯ
//   8. SUBMIT
//   9. ЗАПУСК
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import * as Data from './data.js';
import * as Cart from './cart.js';
import * as Auth from './auth.js';
import {
  getIcon,
  escapeHtml,
  toast,
  imageWithFallback,
  hydrateImageFallbacks,
  plural,
  clamp,
  apiFetch,
} from './ui.js';

// ============================================
// 2. КОНСТАНТЫ / STATE
// ============================================

const DELIVERY_BASE = 300;
const QTY_MAX = 99;
const POSTPAY_THRESHOLD = 5000;

const state = {
  initialized: false,
  checkoutOpen: false,
  submitting: false,
  deliveryType: 'courier',
};

// ============================================
// 3. УТИЛИТЫ
// ============================================

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

function isValidPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

// ============================================
// 4. РЕНДЕР ТОВАРОВ
// ============================================

function renderCartList(items) {
  const list = document.getElementById('cartItemsList');
  if (!list) return;

  list.innerHTML = items.map((it) => {
    const img = Data.resolveImage(it.product.image);
    const photo = imageWithFallback(img, it.product.title, 'cassette');

    const specs = it.product.specs || {};
    const specsRows = Object.entries(specs)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => `
        <div class="cart-item__detail-row">
          <span>${escapeHtml(k)}</span>
          <b>${escapeHtml(String(v))}</b>
        </div>
      `).join('');

    const features = Array.isArray(it.product.features) ? it.product.features : [];
    const featuresRows = features.map((f) => `
      <div class="cart-item__detail-row">
        <span>${escapeHtml(f)}</span>
      </div>
    `).join('');

    const hasDetails = specsRows || featuresRows;

    return `
      <article class="cart-item" data-id="${escapeHtml(it.id)}">
        <a class="cart-item__photo" href="/pages/card.html?id=${encodeURIComponent(it.id)}" aria-label="${escapeHtml(it.product.title)}">
          ${photo}
        </a>

        <h3 class="cart-item__title">${escapeHtml(it.product.title)}</h3>

        <div class="cart-item__qty">
          <button type="button" class="cart-item__qty-btn" data-qty="dec" data-id="${escapeHtml(it.id)}" aria-label="Уменьшить">
            ${getIcon('minus')}
          </button>
          <input
            type="text"
            class="cart-item__qty-input"
            inputmode="numeric"
            value="${it.qty}"
            data-qty-input
            data-id="${escapeHtml(it.id)}"
            aria-label="Количество"
          >
          <button type="button" class="cart-item__qty-btn" data-qty="inc" data-id="${escapeHtml(it.id)}" aria-label="Увеличить">
            ${getIcon('plus')}
          </button>
        </div>

        ${hasDetails ? `
          <div class="cart-item__details" data-details>
            <button type="button" class="cart-item__details-toggle" data-details-toggle>
              <span>Детали заказа</span>
              ${getIcon('chevronDown')}
            </button>
            <div class="cart-item__details-body">
              <div class="cart-item__details-inner">
                ${specsRows}
                ${featuresRows}
              </div>
            </div>
          </div>
        ` : ''}

        <div class="cart-item__bottom">
          <span class="cart-item__sum">${Data.formatPrice(it.sum)}</span>
          <button type="button" class="cart-item__remove" data-remove="${escapeHtml(it.id)}" aria-label="Удалить">
            ${getIcon('trash')}
          </button>
        </div>
      </article>
    `;
  }).join('');

  hydrateImageFallbacks(list);
  bindItemEvents(list);
}

function bindItemEvents(list) {
  // Кол-во
  list.querySelectorAll('[data-qty]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      if (btn.dataset.qty === 'inc') await Cart.increment(id);
      else await Cart.decrement(id);
      await refresh();
    });
  });

  list.querySelectorAll('[data-qty-input]').forEach((input) => {
    input.addEventListener('change', async () => {
      const id = input.dataset.id;
      const val = clamp(parseInt(input.value.replace(/\D/g, ''), 10) || 1, 1, QTY_MAX);
      input.value = String(val);
      await Cart.setQty(id, val);
      await refresh();
    });

    input.addEventListener('blur', () => {
      const val = clamp(parseInt(input.value.replace(/\D/g, ''), 10) || 1, 1, QTY_MAX);
      input.value = String(val);
    });
  });

  // Удалить
  list.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await Cart.removeFromCart(btn.dataset.remove);
      toast('Товар удалён из сумки', 'info', 2000);
      await refresh();
    });
  });

  // Детали
  list.querySelectorAll('[data-details-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wrap = btn.closest('[data-details]');
      if (wrap) wrap.classList.toggle('is-open');
    });
  });
}

// ============================================
// 5. ДОСТАВКА
// ============================================

function bindDelivery() {
  const methods = document.querySelectorAll('input[name="deliveryType"]');
  methods.forEach((input) => {
    input.addEventListener('change', () => {
      state.deliveryType = input.value;
      updateDeliveryPlace();
    });
  });
}

function updateDeliveryPlace() {
  const label = document.getElementById('cartDeliveryLabel');
  const address = document.getElementById('cartDeliveryAddress');
  if (!label || !address) return;

  if (state.deliveryType === 'pickup') {
    label.textContent = 'Пункт самовывоза';
    address.placeholder = 'Адрес пункта или комментарий';
  } else {
    label.textContent = 'Адрес доставки';
    address.placeholder = 'Город, улица, дом, квартира';
  }
}

// ============================================
// 6. ПАНЕЛЬ СНИЗУ
// ============================================

function updateBottomBar(items) {
  const bar = document.getElementById('cartBar');
  const subtotalEl = document.getElementById('cartBarSubtotal');
  const deliveryEl = document.getElementById('cartBarDelivery');
  const totalEl = document.getElementById('cartBarTotal');
  const btn = document.getElementById('cartBarBtn');

  if (!bar) return;

  if (!items.length) {
    bar.hidden = true;
    return;
  }

  bar.hidden = false;

  const subtotal = items.reduce((s, it) => s + it.sum, 0);
  const total = subtotal + DELIVERY_BASE;

  if (subtotalEl) subtotalEl.textContent = Data.formatPrice(subtotal);
  if (deliveryEl) deliveryEl.textContent = Data.formatPrice(DELIVERY_BASE);
  if (totalEl) totalEl.textContent = Data.formatPrice(total);

  // Постоплата только при сумме < 5000
  const postpayRow = document.getElementById('checkoutPostpayMethod');
  if (postpayRow) {
    if (total >= POSTPAY_THRESHOLD) {
      postpayRow.style.display = 'none';
      const checked = document.querySelector('input[name="payment"]:checked');
      if (checked && checked.value === 'postpay') {
        const fallback = document.querySelector('input[name="payment"][value="ozon"]');
        if (fallback) fallback.checked = true;
      }
    } else {
      postpayRow.style.display = '';
    }
  }

  if (btn) {
    btn.disabled = state.submitting;
    btn.textContent = state.submitting ? 'Отправляем...' : 'Оформить';
  }
}

// ============================================
// 7. ФОРМА ОФОРМЛЕНИЯ
// ============================================

function prefillCheckoutForm() {
  const user = Auth.getUser();
  if (!user) return;

  const nameEl = document.getElementById('checkoutName');
  const phoneEl = document.getElementById('checkoutPhone');
  const emailEl = document.getElementById('checkoutEmail');
  const addressEl = document.getElementById('cartDeliveryAddress');

  if (nameEl && !nameEl.value && user.name) nameEl.value = user.name;
  if (phoneEl && !phoneEl.value && user.phone) phoneEl.value = user.phone;
  if (emailEl && !emailEl.value && user.email) emailEl.value = user.email;
  if (addressEl && !addressEl.value && (user.address || user.deliveryAddress)) {
    addressEl.value = user.address || user.deliveryAddress;
  }
}

function openCheckout() {
  const section = document.getElementById('cartCheckout');
  const btn = document.getElementById('cartBarBtn');
  if (!section) return;

  state.checkoutOpen = true;
  section.hidden = false;
  prefillCheckoutForm();

  if (btn) btn.textContent = 'Подтвердить заказ';

  // Прокрутка к форме
  setTimeout(() => {
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 50);

  // Меняем обработчик кнопки — теперь она подтверждает
  bindBarButton();
}

function closeCheckout() {
  const section = document.getElementById('cartCheckout');
  const btn = document.getElementById('cartBarBtn');
  if (!section) return;

  state.checkoutOpen = false;
  section.hidden = true;

  if (btn) btn.textContent = 'Оформить';

  bindBarButton();
}

function bindBarButton() {
  const btn = document.getElementById('cartBarBtn');
  if (!btn) return;

  // Снимаем старый обработчик — клонируем кнопку
  const fresh = btn.cloneNode(true);
  btn.parentNode.replaceChild(fresh, btn);

  fresh.addEventListener('click', () => {
    if (!state.checkoutOpen) {
      openCheckout();
    } else {
      submitOrder();
    }
  });
}

// ============================================
// 8. SUBMIT
// ============================================

function setSubmitting(flag) {
  state.submitting = flag;
  const btn = document.getElementById('cartBarBtn');
  if (btn) {
    btn.disabled = flag;
    btn.textContent = flag ? 'Отправляем...' : (state.checkoutOpen ? 'Подтвердить заказ' : 'Оформить');
  }
}

async function submitOrder() {
  if (state.submitting) return;

  const items = await Cart.getCart();
  if (!items.length) {
    toast('Сумка пуста', 'error');
    return;
  }

  const nameEl = document.getElementById('checkoutName');
  const phoneEl = document.getElementById('checkoutPhone');
  const emailEl = document.getElementById('checkoutEmail');
  const addressEl = document.getElementById('cartDeliveryAddress');
  const paymentEl = document.querySelector('input[name="payment"]:checked');

  const name = String(nameEl?.value || '').trim();
  const phone = String(phoneEl?.value || '').trim();
  const email = String(emailEl?.value || '').trim();
  const address = String(addressEl?.value || '').trim();
  const payment = paymentEl?.value || 'ozon';

  // Валидация
  if (!name || name.length < 2) {
    toast('Введите имя', 'error');
    nameEl?.focus();
    return;
  }
  if (!isValidPhone(phone)) {
    toast('Введите корректный телефон', 'error');
    phoneEl?.focus();
    return;
  }
  if (!isValidEmail(email)) {
    toast('Введите корректный email', 'error');
    emailEl?.focus();
    return;
  }
  if (state.deliveryType === 'courier' && !address) {
    toast('Введите адрес доставки', 'error');
    addressEl?.focus();
    return;
  }

  setSubmitting(true);

  try {
    const payload = {
      customer: { name, phone, email },
      delivery: {
        method: state.deliveryType,
        ...(state.deliveryType === 'courier'
          ? { address }
          : { point: address || 'Самовывоз' }),
      },
      payment,
      items: Cart.getCartItems().map((it) => ({
        id: String(it.id),
        qty: Number(it.qty) || 1,
      })),
    };

    const res = await apiFetch('/api/orders.php?action=create', {
      method: 'POST',
      body: payload,
    });

    toast('Заказ оформлен!', 'success', 3000);

    await Cart.clearCart();

    const orderId = res?.order?.id || '';
    const suffix = orderId ? `?order=${encodeURIComponent(orderId)}` : '';

    setTimeout(() => {
      window.location.href = `/pages/account.html${suffix}`;
    }, 800);
  } catch (e) {
    console.warn('[cart.submitOrder] failed:', e?.code || e?.message);

    const messages = {
      invalid_name:            'Проверьте имя',
      invalid_phone:           'Проверьте телефон',
      invalid_email:           'Проверьте email',
      invalid_customer:        'Проверьте контактные данные',
      invalid_delivery:        'Проверьте адрес',
      empty_cart:              'Сумка пуста',
      no_valid_items:          'Товары недоступны',
      csrf_failed:             'Сессия устарела. Обновите страницу',
      too_many_requests:       'Слишком много попыток. Попробуйте через минуту',
      timeout:                 'Превышено время ожидания',
      network_error:           'Нет соединения с сервером',
    };

    toast(messages[e.code] || 'Не удалось оформить заказ', 'error', 3000);
  } finally {
    setSubmitting(false);
  }
}

// ============================================
// 9. ОБНОВЛЕНИЕ
// ============================================

async function refresh() {
  const items = await Cart.getCart();

  const empty = document.getElementById('cartEmpty');
  const itemsSection = document.getElementById('cartItems');
  const deliverySection = document.getElementById('cartDelivery');

  if (!items.length) {
    if (empty) empty.hidden = false;
    if (itemsSection) itemsSection.hidden = true;
    if (deliverySection) deliverySection.hidden = true;
    closeCheckout();
    updateBottomBar([]);
    return;
  }

  if (empty) empty.hidden = true;
  if (itemsSection) itemsSection.hidden = false;
  if (deliverySection) deliverySection.hidden = false;

  renderCartList(items);
  updateBottomBar(items);
}

// ============================================
// 10. ЗАПУСК
// ============================================

async function init() {
  if (state.initialized) return;
  state.initialized = true;

  try {
    await Data.load();
  } catch (e) {
    console.error('[cart-page.init] Data.load failed:', e?.message);
  }

  try {
    await Auth.ready();
  } catch (e) {}

  await Cart.refreshAfterAuthChange();
  await Cart.ready();

  hydrateIcons();

  bindDelivery();
  updateDeliveryPlace();

  document.getElementById('checkoutCancelBtn')?.addEventListener('click', closeCheckout);

  bindBarButton();

  await refresh();

  Cart.onCartChange(refresh);
}

function bootstrap() {
  if (document.getElementById('header-placeholder')?.children.length) {
    init();
  } else {
    document.addEventListener('lsystem:components-ready', init, { once: true });
    setTimeout(() => { if (!state.initialized) init(); }, 1500);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}