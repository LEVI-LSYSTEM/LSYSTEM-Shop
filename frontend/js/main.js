// ============================================
// main.js — Главная страница LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. STATE
//   3. HERO-КАРУСЕЛЬ
//   4. НЕОН
//   5. SOCIAL PROOF
//   6. ЗАПУСК
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import * as Data from './data.js';
import * as Cart from './cart.js';
import {
  getIcon,
  toast,
  escapeHtml,
  imageWithFallback,
  hydrateImageFallbacks,
} from './ui.js';
import { mountCatalog } from './catalog.js';

// ============================================
// 2. STATE
// ============================================

const state = {
  heroProducts: [],
  heroIndex: 0,
  heroTimer: null,
  charFlickerTimer: null,
  socialTimers: [],
  initialized: false,
};

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

function clearAllTimers() {
  if (state.heroTimer) { clearInterval(state.heroTimer); state.heroTimer = null; }
  if (state.charFlickerTimer) { clearInterval(state.charFlickerTimer); state.charFlickerTimer = null; }
  state.socialTimers.forEach((t) => { try { clearInterval(t); } catch (e) {} });
  state.socialTimers = [];
}

// ============================================
// 3. HERO-КАРУСЕЛЬ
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
    const photoHtml = imageWithFallback(img, p.title, 'cassette');

    return `
      <div class="hero__card" data-id="${escapeHtml(p.id)}">
        <div class="hero__card-photo">
          ${photoHtml}
          <div class="hero__card-title">${escapeHtml(p.title)}</div>
        </div>
        <button class="hero__card-buy" type="button" data-id="${escapeHtml(p.id)}">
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
      window.location.href = `/pages/card.html?id=${encodeURIComponent(card.dataset.id)}`;
    });
  });

  slider.querySelectorAll('.hero__card-buy').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const ok = await Cart.addToCart(btn.dataset.id);
      toast(ok ? 'Товар добавлен в корзину' : 'Не удалось добавить товар',
        ok ? 'success' : 'error', 2000);
    });
  });

  dots.querySelectorAll('.hero__dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      stopHeroAuto();
      goToHeroSlide(parseInt(dot.dataset.index, 10) || 0);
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
// 4. НЕОН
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

  state.charFlickerTimer = setInterval(() => {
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
// 5. SOCIAL PROOF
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
      const ratingRaw = Number(it.rating);
      const rating = Number.isFinite(ratingRaw) ? Math.max(0, Math.min(5, ratingRaw)) : 5;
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
        <a class="social-proof__item" href="${escapeHtml(it.videoUrl || '#')}" target="_blank" rel="noopener">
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
      <div class="social-proof__item" data-img="${escapeHtml(it.imageUrl || '')}" data-title="${escapeHtml(it.title)}">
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

  const auto = () => {
    timer = setInterval(() => go(current + 1), 5000);
    state.socialTimers.push(timer);
  };
  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };

  prev?.addEventListener('click', () => { stop(); go(current - 1); auto(); });
  next?.addEventListener('click', () => { stop(); go(current + 1); auto(); });

  dots.querySelectorAll('.social-proof__dot').forEach((d) => {
    d.addEventListener('click', () => { stop(); go(parseInt(d.dataset.i, 10) || 0); auto(); });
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
    if (r.count) totalCount += Number(r.count) || 0;
    if (r.avgRating) { sumRating += Number(r.avgRating) || 0; ratingCount++; }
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
// 6. ЗАПУСК
// ============================================

async function init() {
  if (state.initialized) return;

  try {
    await Data.load();
  } catch (e) {
    console.error('[main.init] Data.load failed:', e?.message);
  }

  hydrateIcons();

  renderHeroCards();
  bindHeroControls();
  initCharFlicker();

  await mountCatalog('catalogMount');

  renderSocialProof();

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

window.addEventListener('pagehide', clearAllTimers, { once: true });