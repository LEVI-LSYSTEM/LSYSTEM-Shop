// ============================================
// admin-stats.js — статистика и бейджи
// ============================================

import { adminState } from './admin-state.js';
import {
    apiFetch,
    escapeHtml,
    formatMoney,
    toast,
} from './admin-core.js';

// ============================================
// ЗАГРУЗКА
// ============================================

export async function loadStats() {
    try {
        const data = await apiFetch('/api/admin.php?action=stats');
        adminState.stats = data.stats;
    } catch (e) {
        console.error('loadStats:', e);
        toast('Не удалось загрузить статистику', 'error');
        adminState.stats = null;
    }
}

// ============================================
// РЕНДЕР ГЛАВНОЙ
// ============================================

export function renderDashboardStats() {
    const stats = adminState.stats;
    if (!stats) return;

    setText('statOrders', stats.ordersToday);
    setText('statPartnersNew', stats.partnersNew);
    setText('statProducts', stats.catalogCounts.products);
    setText('statRevenueMonth', formatMoney(stats.revenueMonth));
}

// ============================================
// РЕНДЕР РАСШИРЕННОЙ СТАТИСТИКИ
// ============================================

export function renderStatsGrid() {
    const grid = document.getElementById('statsGrid');
    if (!grid) return;

    const stats = adminState.stats;
    if (!stats) {
        grid.innerHTML = '<div class="cell-empty">Нет данных</div>';
        return;
    }

    const byStatus = stats.ordersByStatus || {};

    grid.innerHTML = `
        <div class="stats-card">
            <div class="stats-card__header">
                <span class="stats-card__icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                    </svg>
                </span>
                <span class="stats-card__title">Заказы</span>
            </div>
            <div class="stats-card__body">
                <div class="stats-row"><span class="stats-row__label">Всего</span><span class="stats-row__value">${stats.ordersTotal}</span></div>
                <div class="stats-row"><span class="stats-row__label">Сегодня</span><span class="stats-row__value stats-row__value--accent">${stats.ordersToday}</span></div>
                <div class="stats-row"><span class="stats-row__label">За неделю</span><span class="stats-row__value">${stats.ordersWeek}</span></div>
                <div class="stats-row"><span class="stats-row__label">За месяц</span><span class="stats-row__value">${stats.ordersMonth}</span></div>
                <div class="stats-row"><span class="stats-row__label">Выручка за месяц</span><span class="stats-row__value stats-row__value--accent">${formatMoney(stats.revenueMonth)}</span></div>
            </div>
        </div>

        <div class="stats-card">
            <div class="stats-card__header">
                <span class="stats-card__icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="20" x2="18" y2="10"/>
                        <line x1="12" y1="20" x2="12" y2="4"/>
                        <line x1="6" y1="20" x2="6" y2="14"/>
                    </svg>
                </span>
                <span class="stats-card__title">Заказы по статусам</span>
            </div>
            <div class="stats-card__body">
                <div class="stats-row"><span class="stats-row__label">Сборка</span><span class="stats-row__value stats-row__value--new">${byStatus['Сборка'] || 0}</span></div>
                <div class="stats-row"><span class="stats-row__label">В пути</span><span class="stats-row__value">${byStatus['В пути'] || 0}</span></div>
                <div class="stats-row"><span class="stats-row__label">Можно получать</span><span class="stats-row__value stats-row__value--stock">${byStatus['Можно получать'] || 0}</span></div>
                <div class="stats-row"><span class="stats-row__label">Получен</span><span class="stats-row__value stats-row__value--stock">${byStatus['Получен'] || 0}</span></div>
                <div class="stats-row"><span class="stats-row__label">Отменён</span><span class="stats-row__value stats-row__value--out">${byStatus['Отменён'] || 0}</span></div>
            </div>
        </div>

        <div class="stats-card">
            <div class="stats-card__header">
                <span class="stats-card__icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                    </svg>
                </span>
                <span class="stats-card__title">Каталог</span>
            </div>
            <div class="stats-card__body">
                <div class="stats-row"><span class="stats-row__label">Категорий</span><span class="stats-row__value">${stats.catalogCounts.categories}</span></div>
                <div class="stats-row"><span class="stats-row__label">Подкатегорий</span><span class="stats-row__value">${stats.catalogCounts.subcategories}</span></div>
                <div class="stats-row"><span class="stats-row__label">Товаров</span><span class="stats-row__value">${stats.catalogCounts.products}</span></div>
                <div class="stats-row"><span class="stats-row__label">FAQ</span><span class="stats-row__value">${stats.catalogCounts.faq}</span></div>
                <div class="stats-row"><span class="stats-row__label">Соц. доказательств</span><span class="stats-row__value">${stats.catalogCounts.social}</span></div>
            </div>
        </div>

        <div class="stats-card">
            <div class="stats-card__header">
                <span class="stats-card__icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                        <circle cx="9" cy="7" r="4"/>
                    </svg>
                </span>
                <span class="stats-card__title">Пользователи и партнёры</span>
            </div>
            <div class="stats-card__body">
                <div class="stats-row"><span class="stats-row__label">Пользователей</span><span class="stats-row__value">${stats.usersTotal}</span></div>
                <div class="stats-row"><span class="stats-row__label">Заявок всего</span><span class="stats-row__value">${stats.partnersTotal}</span></div>
                <div class="stats-row"><span class="stats-row__label">Новых заявок</span><span class="stats-row__value stats-row__value--new">${stats.partnersNew}</span></div>
                <div class="stats-row"><span class="stats-row__label">Заявок сегодня</span><span class="stats-row__value">${stats.partnersToday}</span></div>
            </div>
        </div>
    `;
}

// ============================================
// БЕЙДЖИ В САЙДБАРЕ
// ============================================

export function updateBadges() {
    const stats = adminState.stats;
    if (!stats) return;

    const ordersCount = (stats.ordersByStatus && stats.ordersByStatus['Сборка']) || 0;
    const ordersBadge = document.getElementById('ordersBadge');
    if (ordersBadge) {
        if (ordersCount > 0) {
            ordersBadge.textContent = ordersCount;
            ordersBadge.classList.add('is-visible');
        } else {
            ordersBadge.classList.remove('is-visible');
        }
    }

    const partnersBadge = document.getElementById('partnersBadge');
    if (partnersBadge) {
        if (stats.partnersNew > 0) {
            partnersBadge.textContent = stats.partnersNew;
            partnersBadge.classList.add('is-visible');
        } else {
            partnersBadge.classList.remove('is-visible');
        }
    }
}

// ============================================
// КНОПКА ОБНОВЛЕНИЯ
// ============================================

export function initStats() {
    const btn = document.getElementById('refreshStatsBtn');
    if (!btn) return;
    btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = 'Загрузка...';
        await loadStats();
        renderDashboardStats();
        renderStatsGrid();
        updateBadges();
        btn.disabled = false;
        btn.textContent = 'Обновить';
        toast('Статистика обновлена', 'success');
    });
}

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}