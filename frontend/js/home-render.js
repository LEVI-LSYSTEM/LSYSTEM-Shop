// ============================================
// home-render.js — Рендерер блоков главной LSYSTEM
// ============================================
//
// API блока (обязательный контракт):
//   {
//     type:   string,   // зарегистрированный тип
//     ratio:  string,   // 'square' | 'wide' | 'tall'  — ОБЯЗАТЕЛЬНО
//     data:   object,   // произвольные данные для рендерера типа
//   }
//
// Всё, что нужно рендереру типа — лежит в `data`.
// `ratio` — единственное, что платформа гарантирует.
// ============================================

import { escapeHtml, getIcon } from './ui.js';
import { resolveImage } from './data.js';

// ---------- API-контракт ----------
const RATIOS = new Set(['square', 'wide', 'tall']);

export function validateBlock(block) {
  if (!block || typeof block !== 'object') {
    return { ok: false, reason: 'block_not_object' };
  }
  if (!block.type || typeof block.type !== 'string') {
    return { ok: false, reason: 'missing_type' };
  }
  if (!RATIOS.has(block.ratio)) {
    return { ok: false, reason: `invalid_ratio:${block.ratio}` };
  }
  if (!block.data || typeof block.data !== 'object') {
    return { ok: false, reason: 'missing_data' };
  }
  return { ok: true };
}

function ratioClass(ratio) {
  return `home-block--ratio-${ratio}`;
}

// ============================================
// РЕНДЕРЕРЫ ПО ТИПАМ
// ============================================

/**
 * type: 'photo'
 * data: { image, alt?, href?, fit? }
 */
function renderPhoto(block, ctx = {}) {
  const d = block.data || {};
  const image = resolveImage(d.image);
  const alt = d.alt || '';
  const href = d.href || '';
  const fit = d.fit === 'contain' ? 'contain' : 'cover';

  const inner = image
    ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(alt)}" loading="${ctx.lazy ? 'lazy' : 'eager'}" data-fallback-icon="cassette">`
    : `<span class="home-photo__fallback">${getIcon('cassette')}</span>`;

  const classes = [
    'home-block',
    'home-block--photo',
    `home-block--fit-${fit}`,
    ratioClass(block.ratio),
  ].join(' ');

  if (href) {
    return `<a class="${classes}" href="${escapeHtml(href)}" aria-label="${escapeHtml(alt)}">${inner}</a>`;
  }
  return `<div class="${classes}">${inner}</div>`;
}

/**
 * type: 'photo-actions'
 * data: { image, alt?, fit?, actions?: { view?: {label,href}, buy?: {label,href} } }
 */
function renderPhotoActions(block, ctx = {}) {
  const d = block.data || {};
  const image = resolveImage(d.image);
  const alt = d.alt || '';
  const fit = d.fit === 'contain' ? 'contain' : 'cover';

  const view = d.actions?.view;
  const buy  = d.actions?.buy;

  const buttons = [];

  if (view?.label) {
    buttons.push(`
      <a class="home-photo-actions__btn home-photo-actions__btn--view"
         href="${escapeHtml(view.href || '#')}"
         data-action="view">
        ${escapeHtml(view.label)}
      </a>
    `);
  }

  if (buy?.label) {
    buttons.push(`
      <a class="home-photo-actions__btn home-photo-actions__btn--buy"
         href="${escapeHtml(buy.href || '#')}"
         data-action="buy">
        ${escapeHtml(buy.label)}
      </a>
    `);
  }

  const img = image
    ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(alt)}" loading="${ctx.lazy ? 'lazy' : 'eager'}" data-fallback-icon="cassette">`
    : `<span class="home-photo-actions__fallback">${getIcon('cassette')}</span>`;

  const classes = [
    'home-block',
    'home-block--photo-actions',
    `home-block--fit-${fit}`,
    ratioClass(block.ratio),
  ].join(' ');

  return `
    <div class="${classes}">
      ${img}
      <div class="home-photo-actions__overlay">
        <div class="home-photo-actions__buttons">
          ${buttons.join('')}
        </div>
      </div>
    </div>
  `;
}

// ============================================
// РЕЕСТР ТИПОВ
// ============================================

export const BLOCK_TYPES = {
  'photo':         renderPhoto,
  'photo-actions': renderPhotoActions,
};

// ============================================
// ПУБЛИЧНОЕ API
// ============================================

export function renderBlock(block, ctx = {}) {
  const check = validateBlock(block);
  if (!check.ok) {
    console.warn('[home-render] invalid block:', check.reason, block);
    return '';
  }
  const fn = BLOCK_TYPES[block.type];
  if (!fn) {
    console.warn('[home-render] unknown block type:', block.type);
    return '';
  }
  return fn(block, ctx);
}

export function renderLine(blocks, ctx = {}) {
  if (!Array.isArray(blocks) || !blocks.length) return '';

  const rendered = blocks
    .map((b, i) => renderBlock(b, { ...ctx, lazy: ctx.lazy ?? i > 0 }))
    .filter(Boolean);

  if (!rendered.length) return '';

  const cells = rendered
    .map((html) => `<div class="home-line__cell">${html}</div>`)
    .join('');

  return `<div class="home-line" data-count="${rendered.length}">${cells}</div>`;
}