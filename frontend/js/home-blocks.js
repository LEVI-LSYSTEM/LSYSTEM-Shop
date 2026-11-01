// ============================================
// home-blocks.js — Данные блоков главной LSYSTEM
// ============================================
//
// Контракт блока:
//   {
//     type:  'photo' | 'photo-actions' | <новый>,
//     ratio: 'square' | 'wide' | 'tall',  // ОБЯЗАТЕЛЬНО
//     data:  { ... }                       // зависит от type
//   }
//
// Внутри data — что угодно. Рендерер типа знает, что взять.
// Добавление нового типа = новый рендерер + новый data-контракт.
// ============================================

export const HOME_LINES = [
  // ---------- Линия 1 ----------
  {
    blocks: [
      {
        type: 'photo-actions',
        ratio: 'wide',
        data: {
          image: 'hero.jpg',
          alt: 'LSYSTEM — твоя сцена везде',
          fit: 'cover',
          actions: {
            view: { label: 'Посмотреть', href: '/pages/catalog.html' },
            buy:  { label: 'Купить',     href: '/pages/catalog.html' },
          },
        },
      },
    ],
  },

  // ---------- Линия 2 ----------
  {
    blocks: [
      {
        type: 'photo',
        ratio: 'square',
        data: {
          image: 'portable.jpg',
          alt: 'Портативная',
          href: '/pages/catalog.html?cat=portable',
        },
      },
      {
        type: 'photo',
        ratio: 'square',
        data: {
          image: 'studio.jpg',
          alt: 'Студийная',
          href: '/pages/catalog.html?cat=studio',
        },
      },
      {
        type: 'photo',
        ratio: 'square',
        data: {
          image: 'accessories.jpg',
          alt: 'Аксессуары',
          href: '/pages/catalog.html?cat=accessories',
        },
      },
    ],
  },

  // ---------- Линия 3 ----------
  {
    blocks: [
      {
        type: 'photo-actions',
        ratio: 'wide',
        data: {
          image: 'promo-summer.jpg',
          alt: 'Летняя распродажа',
          fit: 'cover',
          actions: {
            view: { label: 'Посмотреть', href: '/pages/catalog.html?sale=1' },
            buy:  { label: 'Купить',     href: '/pages/catalog.html?sale=1' },
          },
        },
      },
      {
        type: 'photo',
        ratio: 'wide',
        data: {
          image: 'brand.jpg',
          alt: 'О бренде',
          href: '/pages/partners.html',
        },
      },
    ],
  },

  // ---------- Линия 4 ----------
  {
    blocks: [
      {
        type: 'photo',
        ratio: 'tall',
        data: {
          image: 'tall-1.jpg',
          alt: 'Колонка',
          href: '/pages/catalog.html',
        },
      },
      {
        type: 'photo',
        ratio: 'tall',
        data: {
          image: 'tall-2.jpg',
          alt: 'Микрофон',
          href: '/pages/catalog.html',
        },
      },
    ],
  },
];