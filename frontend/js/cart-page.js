// ============================================
// cart-page.js — Страница корзины LSYSTEM
// ============================================

import * as Data from './data.js';
import * as Cart from './cart.js';
import { getIcon, escapeHtml, toast, imageWithFallback, hydrateImageFallbacks } from './ui.js';
import { mountCatalog } from './catalog.js';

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

function displayPrice(product) {
  if (product.oldPrice && product.oldPrice > product.price) {
    return Data.formatPrice(product.oldPrice);
  }
  return Data.formatPrice(product.price);
}

function renderCartList(items) {
  const list = document.getElementById('cartList');
  const empty = document.getElementById('cartEmpty');
  const summaryItems = document.getElementById('cartSummaryItems');
  const totalEl = document.getElementById('cartTotal');
  const discountRow = document.getElementById('cartDiscountRow');
  const discountEl = document.getElementById('cartDiscount');

  if (!list || !empty) return;

  if (!items.length) {
    empty.style.display = '';
    list.style.display = 'none';
    list.innerHTML = '';
    if (summaryItems) summaryItems.innerHTML = '';
    if (totalEl) totalEl.textContent = '0 ₽';
    if (discountRow) discountRow.style.display = 'none';
    return;
  }

  empty.style.display = 'none';
  list.style.display = 'flex';

  list.innerHTML = items.map((it) => {
    const img = Data.resolveImage(it.product.image);
    const photo = imageWithFallback(img, it.product.title, 'cassette');
    const oldPrice = it.product.oldPrice && it.product.oldPrice > it.product.price
      ? Data.formatPrice(it.product.oldPrice)
      : null;

    return `
      <div class="cart-row" data-id="${it.id}">
        <a class="cart-row__photo" href="/pages/card.html?id=${encodeURIComponent(it.id)}" aria-label="Открыть товар">
          ${photo}
        </a>
        <div class="cart-row__info">
          <a class="cart-row__title" href="/pages/card.html?id=${encodeURIComponent(it.id)}">${escapeHtml(it.product.title)}</a>
          <div class="cart-row__price-block">
            <span class="cart-row__price">${Data.formatPrice(it.product.price)}</span>
            ${oldPrice ? `<span class="cart-row__price-old">${oldPrice}</span>` : ''}
          </div>
        </div>
        <div class="cart-row__actions">
          <div class="cart-row__qty">
            <button class="cart-row__qty-btn" type="button" data-qty="dec" data-id="${it.id}" aria-label="Уменьшить">
              ${getIcon('minus')}
            </button>
            <input class="cart-row__qty-input" type="text" inputmode="numeric" value="${it.qty}" data-qty-input data-id="${it.id}" aria-label="Количество">
            <button class="cart-row__qty-btn" type="button" data-qty="inc" data-id="${it.id}" aria-label="Увеличить">
              ${getIcon('plus')}
            </button>
          </div>
          <div class="cart-row__sum">${Data.formatPrice(it.sum)}</div>
          <button class="cart-row__remove" type="button" data-remove="${it.id}" aria-label="Удалить">
            ${getIcon('trash')}
          </button>
        </div>
      </div>
    `;
  }).join('');

  hydrateImageFallbacks(list);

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
      let val = parseInt(input.value.replace(/\D/g, ''), 10);
      if (isNaN(val) || val < 1) val = 1;
      if (val > 99) val = 99;
      input.value = val;
      await Cart.setQty(id, val);
      await refresh();
    });

    input.addEventListener('blur', () => {
      let val = parseInt(input.value.replace(/\D/g, ''), 10);
      if (isNaN(val) || val < 1) val = 1;
      if (val > 99) val = 99;
      input.value = val;
    });
  });

  list.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await Cart.removeFromCart(btn.dataset.remove);
      toast('Товар удалён из корзины', 'info', 2000);
      await refresh();
    });
  });

  const subtotal = items.reduce((s, it) => s + it.sum, 0);
  const oldTotal = items.reduce((s, it) => {
    const old = it.product.oldPrice ?? it.product.price ?? 0;
    return s + old * it.qty;
  }, 0);
  const discount = oldTotal - subtotal;
  const total = subtotal + DELIVERY_BASE;

  if (summaryItems) {
    summaryItems.innerHTML = items.map((it) => `
      <div class="cart-page__item">
        <span class="cart-page__item-title">${escapeHtml(it.product.title)}</span>
        <span class="cart-page__item-price">${displayPrice(it.product)}</span>
      </div>
    `).join('');
  }

  if (totalEl) totalEl.textContent = Data.formatPrice(total);

  if (discountRow && discountEl) {
    if (discount > 0) {
      discountRow.style.display = '';
      discountEl.textContent = `-${Data.formatPrice(discount)}`;
    } else {
      discountRow.style.display = 'none';
    }
  }
}

function bindCheckout() {
  const btn = document.getElementById('cartCheckoutBtn');
  if (!btn) return;

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!Cart.getCartCount()) {
      toast('Корзина пуста', 'error');
      return;
    }

    window.location.href = '/pages/checkout.html';
  });
}

async function refresh() {
  const items = await Cart.getCart();
  renderCartList(items);
}

async function init() {
  try {
    await Data.load();
  } catch (e) {
    console.error('[cart-page.js] Не удалось загрузить данные:', e);
  }

  hydrateIcons();
  bindCheckout();

  await refresh();

  Cart.onCartChange(refresh);

  await mountCatalog('catalogMount');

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