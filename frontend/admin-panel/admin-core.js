// ============================================
// admin-core.js — точка входа админки
// Сессия, тема, роутинг, API, модалка, тост
// ============================================

import { adminState, setCsrf, resetState } from './admin-state.js';

// ============================================
// АНТИ-ПЕТЛЯ РЕДИРЕКТОВ
// ============================================

const LOOP_KEY = 'lsystem_admin_redirect_guard';
const LOOP_WINDOW_MS = 3000;
const LOOP_MAX = 3;

function redirectOnce(url) {
    const now = Date.now();
    let guard = [];
    try {
        guard = JSON.parse(sessionStorage.getItem(LOOP_KEY) || '[]');
    } catch (e) {
        guard = [];
    }

    guard = guard.filter(t => now - t < LOOP_WINDOW_MS);

    if (guard.length >= LOOP_MAX) {
        console.error('[admin] redirect loop detected →', url);
        sessionStorage.removeItem(LOOP_KEY);
        if (document.getElementById('toasts')) {
            try { toast('Обнаружен цикл редиректов. Проверьте сессию', 'error'); } catch (e) {}
        }
        return false;
    }

    guard.push(now);
    sessionStorage.setItem(LOOP_KEY, JSON.stringify(guard));
    window.location.href = url;
    return true;
}

// ============================================
// API
// ============================================

export async function apiFetch(url, options = {}) {
    const opts = {
        method: options.method || 'GET',
        credentials: 'same-origin',
        headers: { 'Accept': 'application/json' },
    };

    if (options.body !== undefined) {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = typeof options.body === 'string'
            ? options.body
            : JSON.stringify(options.body);
    }

    if (opts.method !== 'GET' && adminState.csrf) {
        opts.headers['X-CSRF-Token'] = adminState.csrf;
    }

    let res;
    try {
        res = await fetch(url, opts);
    } catch (e) {
        console.warn('[admin] apiFetch network:', e);
        const err = new Error('network_error');
        err.status = 0;
        throw err;
    }

    let data = null;
    try {
        data = await res.json();
    } catch (e) {
        console.warn('[admin] apiFetch json:', e);
        throw new Error('bad_response');
    }

    if (!res.ok || data.ok === false) {
        const err = new Error(data.error || ('http_' + res.status));
        err.status = res.status;
        err.data = data;
        throw err;
    }

    return data;
}

// ============================================
// УТИЛИТЫ
// ============================================

