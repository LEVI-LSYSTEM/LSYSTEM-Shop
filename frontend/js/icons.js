// ============================================
// icons.js — Единый набор SVG-иконок LSYSTEM
// ============================================
//
// Все иконки используют currentColor.
//
// ОГЛАВЛЕНИЕ
//   1. ТОВАРЫ (силуэты для fallback)
//   2. НАВИГАЦИЯ / ХЕДЕР
//   3. ДЕЙСТВИЯ
//   4. СТАТУСЫ / СОСТОЯНИЯ
//   5. СОЦПРУФ
//   6. ПАРТНЁРЫ
//   7. ДОП. UI (темы, меню, x, edit, filter, grid, list)
//   8. СТАТУСЫ ЗАКАЗОВ
//   9. СОЦСЕТИ
//  10. API (getIcon, setIcon)
// ============================================

export const ICONS = {
  // ===========================================
  // 1. ТОВАРЫ
  // ===========================================
  speaker: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="10" y="20" width="80" height="40" rx="6" stroke="currentColor" stroke-width="2" opacity="0.35"/>
    <circle cx="40" cy="40" r="12" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <circle cx="65" cy="35" r="6" stroke="currentColor" stroke-width="2" opacity="0.2"/>
    <path d="M30 60 L50 45 L70 60" stroke="currentColor" stroke-width="2" opacity="0.2"/>
  </svg>`,

  monitor: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="15" y="15" width="70" height="50" rx="8" stroke="currentColor" stroke-width="2" opacity="0.35"/>
    <circle cx="35" cy="40" r="10" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <circle cx="65" cy="40" r="10" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <path d="M20 20 L80 20" stroke="currentColor" stroke-width="1.5" opacity="0.2"/>
  </svg>`,

  array: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="10" y="20" width="80" height="40" rx="4" stroke="currentColor" stroke-width="2" opacity="0.35"/>
    <rect x="25" y="30" width="50" height="20" rx="2" stroke="currentColor" stroke-width="1.5" opacity="0.2"/>
    <circle cx="30" cy="40" r="6" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <circle cx="70" cy="40" r="6" stroke="currentColor" stroke-width="2" opacity="0.3"/>
  </svg>`,

  subwoofer: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="12" y="18" width="76" height="44" rx="8" stroke="currentColor" stroke-width="2" opacity="0.35"/>
    <circle cx="30" cy="40" r="12" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <circle cx="70" cy="40" r="12" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <path d="M40 30 L60 30" stroke="currentColor" stroke-width="1.5" opacity="0.2"/>
  </svg>`,

  processor: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="20" y="25" width="60" height="30" rx="6" stroke="currentColor" stroke-width="2" opacity="0.35"/>
    <circle cx="35" cy="40" r="8" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <circle cx="65" cy="40" r="8" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <path d="M30 25 L70 25" stroke="currentColor" stroke-width="1.5" opacity="0.2"/>
  </svg>`,

  studio: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="10" y="20" width="35" height="40" rx="4" stroke="currentColor" stroke-width="2" opacity="0.35"/>
    <rect x="55" y="20" width="35" height="40" rx="4" stroke="currentColor" stroke-width="2" opacity="0.35"/>
    <circle cx="27" cy="40" r="10" stroke="currentColor" stroke-width="2" opacity="0.25"/>
    <circle cx="72" cy="40" r="10" stroke="currentColor" stroke-width="2" opacity="0.25"/>
  </svg>`,

  mixer: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="10" y="25" width="80" height="30" rx="4" stroke="currentColor" stroke-width="2" opacity="0.35"/>
    <circle cx="25" cy="40" r="4" stroke="currentColor" stroke-width="2" opacity="0.25"/>
    <circle cx="40" cy="40" r="4" stroke="currentColor" stroke-width="2" opacity="0.25"/>
    <circle cx="55" cy="40" r="4" stroke="currentColor" stroke-width="2" opacity="0.25"/>
    <circle cx="70" cy="40" r="4" stroke="currentColor" stroke-width="2" opacity="0.25"/>
    <rect x="10" y="15" width="80" height="8" rx="2" stroke="currentColor" stroke-width="1.5" opacity="0.15"/>
  </svg>`,

  cable: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 40 Q30 20, 50 40 T90 40" stroke="currentColor" stroke-width="3" opacity="0.35"/>
    <circle cx="20" cy="35" r="5" stroke="currentColor" stroke-width="2" opacity="0.25"/>
    <circle cx="80" cy="35" r="5" stroke="currentColor" stroke-width="2" opacity="0.25"/>
  </svg>`,

  stand: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <line x1="20" y1="65" x2="50" y2="20" stroke="currentColor" stroke-width="3" opacity="0.35"/>
    <line x1="80" y1="65" x2="50" y2="20" stroke="currentColor" stroke-width="3" opacity="0.35"/>
    <line x1="25" y1="65" x2="75" y2="65" stroke="currentColor" stroke-width="4" opacity="0.35"/>
    <rect x="40" y="15" width="20" height="8" rx="2" stroke="currentColor" stroke-width="2" opacity="0.25"/>
  </svg>`,

  hoodie: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M25 25 L50 10 L75 25 L75 65 L25 65 Z" stroke="currentColor" stroke-width="2" opacity="0.35"/>
    <circle cx="40" cy="45" r="8" stroke="currentColor" stroke-width="2" opacity="0.2"/>
    <circle cx="60" cy="45" r="8" stroke="currentColor" stroke-width="2" opacity="0.2"/>
    <path d="M35 30 L50 22 L65 30" stroke="currentColor" stroke-width="1.5" opacity="0.2"/>
  </svg>`,

  mic: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="30" y="10" width="40" height="35" rx="8" stroke="currentColor" stroke-width="2" opacity="0.35"/>
    <line x1="40" y1="45" x2="40" y2="70" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <line x1="60" y1="45" x2="60" y2="70" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <line x1="35" y1="70" x2="65" y2="70" stroke="currentColor" stroke-width="2" opacity="0.25"/>
  </svg>`,

  panels: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="10" y="15" width="35" height="50" rx="3" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <rect x="55" y="15" width="35" height="50" rx="3" stroke="currentColor" stroke-width="2" opacity="0.3"/>
    <line x1="20" y1="30" x2="35" y2="30" stroke="currentColor" stroke-width="1.5" opacity="0.15"/>
    <line x1="20" y1="40" x2="35" y2="40" stroke="currentColor" stroke-width="1.5" opacity="0.15"/>
    <line x1="65" y1="30" x2="80" y2="30" stroke="currentColor" stroke-width="1.5" opacity="0.15"/>
    <line x1="65" y1="40" x2="80" y2="40" stroke="currentColor" stroke-width="1.5" opacity="0.15"/>
  </svg>`,

  cassette: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="8" y="14" width="84" height="52" rx="5" stroke="currentColor" stroke-width="2" opacity="0.55"/>
    <rect x="16" y="22" width="68" height="26" rx="3" stroke="currentColor" stroke-width="1.8" opacity="0.4"/>
    <circle cx="32" cy="35" r="7" stroke="currentColor" stroke-width="1.8" opacity="0.45"/>
    <circle cx="68" cy="35" r="7" stroke="currentColor" stroke-width="1.8" opacity="0.45"/>
    <circle cx="32" cy="35" r="2.5" fill="currentColor" opacity="0.35"/>
    <circle cx="68" cy="35" r="2.5" fill="currentColor" opacity="0.35"/>
    <path d="M32 35 L68 35" stroke="currentColor" stroke-width="1" opacity="0.2" stroke-dasharray="2 3"/>
    <rect x="24" y="54" width="52" height="8" rx="2" stroke="currentColor" stroke-width="1.5" opacity="0.3"/>
    <circle cx="20" cy="62" r="1.2" fill="currentColor" opacity="0.4"/>
    <circle cx="80" cy="62" r="1.2" fill="currentColor" opacity="0.4"/>
  </svg>`,

  // ===========================================
  // 2. НАВИГАЦИЯ / ХЕДЕР
  // ===========================================
  help: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
    <line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>`,

  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
  </svg>`,

  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>`,

  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>`,

  catalog: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="3" width="7" height="7" rx="1"/>
    <rect x="14" y="3" width="7" height="7" rx="1"/>
    <rect x="3" y="14" width="7" height="7" rx="1"/>
    <rect x="14" y="14" width="7" height="7" rx="1"/>
  </svg>`,

  cart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="9" cy="21" r="1"/>
    <circle cx="20" cy="21" r="1"/>
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
  </svg>`,

  bag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 8h14l1 13H4L5 8z"/>
    <path d="M9 8V6a3 3 0 0 1 6 0v2"/>
  </svg>`,

  shop: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 10h18l-1.5-6h-15L3 10z"/>
    <path d="M5 10v10h14V10"/>
    <path d="M9 20v-6h6v6"/>
    <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>
  </svg>`,

  heart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
  </svg>`,

  heartFilled: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
  </svg>`,

  logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
    <polyline points="16 17 21 12 16 7"/>
    <line x1="21" y1="12" x2="9" y2="12"/>
  </svg>`,

  login: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
    <polyline points="10 17 15 12 10 7"/>
    <line x1="15" y1="12" x2="3" y2="12"/>
  </svg>`,

  // ===========================================
  // 3. ДЕЙСТВИЯ
  // ===========================================
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="11" cy="11" r="8"/>
    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>`,

  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>`,

  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>`,

  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
    <path d="M10 11v6"/>
    <path d="M14 11v6"/>
  </svg>`,

  copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>`,

  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>`,

  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="12" y1="5" x2="12" y2="19"/>
    <line x1="5" y1="12" x2="19" y2="12"/>
  </svg>`,

  minus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="5" y1="12" x2="19" y2="12"/>
  </svg>`,

  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>`,

  filter: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
  </svg>`,

  grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="3" width="7" height="7"/>
    <rect x="14" y="3" width="7" height="7"/>
    <rect x="14" y="14" width="7" height="7"/>
    <rect x="3" y="14" width="7" height="7"/>
  </svg>`,

  list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="8" y1="6" x2="21" y2="6"/>
    <line x1="8" y1="12" x2="21" y2="12"/>
    <line x1="8" y1="18" x2="21" y2="18"/>
    <line x1="3" y1="6" x2="3.01" y2="6"/>
    <line x1="3" y1="12" x2="3.01" y2="12"/>
    <line x1="3" y1="18" x2="3.01" y2="18"/>
  </svg>`,

  arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="5" y1="12" x2="19" y2="12"/>
    <polyline points="12 5 19 12 12 19"/>
  </svg>`,

  arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="19" y1="12" x2="5" y2="12"/>
    <polyline points="12 19 5 12 12 5"/>
  </svg>`,

  chevronLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="15 18 9 12 15 6"/>
  </svg>`,

  chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>`,

  chevronDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>`,

  chevronUp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="18 15 12 9 6 15"/>
  </svg>`,

  // ===========================================
  // 4. СТАТУСЫ
  // ===========================================
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <polyline points="12 6 12 12 16 14"/>
  </svg>`,

  package: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/>
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
    <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
    <line x1="12" y1="22.08" x2="12" y2="12"/>
  </svg>`,

  truck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="1" y="3" width="15" height="13"/>
    <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
    <circle cx="5.5" cy="18.5" r="2.5"/>
    <circle cx="18.5" cy="18.5" r="2.5"/>
  </svg>`,

  checkCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
    <polyline points="22 4 12 14.01 9 11.01"/>
  </svg>`,

  xCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="15" y1="9" x2="9" y2="15"/>
    <line x1="9" y1="9" x2="15" y2="15"/>
  </svg>`,

  alertCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" y1="8" x2="12" y2="12"/>
    <line x1="12" y1="16" x2="12.01" y2="16"/>
  </svg>`,

  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" y1="16" x2="12" y2="12"/>
    <line x1="12" y1="8" x2="12.01" y2="8"/>
  </svg>`,

  star: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>`,

  starFilled: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>`,

  // ===========================================
  // 5. СОЦПРУФ
  // ===========================================
  video: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="23 7 16 12 23 17 23 7"/>
    <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
  </svg>`,

  camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
    <circle cx="12" cy="13" r="4"/>
  </svg>`,

  play: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="5 3 19 12 5 21 5 3"/>
  </svg>`,

  youtube: `<svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.5 31.5 0 0 0 0 12a31.5 31.5 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.5 31.5 0 0 0 24 12a31.5 31.5 0 0 0-.5-5.8zM9.6 15.6V8.4l6.2 3.6z"/>
  </svg>`,

  // ===========================================
  // 6. ПАРТНЁРЫ
  // ===========================================
  partnerOzon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <path d="M8 12a4 4 0 0 1 8 0"/>
    <line x1="12" y1="16" x2="12" y2="18"/>
  </svg>`,

  partnerWildberries: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 6l4 12 4-8 4 8 4-12"/>
  </svg>`,

  partnerYandex: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 2 L4 12 L12 22 L20 12 Z"/>
    <line x1="12" y1="8" x2="12" y2="16"/>
  </svg>`,

  partnerDns: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2"/>
    <path d="M7 7h5a3 3 0 0 1 0 6H7z"/>
    <line x1="7" y1="13" x2="12" y2="13"/>
  </svg>`,

  // ===========================================
  // 7. ДОП. UI
  // ===========================================
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>`,

  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="3" y1="12" x2="21" y2="12"/>
    <line x1="3" y1="6" x2="21" y2="6"/>
    <line x1="3" y1="18" x2="21" y2="18"/>
  </svg>`,

  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="5"/>
    <line x1="12" y1="1" x2="12" y2="3"/>
    <line x1="12" y1="21" x2="12" y2="23"/>
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
    <line x1="1" y1="12" x2="3" y2="12"/>
    <line x1="21" y1="12" x2="23" y2="12"/>
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
  </svg>`,

  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
  </svg>`,

  // ===========================================
  // 8. СТАТУСЫ ЗАКАЗОВ
  // ===========================================
  wrench: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
  </svg>`,

  // ===========================================
  // 9. СОЦСЕТИ
  // ===========================================
  telegram: `<svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
  </svg>`,

  whatsapp: `<svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </svg>`,
};

// ============================================
// 10. API
// ============================================

const _missingWarned = new Set();

/**
 * Получить SVG-иконку по ключу.
 * При отсутствии — логирует и возвращает fallback (help).
 * @param {string} name
 * @param {string} [className]
 * @returns {string}
 */
export function getIcon(name, className = '') {
  const svg = ICONS[name];
  if (!svg) {
    if (!_missingWarned.has(name)) {
      _missingWarned.add(name);
      console.warn(`[icons.getIcon] missing icon: "${name}" — using "help"`);
    }
    return ICONS.help;
  }
  if (!className) return svg;
  return svg.replace('<svg ', `<svg class="${className}" `);
}

/**
 * Вставить SVG внутрь DOM-элемента.
 * @param {HTMLElement} el
 * @param {string} name
 */
export function setIcon(el, name) {
  if (!el) return;
  el.innerHTML = getIcon(name);
}