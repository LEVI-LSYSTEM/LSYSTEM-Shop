// ============================================
// partners.js — Страница «Партнёрам» LSYSTEM
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. STATE
//   3. ИКОНКИ
//   4. ПРАЙС
//   5. МАСКА ТЕЛЕФОНА
//   6. ФОРМА
//   7. ЗАПУСК
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import * as Data from './data.js';
import {
  getIcon,
  escapeHtml,
  toast,
  apiFetch,
  imageWithFallback,
  hydrateImageFallbacks,
} from './ui.js';

// ============================================
// 2. STATE
// ============================================

const state = {
  initialized: false,
  submitting: false,
};

// ============================================
// 3. ИКОНКИ
// ============================================

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

// ============================================
// 4. ПРАЙС
// ============================================

function renderPrice() {
  const grid = document.getElementById('priceGrid');
  if (!grid) return;

  const products = Data.getProducts().slice(0, 4);

  if (!products.length) {
    grid.innerHTML = `
      <div style="grid-column:1/-1; text-align:center; padding:40px; color:var(--text-ghost);">
        Товары временно недоступны
      </div>
    `;
    return;
  }

  grid.innerHTML = products.map((p) => {
    const img = Data.resolveImage(p.image);
    const photo = imageWithFallback(img, p.title, 'cassette');

    return `
      <div class="price-card">
        <div class="photo">${photo}</div>
        <div class="title">${escapeHtml(p.title)}</div>
        <div class="price">${Data.formatPrice(p.price)}</div>
        <div class="note">розничная цена</div>
      </div>
    `;
  }).join('');

  hydrateImageFallbacks(grid);
}

// ============================================
// 5. МАСКА ТЕЛЕФОНА
// ============================================

/**
 * Форматирует ввод в +7 (XXX) XXX-XX-XX.
 * Корректно обрабатывает первую цифру: 8 → 7, 7 → 7, 9 → 7 (добавляет 7).
 */
function formatPhoneInput(raw) {
  let digits = String(raw || '').replace(/\D/g, '');

  // Нормализация первой цифры
  if (digits.length > 0) {
    if (digits[0] === '8') {
      digits = '7' + digits.slice(1);
    } else if (digits[0] === '9') {
      digits = '7' + digits;
    } else if (digits[0] !== '7') {
      // Любая другая цифра — принудительно 7 в начале
      digits = '7' + digits;
    }
  }

  // Обрезаем до 11 цифр (7 + 10)
  if (digits.length > 11) digits = digits.slice(0, 11);

  let out = '';
  if (digits.length > 0) {
    out = '+' + digits[0];
    if (digits.length > 1) out += ' (' + digits.slice(1, 4);
    if (digits.length >= 4) out += ') ' + digits.slice(4, 7);
    if (digits.length >= 7) out += '-' + digits.slice(7, 9);
    if (digits.length >= 9) out += '-' + digits.slice(9, 11);
  }
  return out;
}

function bindPhoneMask() {
  const input = document.getElementById('partnerPhone');
  if (!input) return;

  input.addEventListener('input', function () {
    const cursorWasAtEnd = this.selectionStart === this.value.length;
    const formatted = formatPhoneInput(this.value);
    this.value = formatted;
    if (cursorWasAtEnd) {
      this.setSelectionRange(formatted.length, formatted.length);
    }
  });

  input.addEventListener('focus', function () {
    if (!this.value) {
      this.value = '+7 (';
    }
  });

  input.addEventListener('blur', function () {
    const digits = this.value.replace(/\D/g, '');
    if (!digits || digits === '7') {
      this.value = '';
    }
  });
}

// ============================================
// 6. ФОРМА
// ============================================

function bindForm() {
  const form = document.getElementById('partnerForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.submitting) return;

    const phone   = String(document.getElementById('partnerPhone')?.value || '').trim();
    const name    = String(document.getElementById('partnerName')?.value || '').trim();
    const company = String(document.getElementById('partnerCompany')?.value || '').trim();
    const comment = String(document.getElementById('partnerComment')?.value || '').trim();

    if (!phone) {
      toast('Введите номер телефона', 'error');
      return;
    }

    const digits = phone.replace(/\D/g, '');
    if (digits.length < 11) {
      toast('Введите телефон полностью', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    state.submitting = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Отправляем...';
    }

    try {
      await apiFetch('/api/partners.php?action=create', {
        method: 'POST',
        body: { phone, name, company, comment },
      });
      toast('Заявка отправлена! Мы свяжемся с вами.', 'success', 3000);
      form.reset();
    } catch (err) {
      console.warn('[partners.bindForm] failed:', err?.code || err?.message);
      if (err.code === 'invalid_phone') {
        toast('Введите корректный телефон', 'error');
      } else if (err.code === 'too_many_requests') {
        toast('Слишком много заявок. Попробуйте позже.', 'error');
      } else {
        toast('Не удалось отправить заявку', 'error');
      }
    } finally {
      state.submitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Отправить заявку';
      }
    }
  });
}

// ============================================
// 7. ЗАПУСК
// ============================================

async function init() {
  if (state.initialized) return;
  state.initialized = true;

  try {
    await Data.load();
  } catch (e) {
    console.error('[partners.init] Data.load failed:', e?.message);
  }

  hydrateIcons();

  renderPrice();
  bindPhoneMask();
  bindForm();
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