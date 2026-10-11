// ============================================
// data.js — Загрузка данных LSYSTEM
// Источник: /data/data.json
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ЗАГРУЗКА
//   2. ГЕТТЕРЫ
//   3. ФИЛЬТРАЦИЯ ПРОДУКТОВ
//   4. УТИЛИТЫ (resolveImage, formatPrice, discount)
// ============================================

const DATA_URL = '/data/data.json';

let _data = null;
let _promise = null;

// ============================================
// 1. ЗАГРУЗКА
// ============================================

/**
 * Загрузить данные. Кешируется в памяти.
 * @returns {Promise<object>}
 */
export async function load() {
  if (_data) return _data;
  if (_promise) return _promise;

  _promise = fetch(DATA_URL, { cache: 'no-cache' })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((json) => {
      _data = json;
      return json;
    })
    .catch((err) => {
      console.error('[data.load] failed', DATA_URL, err?.message);
      _promise = null;
      throw err;
    });

  return _promise;
}

// ============================================
// 2. ГЕТТЕРЫ
// ============================================

export function getData()          { return _data; }
export function getCategories()    { return _data?.categories    ?? []; }
export function getSubcategories() { return _data?.subcategories ?? []; }
export function getProducts()      { return _data?.products      ?? []; }
export function getPartners()      { return _data?.partners      ?? []; }
export function getFaq()           { return _data?.faq           ?? []; }
export function getSocial()        { return _data?.social        ?? []; }

/**
 * Продукт по ID.
 * @param {string|number} id
 * @returns {object|null}
 */
export function getProductById(id) {
  return getProducts().find((p) => String(p.id) === String(id)) ?? null;
}

/**
 * Подкатегории для категории.
 * @param {string} categoryId
 * @returns {object[]}
 */
export function getSubcategoriesFor(categoryId) {
  if (!categoryId || categoryId === 'all') return [];
  return getSubcategories()
    .filter((s) => s.categoryId === categoryId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/**
 * Максимальная цена среди товаров (для слайдера).
 * @returns {number}
 */
export function getMaxPrice() {
  const products = getProducts();
  if (!products.length) return 500000;
  const max = products.reduce((acc, p) => Math.max(acc, Number(p.price) || 0), 0);
  return Math.max(1000, Math.ceil(max / 1000) * 1000);
}

// ============================================
// 3. ФИЛЬТРАЦИЯ ПРОДУКТОВ
// ============================================

/**
 * Фильтрация товаров — единая точка для каталога и hero.
 * @param {object} [filters]
 * @param {string} [filters.categoryId='all']
 * @param {string|null} [filters.subcategoryId]
 * @param {number} [filters.maxPrice=Infinity]
 * @param {boolean} [filters.isNew=false]
 * @param {boolean} [filters.inStock=true] — по умолчанию скрываем отсутствующие
 * @param {string} [filters.search='']
 * @returns {object[]}
 */
export function filterProducts(filters = {}) {
  let list = [...getProducts()];
  const {
    categoryId = 'all',
    subcategoryId = null,
    maxPrice = Infinity,
    isNew = false,
    inStock = true,
    search = '',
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
  }

  // Подкатегория фильтруется независимо от того, выбрана ли категория
  if (subcategoryId) {
    list = list.filter((p) => p.subcategoryId === subcategoryId);
  }

  if (isNew)   list = list.filter((p) => p.isNew === true);
  if (inStock) list = list.filter((p) => p.inStock !== false);

  if (Number.isFinite(maxPrice)) {
    list = list.filter((p) => (Number(p.price) || 0) <= maxPrice);
  }

  return list;
}

// ============================================
// 4. УТИЛИТЫ
// ============================================

/**
 * Путь к изображению.
 * - абсолютный (/...) → как есть
 * - http(s):// → как есть
 * - data: → как есть
 * - иначе → /data/images/...
 * @param {string|null} path
 * @returns {string|null}
 */
export function resolveImage(path) {
  if (!path) return null;
  if (path.startsWith('/') || path.startsWith('http') || path.startsWith('data:')) return path;
  return `/data/images/${path}`;
}

/**
 * Формат цены: 49900 → "49 900 ₽"
 * @param {number} num
 * @returns {string}
 */
export function formatPrice(num) {
  const n = Number(num);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
}

/**
 * Скидка в процентах: (49900, 59900) → 17
 * @param {number} price
 * @param {number} oldPrice
 * @returns {number|null}
 */
export function getDiscountPercent(price, oldPrice) {
  if (!oldPrice || oldPrice <= price) return null;
  return Math.round((1 - price / oldPrice) * 100);
}

/**
 * Есть ли скидка у товара.
 * @param {object} product
 * @returns {boolean}
 */
export function hasDiscount(product) {
  return !!(product?.oldPrice && product.oldPrice > product.price);
}