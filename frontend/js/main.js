// ============================================
// main.js — Главная страница LSYSTEM
// ============================================

import * as Data from './data.js';
import * as Cart from './cart.js';
import * as Fav from './favorites.js';
import { getIcon, toast, escapeHtml, imageWithFallback, hydrateImageFallbacks } from './ui.js';

// ============================================
// СОСТОЯНИЕ
// ============================================

const state = {
  categoryId: 'all',
  subcategoryId: null,
  maxPrice: 500000,
  isNew: false,
  inStock: true,
  search: '',
  visibleCount: 6,
  heroProducts: [],
  heroIndex: 0,
  heroTimer: null,
  initialized: false
};

// ============================================
// ИКОНКИ
// ============================================

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

// ============================================
// HERO-КАРУСЕЛЬ
// ============================================

function renderHeroCards() {
  const slider = document.getElementById('cardSlider');
  const dots = document.getElementById('dotsContainer');
  if (!slider || !dots) return;

  const products = Data.getProducts().slice(0, 6);
  state.heroProducts = products;

  if (!products.length) {
    slider.innerHTML = '';
    dots.innerHTML = '';
    return;
  }

  slider.innerHTML = products.map((p) => {
    const img = Data.resolveImage(p.image);
    const discount = Data.getDiscountPercent(p.price, p.oldPrice);
    const photoHtml = imageWithFallback(img, p.title, 'cassette');

    const priceHtml = `
      <span class="price-current">${Data.formatPrice(p.price)}</span>
      ${p.oldPrice && p.oldPrice > p.price
        ? `<span class="price-old">${Data.formatPrice(p.oldPrice)}</span>`
        : ''}
      ${discount ? `<span class="price-badge">-${discount}%</span>` : ''}
    `;

    return `
      <div class="hero__card" data-id="${p.id}">
        <div class="hero__card-photo">${photoHtml}</div>
        <div class="hero__card-title">${escapeHtml(p.title)}</div>
        <div class="hero__card-desc">${escapeHtml(p.description || '')}</div>
        <div class="hero__card-price">${priceHtml}</div>
        <button class="hero__card-buy" type="button" data-id="${p.id}">
          Купить
        </button>
      </div>
    `;
  }).join('');

  hydrateImageFallbacks(slider);

  dots.innerHTML = products.map((_, i) =>
    `<span class="hero__dot${i === 0 ? ' active' : ''}" data-index="${i}"></span>`
  ).join('');

  slider.querySelectorAll('.hero__card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.hero__card-buy')) return;
      window.location.href = `/pages/card.html?id=${card.dataset.id}`;
    });
  });

  slider.querySelectorAll('.hero__card-buy').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      await Cart.addToCart(btn.dataset.id);
      toast('Товар добавлен в корзину', 'success', 2000);
    });
  });

  dots.querySelectorAll('.hero__dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      stopHeroAuto();
      goToHeroSlide(parseInt(dot.dataset.index, 10));
      startHeroAuto();
    });
  });

  goToHeroSlide(0);
  startHeroAuto();
}

function goToHeroSlide(index) {
  const slider = document.getElementById('cardSlider');
  const dots = document.getElementById('dotsContainer');
  if (!slider || !dots) return;

  const total = state.heroProducts.length;
  if (!total) return;

  if (index < 0) index = total - 1;
  if (index >= total) index = 0;

  state.heroIndex = index;
  slider.style.transform = `translateX(-${index * 100}%)`;

  dots.querySelectorAll('.hero__dot').forEach((d, i) => {
    d.classList.toggle('active', i === index);
  });
}

function nextHeroSlide() { goToHeroSlide(state.heroIndex + 1); }
function prevHeroSlide() { goToHeroSlide(state.heroIndex - 1); }

function startHeroAuto() {
  stopHeroAuto();
  if (state.heroProducts.length > 1) {
    state.heroTimer = setInterval(nextHeroSlide, 4000);
  }
}

function stopHeroAuto() {
  if (state.heroTimer) {
    clearInterval(state.heroTimer);
    state.heroTimer = null;
  }
}

