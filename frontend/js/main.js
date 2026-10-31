// ============================================
// main.js — Главная страница LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. STATE
//   3. НЕОН
//   4. ЗАПУСК
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import { getIcon } from './ui.js';

// ============================================
// 2. STATE
// ============================================

const state = {
  charFlickerTimer: null,
  initialized: false,
};

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

function clearAllTimers() {
  if (state.charFlickerTimer) { clearInterval(state.charFlickerTimer); state.charFlickerTimer = null; }
}

// ============================================
// 3. НЕОН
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
// 4. ЗАПУСК
// ============================================

async function init() {
  if (state.initialized) return;

  hydrateIcons();

  initCharFlicker();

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