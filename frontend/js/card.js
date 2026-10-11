// ============================================
// card.js — Страница товара LSYSTEM
// ============================================

import * as Data from './data.js';
import * as Cart from './cart.js';
import * as Fav from './favorites.js';
import { getIcon, toast, escapeHtml, imageWithFallback, hydrateImageFallbacks } from './ui.js';

// ============================================
// СОСТОЯНИЕ
// ============================================

const state = {
  product: null,
  galleryIndex: 0,
  initialized: false
};

// ============================================
// УТИЛИТЫ
// ============================================

function getProductIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id');
}

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

function imageOrFallback(src, alt, iconKey) {
  return imageWithFallback(src, alt, iconKey || 'cassette');
}

// ============================================
// РЕНДЕР
// ============================================

function renderNotFound() {
  const container = document.getElementById('productPage');
  if (!container) return;

  container.innerHTML = `
    <div class="product-wrapper">
      <div class="product-breadcrumb">
        <a href="/">Главная</a>
        <span>›</span>
        <a href="/#catalog">Каталог</a>
      </div>
      <div class="product-not-found">
        <h2>Товар не найден</h2>
        <p>Извините, но товар с указанным ID не существует.</p>
        <a href="/#catalog" class="product-back-link">Вернуться в каталог</a>
      </div>
    </div>
  `;
}

