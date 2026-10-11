// ============================================
// catalog.js — Переиспользуемый модуль каталога LSYSTEM
// ============================================

import * as Data from './data.js';
import * as Cart from './cart.js';
import * as Fav from './favorites.js';
import { getIcon, toast, escapeHtml, imageWithFallback, hydrateImageFallbacks } from './ui.js';

const state = {
  categoryId: 'all',
  subcategoryId: null,
  maxPrice: 500000,
  isNew: false,
  inStock: true,
  search: '',
  visibleCount: 6,
  mounted: false
};

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.querySelector('svg')) return;
    el.innerHTML = getIcon(el.getAttribute('data-icon'));
  });
}

function renderLayout(container) {
  container.innerHTML = `
    <h2 class="catalog__title">Каталог</h2>

    <div class="catalog__categories" id="categoriesContainer"></div>
    <div class="catalog__subcategories" id="subcategoriesContainer"></div>

    <div class="catalog__filters-row">
      <div class="catalog__search-wrapper">
        <input type="text" class="catalog__search" id="searchInput" placeholder="Поиск товаров..." autocomplete="off">
        <span class="catalog__search-icon" data-icon="search"></span>
        <button class="catalog__search-clear" id="searchClear" aria-label="Очистить поиск">
          <span data-icon="close"></span>
        </button>
      </div>

      <div class="catalog__filters">
        <div class="catalog__filter-group">
          <label class="catalog__filter-label">Цена</label>
          <div class="catalog__price-slider">
            <input type="range" min="0" max="500000" value="500000" class="catalog__slider" id="priceSlider">
            <span class="catalog__price-value" id="priceValue">500 000 ₽</span>
          </div>
        </div>

        <div class="catalog__filter-group">
          <label class="catalog__filter-label">Новинки</label>
          <label class="catalog__toggle">
            <input type="checkbox" id="newOnly">
            <span class="catalog__toggle-slider"></span>
          </label>
        </div>

        <div class="catalog__filter-group">
          <label class="catalog__filter-label">В наличии</label>
          <label class="catalog__toggle">
            <input type="checkbox" id="inStockOnly" checked>
            <span class="catalog__toggle-slider"></span>
          </label>
        </div>
      </div>
    </div>

    <div class="catalog__grid" id="catalogGrid"></div>
    <button class="catalog__load-more" id="loadMore">Показать больше</button>
  `;
}

function renderCategories() {
  const container = document.getElementById('categoriesContainer');
  if (!container) return;

  const cats = Data.getCategories();

  const allBtn = `
    <button
      class="catalog__category${state.categoryId === 'all' ? ' catalog__category--active' : ''}"
      type="button"
      data-category="all"
    >
      ${getIcon('catalog')}
      <span>Все</span>
    </button>
  `;

  const catBtns = cats.map((c) => `
    <button
      class="catalog__category${c.id === state.categoryId ? ' catalog__category--active' : ''}"
      type="button"
      data-category="${c.id}"
    >
      ${getIcon(c.iconKey || 'speaker')}
      <span>${escapeHtml(c.name)}</span>
    </button>
  `).join('');

  container.innerHTML = allBtn + catBtns;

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

  const allBtn = `
    <button class="catalog__subcategory${state.subcategoryId === null ? ' catalog__subcategory--active' : ''}"
            type="button" data-sub="all">Все</button>
  `;

  const subBtns = subs.map((s) => `
    <button
      class="catalog__subcategory${state.subcategoryId === s.id ? ' catalog__subcategory--active' : ''}"
      type="button"
      data-sub="${s.id}"
    >${escapeHtml(s.name)}</button>
  `).join('');

  container.innerHTML = allBtn + subBtns;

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

    const hasOld = p.oldPrice && p.oldPrice > p.price;

    const priceHtml = `
      <span class="price-current">${Data.formatPrice(p.price)}</span>
      ${(hasOld || discount)
        ? `<span class="price-subline">
             ${hasOld ? `<span class="price-old">${Data.formatPrice(p.oldPrice)}</span>` : ''}
             ${discount ? `<span class="price-badge">${discount}%</span>` : ''}
           </span>`
        : ''}
    `;

    const ratingHtml = p.rating
      ? `<div class="catalog__item-rating">
           <span class="stars">${getIcon('starFilled')}</span>
           <span>${p.rating.toFixed(1)}</span>
           ${p.reviewsCount ? `<span class="count">(${p.reviewsCount})</span>` : ''}
         </div>`
      : '<div class="catalog__item-rating catalog__item-rating--empty" aria-hidden="true"></div>';

    const newBadgeHtml = p.isNew ? '<span class="catalog__item-badge">NEW</span>' : '';
    const favIcon = getIcon(isFav ? 'heartFilled' : 'heart');

    return `
      <div class="catalog__item" data-id="${p.id}">
        <div class="catalog__item-photo">
          ${photoHtml}
          ${newBadgeHtml}
          <button class="catalog__item-fav${isFav ? ' is-active' : ''}"
                  type="button"
                  data-fav="${p.id}"
                  aria-label="В избранное">
            ${favIcon}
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

function bindFilters() {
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

export async function mountCatalog(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  try {
    await Data.load();
  } catch (e) {
    console.error('[catalog.js] Не удалось загрузить данные:', e);
    return;
  }

  renderLayout(container);
  hydrateIcons(container);

  renderCategories();
  renderSubcategories();
  renderCatalog();
  bindFilters();

  if (!state.mounted) {
    bindFavoritesUI();
    state.mounted = true;
  }
}