function bindHeroControls() {
  const prevBtn = document.getElementById('prevCard');
  const nextBtn = document.getElementById('nextCard');

  prevBtn?.addEventListener('click', () => {
    stopHeroAuto();
    prevHeroSlide();
    startHeroAuto();
  });

  nextBtn?.addEventListener('click', () => {
    stopHeroAuto();
    nextHeroSlide();
    startHeroAuto();
  });

  const wrapper = document.querySelector('.hero__card-wrapper');
  if (wrapper) {
    wrapper.addEventListener('mouseenter', stopHeroAuto);
    wrapper.addEventListener('mouseleave', startHeroAuto);
  }

  const slider = document.getElementById('cardSlider');
  if (slider) {
    let startX = 0;
    slider.addEventListener('touchstart', (e) => {
      startX = e.changedTouches[0].screenX;
      stopHeroAuto();
    }, { passive: true });

    slider.addEventListener('touchend', (e) => {
      const diff = startX - e.changedTouches[0].screenX;
      if (Math.abs(diff) > 40) {
        if (diff > 0) nextHeroSlide();
        else prevHeroSlide();
      }
      startHeroAuto();
    }, { passive: true });
  }
}

// ============================================
// НЕОН
// ============================================

function initCharFlicker() {
  const chars = document.querySelectorAll('.hero__char');
  if (!chars.length) return;

  const toggle = (el) => el.classList.toggle('off');

  const schedule = (char, index) => {
    const delay = (5 + Math.random() * 10) * 1000;
    setTimeout(() => {
      const count = Math.floor(Math.random() * 2) + 1;
      let done = 0;
      const flick = () => {
        if (done >= count) return schedule(char, index);
        toggle(char);
        done++;
        setTimeout(flick, 80 + Math.random() * 150);
      };
      flick();
    }, delay);
  };

  chars.forEach((c, i) => setTimeout(() => schedule(c, i), 400 + i * 250));

  setInterval(() => {
    if (Math.random() < 0.12) {
      chars.forEach((c) => {
        if (Math.random() < 0.25) {
          toggle(c);
          setTimeout(() => toggle(c), 100 + Math.random() * 130);
        }
      });
    }
  }, 8000);
}

// ============================================
// КАТАЛОГ
// ============================================

function renderCategories() {
  const container = document.getElementById('categoriesContainer');
  if (!container) return;

  const cats = Data.getCategories();
  container.innerHTML = cats.map((c) => `
    <button
      class="catalog__category${c.id === state.categoryId ? ' catalog__category--active' : ''}"
      type="button"
      data-category="${c.id}"
    >
      ${getIcon(c.iconKey || 'speaker')}
      <span>${escapeHtml(c.name)}</span>
    </button>
  `).join('');

  container.querySelectorAll('[data-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.categoryId = btn.dataset.category;
      state.subcategoryId = null;
      state.visibleCount = 6;
      renderCategories();
      renderSubcategories();
      renderCatalog();
    });
  });
}

function renderSubcategories() {
  const container = document.getElementById('subcategoriesContainer');
  if (!container) return;

  const subs = Data.getSubcategoriesFor(state.categoryId);

  if (!subs.length) {
    container.style.display = 'none';
    container.innerHTML = '';
    return;
  }

  container.style.display = 'flex';
  container.innerHTML = `
    <button class="catalog__subcategory${state.subcategoryId === null ? ' catalog__subcategory--active' : ''}"
            type="button" data-sub="all">Все</button>
    ${subs.map((s) => `
      <button
        class="catalog__subcategory${state.subcategoryId === s.id ? ' catalog__subcategory--active' : ''}"
        type="button"
        data-sub="${s.id}"
      >${escapeHtml(s.name)}</button>
    `).join('')}
  `;

  container.querySelectorAll('[data-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.subcategoryId = btn.dataset.sub === 'all' ? null : btn.dataset.sub;
      state.visibleCount = 6;
      renderSubcategories();
      renderCatalog();
    });
  });
}

