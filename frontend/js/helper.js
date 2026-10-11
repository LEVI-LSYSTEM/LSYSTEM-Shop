// ============================================
// helper.js — Страница помощи LSYSTEM
// Список тем (topic) → ответ с деталями.
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ИМПОРТЫ
//   2. STATE
//   3. РЕНДЕР КАТЕГОРИЙ
//   4. РЕНДЕР ОТВЕТА
//   5. ПОИСК
//   6. ЗАПУСК
// ============================================

// ============================================
// 1. ИМПОРТЫ
// ============================================

import * as Data from './data.js';
import { getIcon, escapeHtml } from './ui.js';

// ============================================
// 2. STATE
// ============================================

const state = {
  faq: [],
  activeTopic: null,
  initialized: false,
};

// ============================================
// 3. РЕНДЕР КАТЕГОРИЙ
// ============================================

function renderCategories() {
  const list = document.getElementById('helpCategories');
  if (!list) return;

  const faq = state.faq;

  if (!faq.length) {
    list.innerHTML = `<li class="no-categories">Нет доступных категорий</li>`;
    return;
  }

  list.innerHTML = faq.map((item, i) => `
    <li data-topic="${escapeHtml(item.topic)}"${i === 0 ? ' class="active"' : ''}>
      ${escapeHtml(item.topic)}
    </li>
  `).join('');

  list.querySelectorAll('li[data-topic]').forEach((li) => {
    li.addEventListener('click', () => {
      list.querySelectorAll('li').forEach((x) => x.classList.remove('active'));
      li.classList.add('active');
      renderAnswer(li.dataset.topic);

      const search = document.getElementById('helpSearch');
      if (search) search.value = '';
    });
  });

  if (faq.length) {
    state.activeTopic = faq[0].topic;
    renderAnswer(faq[0].topic);
  }
}

// ============================================
// 4. РЕНДЕР ОТВЕТА
// ============================================

function renderAnswer(topic) {
  const titleEl = document.getElementById('answerTitle');
  const bodyEl = document.getElementById('answerBody');
  if (!titleEl || !bodyEl) return;

  const item = state.faq.find((f) => f.topic === topic);
  if (!item) {
    titleEl.textContent = 'Информация отсутствует';
    bodyEl.innerHTML = `<p class="helper-answers-text" style="color:var(--text-ghost);">По этой теме пока нет информации.</p>`;
    return;
  }

  titleEl.textContent = item.title;

  const detailsHtml = Array.isArray(item.details) && item.details.length
    ? `
      <div class="helper-answers-details">
        ${item.details.map((d) => `
          <div class="helper-answers-detail">
            <span class="helper-answers-detail-label">${escapeHtml(d.label)}</span>
            <span class="helper-answers-detail-value">${escapeHtml(d.value)}</span>
          </div>
        `).join('')}
      </div>
    `
    : '';

  bodyEl.innerHTML = `
    <p class="helper-answers-text">${escapeHtml(item.content)}</p>
    ${detailsHtml}
  `;

  state.activeTopic = topic;
}

// ============================================
// 5. ПОИСК
// ============================================

function bindSearch() {
  const input = document.getElementById('helpSearch');
  if (!input) return;

  input.addEventListener('input', () => {
    const query = input.value.toLowerCase().trim();
    const items = document.querySelectorAll('.helper-categories li[data-topic]');
    const titleEl = document.getElementById('answerTitle');
    const bodyEl = document.getElementById('answerBody');

    if (!query) {
      items.forEach((li) => { li.style.display = ''; });
      if (state.activeTopic) renderAnswer(state.activeTopic);
      return;
    }

    let firstMatch = null;

    items.forEach((li) => {
      const topic = li.dataset.topic;
      const item = state.faq.find((f) => f.topic === topic);
      const haystack = [
        topic,
        item?.title ?? '',
        item?.content ?? '',
      ].join(' ').toLowerCase();

      const match = haystack.includes(query);
      li.style.display = match ? '' : 'none';

      if (match && !firstMatch) firstMatch = li;
    });

    if (firstMatch) {
      items.forEach((x) => x.classList.remove('active'));
      firstMatch.classList.add('active');
      renderAnswer(firstMatch.dataset.topic);
    } else if (titleEl && bodyEl) {
      titleEl.textContent = 'Ничего не найдено';
      bodyEl.innerHTML = `<p class="helper-answers-text" style="color:var(--text-ghost);">Попробуйте изменить запрос</p>`;
    }
  });
}

// ============================================
// 6. ЗАПУСК
// ============================================

async function init() {
  if (state.initialized) return;
  state.initialized = true;

  try {
    await Data.load();
  } catch (e) {
    console.error('[helper.init] Data.load failed:', e?.message);
  }

  // Гидратация иконок
  document.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });

  state.faq = Data.getFaq();

  renderCategories();
  bindSearch();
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