function renderProduct(product) {
  const container = document.getElementById('productPage');
  if (!container) return;

  const title = product.title || 'Без названия';
  const desc = product.fullDescription || product.description || '';

  const price = Data.formatPrice(product.price);
  const oldPrice = product.oldPrice && product.oldPrice > product.price
    ? Data.formatPrice(product.oldPrice)
    : null;
  const discount = Data.getDiscountPercent(product.price, product.oldPrice);

  const isNew = !!product.isNew;
  const inStock = product.inStock !== false;
  const brand = product.brand || 'LSYSTEM';
  const model = product.model || '';

  const galleryRaw = Array.isArray(product.gallery) && product.gallery.length
    ? product.gallery
    : [product.image];
  const gallery = galleryRaw
    .map((g) => Data.resolveImage(g))
    .filter(Boolean);

  const hasGallery = gallery.length > 0;
  if (!hasGallery) gallery.push(null);

  const iconKey = 'cassette';

  const galleryMainHtml = imageOrFallback(gallery[0], title, iconKey);

  const thumbsHtml = gallery.map((img, i) => `
    <div class="product-gallery-item${i === 0 ? ' active' : ''}" data-index="${i}">
      ${imageOrFallback(img, title, iconKey)}
    </div>
  `).join('');

  let specsHtml = '';
  const specs = product.specs && typeof product.specs === 'object' ? product.specs : {};
  if (Object.keys(specs).length > 0) {
    specsHtml = `
      <div class="product-specs">
        <h3 class="product-specs-title">Характеристики</h3>
        ${Object.entries(specs)
          .filter(([, v]) => v !== null && v !== undefined && v !== '')
          .map(([k, v]) => `
            <div class="product-spec-item">
              <span class="product-spec-label">${escapeHtml(k)}</span>
              <span class="product-spec-value">${escapeHtml(String(v))}</span>
            </div>
          `).join('')}
      </div>
    `;
  }

  let featuresHtml = '';
  if (Array.isArray(product.features) && product.features.length) {
    featuresHtml = `
      <div class="product-features">
        <h3 class="product-features-title">Особенности</h3>
        <ul class="product-features-list">
          ${product.features.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  const newBadge = isNew
    ? '<span class="product-badge product-badge--new">Новинка</span>'
    : '';

  const stockHtml = inStock
    ? `<span class="product-stock product-stock--in">${getIcon('check')}<span>В наличии</span></span>`
    : `<span class="product-stock product-stock--out">${getIcon('xCircle')}<span>Нет в наличии</span></span>`;

  const isFav = Fav.isFavorite(product.id);

  container.innerHTML = `
    <div class="product-wrapper">

      <div class="product-breadcrumb">
        <a href="/">Главная</a>
        <span>›</span>
        <a href="/#catalog">Каталог</a>
        <span>›</span>
        <span class="product-breadcrumb-current">${escapeHtml(title)}</span>
      </div>

      <div class="product-layout">

        <div class="product-gallery">
          <div class="product-gallery-main" id="galleryMain">
            ${galleryMainHtml}
          </div>
          <div class="product-gallery-thumbs" id="galleryThumbs">
            ${thumbsHtml}
          </div>
        </div>

        <div class="product-info">

          <div class="product-header">
            <h1 class="product-title">${escapeHtml(title)}</h1>
            <div class="product-meta">
              ${newBadge}
              ${stockHtml}
            </div>
            ${(brand || model) ? `<div class="product-brand">${escapeHtml(brand)}${model ? ' · ' + escapeHtml(model) : ''}</div>` : ''}
          </div>

          <div class="product-price-block">
            <div class="product-price-discount">
              <span class="product-price-current">${price}</span>
              ${oldPrice ? `<span class="product-price-old">${oldPrice}</span>` : ''}
              ${discount ? `<span class="product-price-badge">-${discount}%</span>` : ''}
            </div>
            ${oldPrice
              ? `<div class="product-price-note">Выгода: ${Data.formatPrice(product.oldPrice - product.price)}</div>`
              : ''}
          </div>

          <div class="product-description">
            <p>${escapeHtml(desc)}</p>
          </div>

          <div class="product-actions">
            <button class="product-buy-btn" type="button" id="buyBtn" data-id="${product.id}">
              ${getIcon('cart')}
              <span>Купить</span>
            </button>
            <button class="product-fav-btn${isFav ? ' active' : ''}" type="button" id="favBtn" data-id="${product.id}" aria-label="В избранное">
              ${getIcon(isFav ? 'heartFilled' : 'heart')}
            </button>
          </div>

          ${specsHtml}
          ${featuresHtml}

        </div>
      </div>
    </div>
  `;

  hydrateIcons(container);
  hydrateImageFallbacks(container);

  bindGallery();
  bindBuyButton();
  bindFavButton();
}

// ============================================
// ГАЛЕРЕЯ
// ============================================

function bindGallery() {
  const thumbs = document.querySelectorAll('.product-gallery-thumbs .product-gallery-item');
  const main = document.getElementById('galleryMain');
  if (!thumbs.length || !main) return;

  const product = state.product;
  const galleryRaw = Array.isArray(product.gallery) && product.gallery.length
    ? product.gallery
    : [product.image];
  const gallery = galleryRaw.map((g) => Data.resolveImage(g)).filter(Boolean);
  const hasGallery = gallery.length > 0;
  if (!hasGallery) gallery.push(null);
  const iconKey = 'cassette';

  thumbs.forEach((thumb) => {
    thumb.addEventListener('click', function () {
      thumbs.forEach((t) => t.classList.remove('active'));
      this.classList.add('active');

      const idx = parseInt(this.dataset.index, 10);
      state.galleryIndex = idx;

      const src = gallery[idx];
      main.innerHTML = imageOrFallback(src, product.title, iconKey);
      hydrateIcons(main);
      hydrateImageFallbacks(main);

      main.style.transform = 'scale(0.97)';
      setTimeout(() => { main.style.transform = 'scale(1)'; }, 150);
    });
  });
}

// ============================================
// КУПИТЬ
// ============================================

function bindBuyButton() {
  const btn = document.getElementById('buyBtn');
  if (!btn) return;

  btn.addEventListener('click', async (e) => {
    e.preventDefault();
    const id = btn.dataset.id;

    btn.style.transform = 'scale(0.92)';
    setTimeout(() => { btn.style.transform = ''; }, 150);

    await Cart.addToCart(id);
    toast('Товар добавлен в корзину', 'success', 2000);
  });
}

// ============================================
// ИЗБРАННОЕ
// ============================================

function bindFavButton() {
  const btn = document.getElementById('favBtn');
  if (!btn) return;

  btn.addEventListener('click', async (e) => {
    e.preventDefault();
    const id = btn.dataset.id;
    const added = await Fav.toggleFavorite(id);

    btn.classList.toggle('active', added);
    btn.innerHTML = getIcon(added ? 'heartFilled' : 'heart');

    btn.style.transform = 'scale(0.85)';
    setTimeout(() => { btn.style.transform = ''; }, 150);

    toast(added ? 'Добавлено в избранное' : 'Убрано из избранного', 'info', 1800);
  });

  document.addEventListener('lsystem:favorites-changed-ui', () => {
    const id = btn.dataset.id;
    const isFav = Fav.isFavorite(id);
    btn.classList.toggle('active', isFav);
    btn.innerHTML = getIcon(isFav ? 'heartFilled' : 'heart');
  });
}

// ============================================
// ЗАПУСК
// ============================================

async function init() {
  try {
    await Data.load();
  } catch (e) {
    console.error('[card.js] Не удалось загрузить данные:', e);
  }

  hydrateIcons();

  const id = getProductIdFromUrl();
  const product = id ? Data.getProductById(id) : null;

  if (!product) {
    renderNotFound();
    state.initialized = true;
    return;
  }

  state.product = product;
  renderProduct(product);
  state.initialized = true;

  document.title = `${product.title} — LSYSTEM`;
}

function bootstrap() {
  if (document.getElementById('header-placeholder')?.children.length) {
    init();
  } else {
    document.addEventListener('lsystem:components-ready', init, { once: true });
    setTimeout(() => {
      if (!state.initialized) init();
    }, 1500);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}