function renderCatalog() {
  const grid = document.getElementById('catalogGrid');
  const loadMore = document.getElementById('loadMore');
  if (!grid) return;

  const filtered = Data.filterProducts({
    categoryId: state.categoryId,
    subcategoryId: state.subcategoryId,
    maxPrice: state.maxPrice,
    isNew: state.isNew,
    inStock: state.inStock,
    search: state.search
  });

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="catalog__empty">
        <div class="catalog__empty-icon">${getIcon('search')}</div>
        <h3>Товаров не найдено</h3>
        <p>Попробуйте изменить параметры поиска или фильтры</p>
      </div>
    `;
    if (loadMore) loadMore.classList.add('hidden');
    return;
  }

  const toShow = filtered.slice(0, state.visibleCount);

  grid.innerHTML = toShow.map((p) => {
    const img = Data.resolveImage(p.image);
    const discount = Data.getDiscountPercent(p.price, p.oldPrice);
    const isFav = Fav.isFavorite(p.id);
    const photoHtml = imageWithFallback(img, p.title, 'cassette');

    const priceHtml = `
      <span class="price-main">
        ${p.oldPrice && p.oldPrice > p.price
          ? `<span class="price-old">${Data.formatPrice(p.oldPrice)}</span>`
          : ''}
        <span class="price-current">${Data.formatPrice(p.price)}</span>
      </span>
      ${discount ? `<span class="price-badge">-${discount}%</span>` : ''}
    `;

    const ratingHtml = p.rating
      ? `<div class="catalog__item-rating">
           <span class="stars">${getIcon('starFilled')}</span>
           <span>${p.rating.toFixed(1)}</span>
           ${p.reviewsCount ? `<span class="count">(${p.reviewsCount})</span>` : ''}
         </div>`
      : '<div class="catalog__item-rating catalog__item-rating--empty" aria-hidden="true"></div>';

    return `
      <div class="catalog__item" data-id="${p.id}">
        <div class="catalog__item-photo">
          ${photoHtml}
          ${p.isNew ? '<span class="catalog__item-badge">NEW</span>' : ''}
          <button class="catalog__item-fav${isFav ? ' is-active' : ''}"
                  type="button"
                  data-fav="${p.id}"
                  aria-label="В избранное">
            ${getIcon(isFav ? 'heartFilled' : 'heart')}
          </button>
        </div>
        <div class="catalog__item-title">${escapeHtml(p.title)}</div>
        <div class="catalog__item-desc">${escapeHtml(p.description || '')}</div>
        <div class="catalog__item-price-wrapper">${priceHtml}</div>
        ${ratingHtml}
        <button class="catalog__item-buy" type="button" data-id="${p.id}">Купить</button>
      </div>
    `;
  }).join('');

  hydrateImageFallbacks(grid);

  grid.querySelectorAll('.catalog__item').forEach((item) => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('.catalog__item-buy')) return;
      if (e.target.closest('.catalog__item-fav')) return;
      window.location.href = `/pages/card.html?id=${item.dataset.id}`;
    });
  });

  grid.querySelectorAll('.catalog__item-buy').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      await Cart.addToCart(btn.dataset.id);
      toast('Товар добавлен в корзину', 'success', 2000);
    });
  });

  grid.querySelectorAll('.catalog__item-fav').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = btn.dataset.fav;
      const added = await Fav.toggleFavorite(id);
      btn.classList.toggle('is-active', added);
      btn.innerHTML = getIcon(added ? 'heartFilled' : 'heart');
      toast(added ? 'Добавлено в избранное' : 'Убрано из избранного', 'info', 1800);
    });
  });

  if (loadMore) {
    if (filtered.length > state.visibleCount) {
      loadMore.classList.remove('hidden');
      loadMore.textContent = `Показать ещё (${filtered.length - state.visibleCount})`;
    } else {
      loadMore.classList.add('hidden');
    }
  }
}

function bindCatalogFilters() {
  const search = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');

  search?.addEventListener('input', () => {
    state.search = search.value;
    state.visibleCount = 6;
    if (searchClear) searchClear.style.display = search.value ? 'block' : 'none';
    renderCatalog();
  });

  searchClear?.addEventListener('click', () => {
    if (search) search.value = '';
    state.search = '';
    state.visibleCount = 6;
    if (searchClear) searchClear.style.display = 'none';
    renderCatalog();
  });

  const slider = document.getElementById('priceSlider');
  const priceValue = document.getElementById('priceValue');

  slider?.addEventListener('input', () => {
    state.maxPrice = parseInt(slider.value, 10);
    if (priceValue) priceValue.textContent = Data.formatPrice(state.maxPrice);
    state.visibleCount = 6;
    renderCatalog();
  });

  if (priceValue) priceValue.textContent = Data.formatPrice(state.maxPrice);

  const newOnly = document.getElementById('newOnly');
  newOnly?.addEventListener('change', () => {
    state.isNew = newOnly.checked;
    state.visibleCount = 6;
    renderCatalog();
  });

  const inStockOnly = document.getElementById('inStockOnly');
  inStockOnly?.addEventListener('change', () => {
    state.inStock = inStockOnly.checked;
    state.visibleCount = 6;
    renderCatalog();
  });

  const loadMore = document.getElementById('loadMore');
  loadMore?.addEventListener('click', () => {
    state.visibleCount += 6;
    renderCatalog();
  });
}

// ============================================
// SOCIAL PROOF
// ============================================

function renderSocialBlock(trackId, dotsId, items, type) {
  const track = document.getElementById(trackId);
  const dots = document.getElementById(dotsId);
  if (!track || !dots) return;

  if (!items || !items.length) {
    track.innerHTML = `
      <div class="social-proof__item" style="cursor:default;justify-content:center;">
        <div class="social-proof__empty">
          <div class="icon">${getIcon(type === 'video' ? 'video' : 'camera')}</div>
          <span>Нет записей</span>
        </div>
      </div>
    `;
    dots.innerHTML = '';
    return;
  }

  track.innerHTML = items.map((it) => {
    if (type === 'customer-review') {
      const rating = Math.max(0, Math.min(5, Number(it.rating) || 0));
      const stars = Array.from({ length: 5 }, (_, index) =>
        getIcon(index < rating ? 'starFilled' : 'star')
      ).join('');

      return `
        <article class="social-proof__item social-proof__customer-review">
          <div class="customer-review__topline">
            <div class="customer-review__rating" aria-label="Оценка: ${rating} из 5">${stars}</div>
            <div class="customer-review__author">${escapeHtml(it.author || 'Клиент LSYSTEM')}</div>
            <div class="customer-review__product">${escapeHtml(it.product || 'Оборудование LSYSTEM')}</div>
          </div>
          <blockquote class="customer-review__text">«${escapeHtml(it.text || '')}»</blockquote>
        </article>
      `;
    }

    if (type === 'video') {
      const img = it.imageUrl
        ? imageWithFallback(it.imageUrl, it.title, 'video')
        : getIcon('video');
      return `
        <a class="social-proof__item" href="${it.videoUrl || '#'}" target="_blank" rel="noopener">
          <div class="thumb">
            ${img}
            <div class="play-overlay">${getIcon('play')}</div>
          </div>
          <div class="info">
            <div class="title">${escapeHtml(it.title)}</div>
            <div class="desc">${escapeHtml(it.author || 'Блогер')} · ${escapeHtml(it.platform || 'YouTube')}</div>
          </div>
        </a>
      `;
    }

    const img = it.imageUrl
      ? imageWithFallback(it.imageUrl, it.title, 'camera')
      : getIcon('camera');
    return `
      <div class="social-proof__item" data-img="${it.imageUrl || ''}" data-title="${escapeHtml(it.title)}">
        <div class="thumb">${img}</div>
        <div class="info">
          <div class="title">${escapeHtml(it.title)}</div>
          <div class="desc">${escapeHtml(it.description || 'Установка LSYSTEM')}</div>
        </div>
      </div>
    `;
  }).join('');

  hydrateImageFallbacks(track);

  dots.innerHTML = items.map((_, i) =>
    `<span class="social-proof__dot${i === 0 ? ' active' : ''}" data-i="${i}"></span>`
  ).join('');

  initSocialCarousel(trackId, dotsId);
}

function initSocialCarousel(trackId, dotsId) {
  const track = document.getElementById(trackId);
  const dots = document.getElementById(dotsId);
  const block = track?.closest('.social-proof__block');
  if (!track || !dots) return;

  const total = track.children.length;
  if (total <= 1) {
    dots.style.display = 'none';
    return;
  }

  const wrapId = trackId.replace('Track', 'Carousel');
  const prev = document.querySelector(`#${wrapId} .social-proof__nav-btn--prev`);
  const next = document.querySelector(`#${wrapId} .social-proof__nav-btn--next`);
  let current = 0;
  let timer = null;

  const go = (i) => {
    if (i < 0) i = total - 1;
    if (i >= total) i = 0;
    current = i;
    track.style.transform = `translateX(-${i * 100}%)`;
    dots.querySelectorAll('.social-proof__dot').forEach((d, idx) => {
      d.classList.toggle('active', idx === i);
    });
  };

  const auto = () => { timer = setInterval(() => go(current + 1), 5000); };
  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };

  prev?.addEventListener('click', () => { stop(); go(current - 1); auto(); });
  next?.addEventListener('click', () => { stop(); go(current + 1); auto(); });

  dots.querySelectorAll('.social-proof__dot').forEach((d) => {
    d.addEventListener('click', () => { stop(); go(parseInt(d.dataset.i, 10)); auto(); });
  });

  block?.addEventListener('mouseenter', stop);
  block?.addEventListener('mouseleave', auto);

  go(0);
  auto();
}

