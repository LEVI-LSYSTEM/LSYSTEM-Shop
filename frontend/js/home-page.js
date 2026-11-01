// ============================================
// home-page.js — Главная LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. STATE
//   3. УТИЛИТЫ
//   4. РЕНДЕР
//   5. ЗАПУСК
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import { HOME_LINES } from './home-blocks.js';
import { renderLine } from './home-render.js';
import {
  hydrateImageFallbacks,
  getIcon,
} from './ui.js';

// ============================================
// 2. STATE
// ============================================

const state = {
  initialized: false,
};

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

// ============================================
// 3. РЕНДЕР
// ============================================

function renderHome() {
  const host = document.getElementById('homeGrid');
  if (!host) return;

  const lines = Array.isArray(HOME_LINES) ? HOME_LINES : [];

  const html = lines
    .map((line, i) => renderLine(line?.blocks, { lazy: i > 0 }))
    .filter(Boolean)
    .join('');

  if (!html) {
    host.innerHTML = `
      <div class="home-empty">
        <div class="home-empty__icon">${getIcon('cassette')}</div>
        <h2 class="home-empty__title">Скоро здесь будет красиво</h2>
        <p class="home-empty__text">Мы готовим новые блоки</p>
      </div>
    `;
    return;
  }

  host.innerHTML = html;

  hydrateImageFallbacks(host);
}

// ============================================
// 4. ЗАПУСК
// ============================================

async function init() {
  if (state.initialized) return;
  state.initialized = true;

  hydrateIcons();
  renderHome();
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