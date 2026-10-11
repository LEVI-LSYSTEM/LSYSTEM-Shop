// ============================================
// data.js — Загрузка данных LSYSTEM
// Заменяет supabase.js + global-state.js
// Источник: /data/data.json
// ============================================

const DATA_URL = '/data/data.json';

let _data = null;
let _promise = null;

/**
 * Загрузить данные. Кешируется в памяти.
 * @returns {Promise<object>}
 */
export async function load() {
  if (_data) return _data;
  if (_promise) return _promise;

  _promise = fetch(DATA_URL, { cache: 'no-cache' })
    .then((res) => {
      if (!res.ok) throw new Error(`Ошибка загрузки данных: ${res.status}`);
      return res.json();
    })
    .then((json) => {
      _data = json;
      return json;
    })
    .catch((err) => {
      console.error('[data.js] Не удалось загрузить', DATA_URL, err);
      _promise = null;
      throw err;
    });

  return _promise;
}

// ============================================
// ГЕТТЕРЫ
// ============================================

export function getData()         { return _data; }
export function getCategories()   { return _data?.categories    ?? []; }
export function getSubcategories(){ return _data?.subcategories ?? []; }
export function getProducts()     { return _data?.products      ?? []; }
export function getPartners()     { return _data?.partners      ?? []; }
export function getFaq()          { return _data?.faq           ?? []; }
export function getSocial()       { return _data?.social        ?? []; }

export function getProductById(id) {
  return getProducts().find((p) => String(p.id) === String(id)) ?? null;
}

export function getSubcategoriesFor(categoryId) {
  if (!categoryId || categoryId === 'all') return [];
  return getSubcategories()
    .filter((s) => s.categoryId === categoryId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/**
 * Фильтрация товаров — единая точка для каталога и hero.
 * @param {object} filters
 * @param {string} [filters.categoryId]
 * @param {string|null} [filters.subcategoryId]
 * @param {number} [filters.maxPrice]
 * @param {boolean} [filters.isNew]
 * @param {boolean} [filters.inStock]
 * @param {string} [filters.search]
 */
export function filterProducts(filters = {}) {
  let list = [...getProducts()];
  const {
    categoryId = 'all',
    subcategoryId = null,
    maxPrice = Infinity,
    isNew = false,
    inStock = false,
    search = ''
  } = filters;

  if (search.trim()) {
    const q = search.toLowerCase().trim();
    list = list.filter(
      (p) =>
        (p.title ?? '').toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q)
    );
  }

  if (categoryId && categoryId !== 'all') {
    list = list.filter((p) => p.categoryId === categoryId);
    if (subcategoryId) {
      list = list.filter((p) => p.subcategoryId === subcategoryId);
    }
  }

  if (isNew)   list = list.filter((p) => p.isNew === true);
  if (inStock) list = list.filter((p) => p.inStock === true);
  list = list.filter((p) => (p.price ?? 0) <= maxPrice);

  return list;
}

// ============================================
// УТИЛИТЫ
// ============================================

/**
 * Правильный путь к изображению.
 * Если в JSON путь уже абсолютный (/...) — возвращаем как есть.
 * Если относительный — подставляем /data/images/...
 * Если пусто — возвращаем null (страница покажет fallback).
 */
export function resolveImage(path) {
  if (!path) return null;
  if (path.startsWith('/') || path.startsWith('http')) return path;
  return `/data/images/${path}`;
}

/**
 * Формат цены: 49900 → "49 900 ₽"
 */
export function formatPrice(num) {
  if (typeof num !== 'number' || isNaN(num)) return '—';
  return new Intl.NumberFormat('ru-RU').format(num) + ' ₽';
}

/**
 * Скидка в процентах: (49900, 59900) → 17
 * Возвращает null, если oldPrice <= price.
 */
export function getDiscountPercent(price, oldPrice) {
  if (!oldPrice || oldPrice <= price) return null;
  return Math.round((1 - price / oldPrice) * 100);
}

/**
 * Есть ли скидка у товара.
 */
export function hasDiscount(product) {
  return !!(product?.oldPrice && product.oldPrice > product.price);
}