function renderSocialProof() {
  const all = Data.getSocial();
  const videos = all.filter((s) => s.type === 'video' && s.isActive !== false);
  const installs = all.filter((s) => s.type === 'installation' && s.isActive !== false);
  const reviews = all.filter((s) => s.type === 'review' && s.isActive !== false);
  const customerReviews = all
    .filter((s) => s.type === 'customer-review' && s.isActive !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  renderSocialBlock('videoTrack', 'videoDots', videos, 'video');
  renderSocialBlock('installTrack', 'installDots', installs, 'installation');
  renderSocialBlock('customerReviewsTrack', 'customerReviewsDots', customerReviews, 'customer-review');

  const container = document.getElementById('reviewsContainer');
  if (!container) return;

  if (!reviews.length) {
    container.innerHTML = `
      <div class="social-proof__empty">
        <div class="icon">${getIcon('star')}</div>
        <span>Отзывы скоро появятся</span>
      </div>
    `;
    return;
  }

  let totalCount = 0;
  let sumRating = 0;
  let ratingCount = 0;
  reviews.forEach((r) => {
    if (r.count) totalCount += r.count;
    if (r.avgRating) { sumRating += r.avgRating; ratingCount++; }
  });
  const avg = ratingCount ? sumRating / ratingCount : 0;
  const fullStars = Math.round(avg);
  const starsHtml = Array.from({ length: 5 }, (_, i) =>
    getIcon(i < fullStars ? 'starFilled' : 'star')
  ).join('');

  container.innerHTML = `
    <div class="social-proof__reviews">
      <div class="big-number">${totalCount || 0}</div>
      <div class="big-label">отзывов на всех площадках</div>
      <div class="stars-big">${starsHtml}</div>
      <div class="rating-text">Средний рейтинг: ${avg.toFixed(1)}</div>
    </div>
  `;
}

// ============================================
// СОБЫТИЯ
// ============================================

function bindFavoritesUI() {
  document.addEventListener('lsystem:favorites-changed-ui', () => {
    document.querySelectorAll('.catalog__item-fav').forEach((btn) => {
      const id = btn.dataset.fav;
      const isFav = Fav.isFavorite(id);
      btn.classList.toggle('is-active', isFav);
      btn.innerHTML = getIcon(isFav ? 'heartFilled' : 'heart');
    });
  });
}

// ============================================
// ЗАПУСК
// ============================================

async function init() {
  try {
    await Data.load();
  } catch (e) {
    console.error('[main.js] Не удалось загрузить данные:', e);
  }

  hydrateIcons();

  renderHeroCards();
  bindHeroControls();
  initCharFlicker();

  renderCategories();
  renderSubcategories();
  renderCatalog();
  bindCatalogFilters();

  renderSocialProof();

  bindFavoritesUI();

  state.initialized = true;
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