export function escapeHtml(s) {
    if (s === null || s === undefined) return '';
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function formatMoney(n) {
    const v = Number(n) || 0;
    return v.toLocaleString('ru-RU') + ' ₽';
}

export function formatWeight(grams) {
    const g = Number(grams) || 0;
    if (g === 0) return '—';
    if (g < 1000) return g + ' г';
    return (g / 1000).toFixed(g % 1000 === 0 ? 0 : 2) + ' кг';
}

export function formatDate(sql) {
    if (!sql) return '—';
    let d;
    if (typeof sql === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(sql)) {
        d = new Date(sql.replace(' ', 'T') + 'Z');
    } else {
        d = new Date(sql);
    }
    if (isNaN(d.getTime())) return sql;
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${dd}.${mm}.${yyyy} ${hh}:${mi}`;
}

export function debounce(fn, wait = 300) {
    let t = null;
    return function (...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), wait);
    };
}

// ============================================
// ТОСТ
// ============================================

export function toast(message, type = 'info') {
    const container = document.getElementById('toasts');
    if (!container) return;

    const icons = {
        success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
        error:   '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
        info:    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    };

    const el = document.createElement('div');
    el.className = `admin-toast admin-toast--${type}`;
    el.innerHTML = (icons[type] || icons.info) + '<span>' + escapeHtml(message) + '</span>';
    container.appendChild(el);

    requestAnimationFrame(() => el.classList.add('is-visible'));

    setTimeout(() => {
        el.classList.remove('is-visible');
        setTimeout(() => el.remove(), 400);
    }, 3200);
}

// ============================================
// МОДАЛКА
// ============================================

let modalOverlay = null;
let modalTitle = null;
let modalBody = null;
let modalClose = null;
let modalCloseCbs = [];

export function openModal(title, html) {
    if (!modalOverlay) return;
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

export function closeModal() {
    if (!modalOverlay) return;
    modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
    runModalCloseCallbacks();
}

export function onModalClose(fn) {
    modalCloseCbs.push(fn);
}

function runModalCloseCallbacks() {
    const cbs = modalCloseCbs;
    modalCloseCbs = [];
    cbs.forEach(fn => {
        try { fn(); } catch (e) { console.warn('modal-close cb:', e); }
    });
}

// ============================================
// ТЕМА
// ============================================

function initTheme() {
    const html = document.documentElement;
    const btn = document.getElementById('themeToggle');
    if (!btn) return;

    btn.addEventListener('click', () => {
        const current = html.getAttribute('data-theme') || 'dark';
        const next = current === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-theme', next);
        localStorage.setItem('lsystem_admin_theme', next);
    });
}

// ============================================
// СЕССИЯ
// ============================================

async function checkAdminSession() {
    try {
        const data = await apiFetch('/api/auth.php?action=admin-me');
        if (!data || !data.admin) return false;
        adminState.admin = data.admin;
        setCsrf(data.csrf || '');
        return true;
    } catch (e) {
        if (e && e.message === 'admin_required') return false;
        console.warn('[admin] checkAdminSession:', e);
        return false;
    }
}

// ============================================
// СТРАНИЦА ЛОГИНА
// ============================================

function isLoginPage() {
    return !!document.getElementById('authForm') ||
           !!document.getElementById('loginBtn');
}

function initLoginPage() {
    const btn = document.getElementById('loginBtn');
    if (!btn) return;

    const emailInput    = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');
    const errorEl       = document.getElementById('loginError');

    function showError(msg) {
        if (!errorEl) return;
        errorEl.textContent = msg;
        errorEl.classList.add('show');
    }

    function hideError() {
        if (!errorEl) return;
        errorEl.classList.remove('show');
        errorEl.textContent = '';
    }

    async function doLogin() {
        hideError();

        const email    = emailInput.value.trim();
        const password = passwordInput.value;

        if (!email || !password) {
            showError('Заполните оба поля');
            return;
        }

        btn.disabled = true;
        const originalText = btn.textContent;
        btn.textContent = 'Проверка...';

        try {
            const res = await fetch('/api/auth.php?action=admin-login', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok || data.ok === false) {
                const messages = {
                    invalid_credentials: 'Неверный email или пароль',
                    too_many_requests:   'Слишком много попыток. Попробуйте позже',
                    missing_credentials: 'Заполните оба поля',
                };
                showError(messages[data.error] || 'Ошибка входа');
                btn.disabled = false;
                btn.textContent = originalText;
                return;
            }

            const token = (data.admin && data.admin.csrf) || data.csrf || '';
            if (token) setCsrf(token);

            sessionStorage.removeItem(LOOP_KEY);
            window.location.href = 'dashboard.html';
        } catch (err) {
            console.warn('[admin] login:', err);
            showError('Ошибка соединения');
            btn.disabled = false;
            btn.textContent = originalText;
        }
    }

    btn.addEventListener('click', (e) => {
        e.preventDefault();
        doLogin();
    });

    const form = document.getElementById('authForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            doLogin();
        });
    }

    [emailInput, passwordInput].forEach(inp => {
        if (!inp) return;
        inp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                doLogin();
            }
        });
    });
}

// ============================================
// DASHBOARD
// ============================================

function initDashboardNav() {
    const navLinks = document.querySelectorAll('.admin-nav__link');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const tab = link.dataset.tab;
            if (!tab) return;
            switchTab(tab);
        });
    });

    document.querySelectorAll('.admin-shortcut').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const tab = btn.dataset.tab;
            if (tab) switchTab(tab);
        });
    });
}

export function switchTab(tabName) {
    document.querySelectorAll('.admin-nav__link').forEach(l => {
        l.classList.toggle('active', l.dataset.tab === tabName);
    });
    document.querySelectorAll('.admin-tab').forEach(t => {
        t.classList.toggle('active', t.id === 'tab-' + tabName);
    });
    if (location.hash !== '#' + tabName) {
        history.replaceState(null, '', '#' + tabName);
    }
}

function initTime() {
    const el = document.getElementById('currentTime');
    if (!el) return;
    const update = () => {
        const now = new Date();
        el.textContent = now.toLocaleString('ru-RU', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
        });
    };
    update();
    setInterval(update, 1000);
}

function initLogout() {
    const btn = document.getElementById('logoutBtn');
    if (!btn) return;
    btn.addEventListener('click', async () => {
        try {
            await apiFetch('/api/auth.php?action=admin-logout', { method: 'POST', body: {} });
        } catch (e) {
            console.warn('[admin] logout:', e);
        }
        resetState();
        sessionStorage.removeItem(LOOP_KEY);
        window.location.href = 'index.html';
    });
}

// ============================================
// ЭКСПОРТЫ ДЛЯ МОДУЛЕЙ
// ============================================

export async function loadCatalogAndRender() {
    const mod = await import('./admin-catalog.js');
    await mod.loadCatalog();
    mod.renderCategories();
    mod.renderSubcategories();
    mod.renderProducts();
    mod.renderFaq();
    mod.renderSocial();
}

export async function loadOrdersAndRender() {
    const mod = await import('./admin-orders.js');
    await mod.loadOrders();
    mod.renderOrders();
}

export async function loadPartnersAndRender() {
    const mod = await import('./admin-partners.js');
    await mod.loadPartners();
    mod.renderPartners();
}

export async function loadStatsAndRender() {
    const mod = await import('./admin-stats.js');
    await mod.loadStats();
    mod.renderDashboardStats();
    mod.renderStatsGrid();
    mod.updateBadges();
}

export async function loadPromocodesAndRender() {
    const mod = await import('./admin-promocodes.js');
    await mod.loadPromocodes();
    mod.renderPromocodes();
}

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================

async function bootstrap() {
    try {
        initTheme();

        // ---- Страница логина ----
        if (isLoginPage()) {
            initLoginPage();
            return;
        }

        // ---- Дашборд ----
        modalOverlay = document.getElementById('adminModal');
        modalTitle   = document.getElementById('modalTitle');
        modalBody    = document.getElementById('modalBody');
        modalClose   = document.getElementById('modalClose');

        if (modalClose) {
            modalClose.addEventListener('click', () => closeModal());
        }
        if (modalOverlay) {
            modalOverlay.addEventListener('click', (e) => {
                if (e.target === modalOverlay) closeModal();
            });
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('active')) {
                closeModal();
            }
        });

        const ok = await checkAdminSession();
        if (!ok) {
            redirectOnce('index.html');
            return;
        }

        sessionStorage.removeItem(LOOP_KEY);

        const userEl = document.getElementById('adminUser');
        if (userEl && adminState.admin) userEl.textContent = adminState.admin.email;

        initDashboardNav();
        initTime();
        initLogout();

        // ---- Инициализация модулей (динамические импорты) ----
        const statsMod      = await import('./admin-stats.js');
        const ordersMod     = await import('./admin-orders.js');
        const partnersMod   = await import('./admin-partners.js');
        const catalogMod    = await import('./admin-catalog.js');
        const promocodesMod = await import('./admin-promocodes.js');

        // Навешиваем обработчики (init-функции)
        statsMod.initStats();
        ordersMod.initOrders();
        partnersMod.initPartners();
        catalogMod.initCatalog();
        if (typeof promocodesMod.initPromocodes === 'function') {
            promocodesMod.initPromocodes();
        }

        // ---- Первичная загрузка ----
        await Promise.allSettled([
            statsMod.loadStats().then(() => {
                statsMod.renderDashboardStats();
                statsMod.renderStatsGrid();
                statsMod.updateBadges();
            }),
            ordersMod.loadOrders().then(() => ordersMod.renderOrders()),
            partnersMod.loadPartners().then(() => partnersMod.renderPartners()),
            catalogMod.loadCatalog().then(() => {
                catalogMod.renderCategories();
                catalogMod.renderSubcategories();
                catalogMod.renderProducts();
                catalogMod.renderFaq();
                catalogMod.renderSocial();
            }),
            promocodesMod.loadPromocodes().then(() => promocodesMod.renderPromocodes()),
        ]);

        // ---- Восстановление таба из hash ----
        const hash = (location.hash || '').replace('#', '');
        if (hash) switchTab(hash);
    } catch (e) {
        console.error('[admin] bootstrap error:', e);
        if (document.getElementById('toasts')) {
            toast('Ошибка инициализации админки', 'error');
        }
    }
}

// ============================================
// СТАРТ
// ============================================

bootstrap();