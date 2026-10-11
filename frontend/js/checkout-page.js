// ============================================
// checkout-page.js — Страница оформления заказа LSYSTEM
// ============================================

import * as Data from './data.js';
import * as Cart from './cart.js';
import * as Auth from './auth.js';
import { getIcon, toast, escapeHtml, imageWithFallback, hydrateImageFallbacks } from './ui.js';

const POSTPAY_THRESHOLD = 5000;
const DELIVERY_BASE = 300;

const state = {
  initialized: false
};

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

function pluralItems(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'товар';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'товара';
  return 'товаров';
}

function formatWeight(grams) {
  if (!grams || grams <= 0) return '0 кг';
  if (grams < 1000) return `${grams} г`;
  const kg = grams / 1000;
  return `${kg.toFixed(kg < 10 ? 1 : 0)} кг`;
}

async function getTotals() {
  const cart = await Cart.getCart();

  let itemsCount = 0;
  let weight = 0;
  let subtotal = 0;
  let oldTotal = 0;

  cart.forEach((it) => {
    itemsCount += it.qty;
    weight += (it.product.weight || 0) * it.qty;
    subtotal += (it.product.price || 0) * it.qty;
    oldTotal += (it.product.oldPrice || it.product.price || 0) * it.qty;
  });

  const discount = oldTotal - subtotal;
  const total = subtotal + DELIVERY_BASE;

  return {
    cart,
    itemsCount,
    weight,
    subtotal,
    discount,
    total
  };
}

async function renderAside() {
  const itemsCountEl = document.getElementById('checkoutItemsCount');
  const weightEl = document.getElementById('checkoutItemsWeight');
  const itemsEl = document.getElementById('checkoutItems');
  const discountRow = document.getElementById('checkoutDiscountRow');
  const discountEl = document.getElementById('checkoutDiscount');
  const totalEl = document.getElementById('checkoutTotal');
  const deliveryEl = document.getElementById('checkoutDelivery');

  const { cart, itemsCount, weight, discount, total } = await getTotals();

  if (itemsCountEl) {
    itemsCountEl.textContent = `${itemsCount} ${pluralItems(itemsCount)}`;
  }
  if (weightEl) {
    weightEl.textContent = formatWeight(weight);
  }

  if (itemsEl) {
    itemsEl.innerHTML = cart.map((it) => `
      <div class="checkout-aside__item">
        <span class="checkout-aside__item-title">${escapeHtml(it.product.title)}</span>
        <span class="checkout-aside__item-qty">× ${it.qty}</span>
        <span class="checkout-aside__item-price">${Data.formatPrice(it.product.price)}</span>
      </div>
    `).join('');
  }

  if (discountRow && discountEl) {
    if (discount > 0) {
      discountRow.style.display = '';
      discountEl.textContent = `-${Data.formatPrice(discount)}`;
    } else {
      discountRow.style.display = 'none';
    }
  }

  if (deliveryEl) deliveryEl.textContent = Data.formatPrice(DELIVERY_BASE);
  if (totalEl) totalEl.textContent = Data.formatPrice(total);

  updatePostpayVisibility(total);
}

async function renderOrderList() {
  const list = document.getElementById('checkoutOrderList');
  if (!list) return;

  const cart = await Cart.getCart();

  if (!cart.length) {
    list.innerHTML = `
      <div class="checkout-order__empty">
        Корзина пуста. <a href="/pages/cart.html">Вернуться в корзину</a>
      </div>
    `;
    return;
  }

  list.innerHTML = cart.map((it) => {
    const img = Data.resolveImage(it.product.image);
    const photo = imageWithFallback(img, it.product.title, 'cassette');

    return `
      <div class="checkout-order__item">
        <div class="checkout-order__photo">${photo}</div>
        <div class="checkout-order__info">
          <div class="checkout-order__title">${escapeHtml(it.product.title)}</div>
          <div class="checkout-order__meta">
            <span>${Data.formatPrice(it.product.price)}</span>
            <span class="checkout-order__qty">× ${it.qty}</span>
          </div>
        </div>
        <div class="checkout-order__sum">${Data.formatPrice(it.sum)}</div>
      </div>
    `;
  }).join('');

  hydrateImageFallbacks(list);
}

function updatePostpayVisibility(total) {
  const block = document.getElementById('checkoutPostpayMethod');
  if (!block) return;

  const input = block.querySelector('input[name="payment"]');
  const payment = document.querySelector('input[name="payment"]:checked')?.value;

  if (total < POSTPAY_THRESHOLD) {
    block.style.display = '';
  } else {
    block.style.display = 'none';
    if (input?.checked) {
      const fallback = document.querySelector('input[name="payment"][value="ozon"]');
      if (fallback) {
        fallback.checked = true;
        updateRequiredFields();
      }
    }
  }
}

function updateRequiredFields() {
  const payment = document.querySelector('input[name="payment"]:checked')?.value;
  const phoneRequired = document.getElementById('checkoutPhoneRequired');
  const emailRequired = document.getElementById('checkoutEmailRequired');

  if (payment === 'ozon') {
    if (phoneRequired) phoneRequired.textContent = '';
    if (emailRequired) emailRequired.textContent = '';
  } else {
    if (phoneRequired) phoneRequired.textContent = '*';
    if (emailRequired) emailRequired.textContent = '(необязательно)';
  }
}

function prefillUser() {
  const user = Auth.getUser();
  if (!user) return;

  const form = document.getElementById('checkoutForm');
  if (!form) return;

  const nameInput = form.querySelector('[name="name"]');
  const emailInput = form.querySelector('[name="email"]');

  if (nameInput && !nameInput.value && user.name) nameInput.value = user.name;
  if (emailInput && !emailInput.value && user.email) emailInput.value = user.email;
}

function bindForm() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;

  form.addEventListener('change', (e) => {
    if (e.target.name === 'payment') updateRequiredFields();
  });
}

function bindChangeAddress() {
  const btn = document.getElementById('checkoutChangeAddress');
  if (!btn) return;

  btn.addEventListener('click', () => {
    toast('Изменение адреса скоро появится', 'info', 2000);
  });
}

function bindPromo() {
  const form = document.getElementById('checkoutPromoForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    toast('Промокоды временно недоступны', 'info', 2000);
  });
}

function bindSubmit() {
  const btn = document.getElementById('checkoutSubmitBtn');
  if (!btn) return;

  btn.addEventListener('click', async () => {
    const cart = await Cart.getCart();
    if (!cart.length) {
      toast('Корзина пуста', 'error');
      return;
    }

    const form = document.getElementById('checkoutForm');
    const fd = new FormData(form);

    const payment = String(fd.get('payment') || '');
    const phone = String(fd.get('phone') || '').trim();
    const address = String(fd.get('address') || '').trim();

    if (payment !== 'ozon') {
      if (!phone) {
        toast('Введите телефон', 'error');
        return;
      }
    }

    if (!address) {
      toast('Введите адрес доставки', 'error');
      return;
    }

    toast('Заказ оформлен (заглушка)', 'success', 3000);
  });
}

async function init() {
  try {
    await Data.load();
  } catch (e) {
    console.error('[checkout-page.js] Не удалось загрузить данные:', e);
  }

  await Cart.refreshAfterAuthChange();

  if (!Cart.getCartCount()) {
    window.location.replace('/pages/cart.html');
    return;
  }

  hydrateIcons();

  await renderAside();
  await renderOrderList();

  updateRequiredFields();
  bindForm();
  bindChangeAddress();
  bindPromo();
  bindSubmit();

  Cart.onCartChange(async () => {
    await renderAside();
    await renderOrderList();
  });

  state.initialized = true;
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