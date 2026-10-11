// ============================================
// admin-orders.js — заказы
// ============================================

import { adminState } from './admin-state.js';
import {
    apiFetch,
    escapeHtml,
    formatMoney,
    formatDate,
    toast,
    openModal,
    closeModal,
    loadStatsAndRender,
} from './admin-core.js';

const ORDER_STATUSES = ['Сборка', 'В пути', 'Можно получать', 'Получен', 'Отменён'];

const STATUS_CLASS = {
    'Сборка':         'badge--info',
    'В пути':         'badge--info',
    'Можно получать': 'badge--in-stock',
    'Получен':        'badge--in-stock',
    'Отменён':        'badge--out-stock',
};

const DELIVERY_LABELS = {
    courier: 'Курьер',
    ozon:    'Ozon',
    yandex:  'Яндекс Доставка',
    post:    'Почта России',
    pickup:  'Самовывоз',
};

// ============================================
// ЗАГРУЗКА
// ============================================

export async function loadOrders() {
    const status = adminState.orderFilter || '';
    const limit  = adminState.orderLimit || 50;
    const offset = adminState.orderOffset || 0;

    const params = new URLSearchParams({
        action: 'orders',
        limit: String(limit),
        offset: String(offset),
    });
    if (status) params.set('status', status);

    try {
        const data = await apiFetch('/api/admin.php?' + params.toString());
        adminState.orders = data.orders || [];
    } catch (e) {
        console.error('loadOrders:', e);
        toast('Не удалось загрузить заказы', 'error');
        adminState.orders = [];
    }
}

// ============================================
// РЕНДЕР
// ============================================

export function renderOrders() {
    const tbody = document.getElementById('ordersBody');
    if (!tbody) return;

    const orders = adminState.orders;

    if (!orders.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="cell-empty">Заказов нет</td></tr>';
        renderPagination();
        return;
    }

    tbody.innerHTML = orders.map(o => {
        const customer = o.customer || {};
        const statusClass = STATUS_CLASS[o.status] || 'badge--muted';
        return `
            <tr>
                <td><code>${escapeHtml(o.id)}</code></td>
                <td class="cell-nowrap">${escapeHtml(formatDate(o.createdAt))}</td>
                <td>
                    <div>${escapeHtml(customer.name || '—')}</div>
                    <div class="cell-muted">${escapeHtml(customer.phone || '')}</div>
                </td>
                <td>${o.itemsCount}</td>
                <td class="cell-nowrap">${formatMoney(o.total)}</td>
                <td><span class="badge ${statusClass}">${escapeHtml(o.status)}</span></td>
                <td>
                    <div class="actions">
                        <button class="admin-btn admin-btn--edit" data-order-view="${escapeHtml(o.id)}">Открыть</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    tbody.querySelectorAll('[data-order-view]').forEach(btn => {
        btn.addEventListener('click', () => openOrderModal(btn.dataset.orderView));
    });

    renderPagination();
}

function renderPagination() {
    let wrap = document.getElementById('ordersPagination');
    if (!wrap) return;

    const offset = adminState.orderOffset || 0;
    const limit  = adminState.orderLimit || 50;
    const count  = adminState.orders.length;

    const prevDisabled = offset <= 0;
    const nextDisabled = count < limit;

    wrap.innerHTML = `
        <button class="admin-btn admin-btn--ghost" id="ordersPrev" ${prevDisabled ? 'disabled' : ''}>← Назад</button>
        <span class="pagination-info">${offset + 1}–${offset + count}</span>
        <button class="admin-btn admin-btn--ghost" id="ordersNext" ${nextDisabled ? 'disabled' : ''}>Вперёд →</button>
    `;

    const prev = document.getElementById('ordersPrev');
    const next = document.getElementById('ordersNext');

    if (prev) prev.addEventListener('click', async () => {
        adminState.orderOffset = Math.max(0, offset - limit);
        await loadOrders();
        renderOrders();
    });

    if (next) next.addEventListener('click', async () => {
        adminState.orderOffset = offset + limit;
        await loadOrders();
        renderOrders();
    });
}

// ============================================
// МОДАЛКА ЗАКАЗА
// ============================================

async function openOrderModal(id) {
    let order = null;
    try {
        const data = await apiFetch('/api/admin.php?action=order-get&id=' + encodeURIComponent(id));
        order = data.order;
    } catch (e) {
        console.error('order-get:', e);
        toast('Не удалось открыть заказ', 'error');
        return;
    }

    if (!order) return;

    const c = order.customer || {};
    const d = order.delivery || {};
    const items = order.items || [];

    const itemsHtml = items.map(it => `
        <tr>
            <td>${escapeHtml(it.title)}</td>
            <td style="text-align:center">× ${it.qty}</td>
            <td style="text-align:right">${formatMoney(it.sum)}</td>
        </tr>
    `).join('');

    const methodLabel = DELIVERY_LABELS[d.method] || d.method || '—';

    const deliveryRows = Object.entries(d)
        .filter(([k]) => k !== 'method')
        .map(([k, v]) => `<div class="stats-row"><span class="stats-row__label">${escapeHtml(k)}</span><span class="stats-row__value">${escapeHtml(String(v))}</span></div>`)
        .join('');

    const statusOptions = ORDER_STATUSES.map(s =>
        `<option value="${escapeHtml(s)}" ${s === order.status ? 'selected' : ''}>${escapeHtml(s)}</option>`
    ).join('');

    const html = `
        <div class="field">
            <label>Номер заказа</label>
            <div class="field-copy">
                <input type="text" value="${escapeHtml(order.id)}" readonly id="orderIdInput">
                <button type="button" class="admin-btn admin-btn--edit" id="orderIdCopy">Копировать</button>
            </div>
        </div>

        <div class="field">
            <label>Дата создания</label>
            <input type="text" value="${escapeHtml(formatDate(order.createdAt))}" readonly>
        </div>

        <div class="field">
            <label>Покупатель</label>
            <input type="text" value="${escapeHtml(c.name || '—')}" readonly>
        </div>
        <div class="field">
            <label>Телефон</label>
            <input type="text" value="${escapeHtml(c.phone || '—')}" readonly>
        </div>
        <div class="field">
            <label>Email</label>
            <input type="text" value="${escapeHtml(c.email || order.email || '—')}" readonly>
        </div>

        <div class="field">
            <label>Доставка — ${escapeHtml(methodLabel)}</label>
            <div class="field-readonly-block">
                ${deliveryRows || '<div class="cell-muted">Не указана</div>'}
            </div>
        </div>

        <div class="field">
            <label>Состав заказа</label>
            <table class="admin-table" style="background:rgba(255,255,255,0.02);border-radius:12px;overflow:hidden">
                <tbody>
                    ${itemsHtml}
                    <tr style="border-top:1px solid var(--a-border)">
                        <td style="font-weight:700;color:var(--a-text)">Итого</td>
                        <td></td>
                        <td style="text-align:right;font-weight:700;color:var(--a-accent)">${formatMoney(order.total)}</td>
                    </tr>
                </tbody>
            </table>
        </div>

        ${order.comment ? `
            <div class="field">
                <label>Комментарий</label>
                <div class="field-readonly-block">
                    ${escapeHtml(order.comment)}
                </div>
            </div>
        ` : ''}

        <div class="field">
            <label>Статус</label>
            <select id="orderStatusSelect">${statusOptions}</select>
        </div>

        <div class="admin-modal__actions">
            <button class="admin-btn admin-btn--cancel" id="orderCloseBtn">Закрыть</button>
            <button class="admin-btn admin-btn--save" id="orderSaveBtn" data-order-id="${escapeHtml(order.id)}">Сохранить статус</button>
        </div>
    `;

    openModal('Заказ ' + order.id, html);

    document.getElementById('orderCloseBtn').addEventListener('click', closeModal);

    const copyBtn = document.getElementById('orderIdCopy');
    if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(order.id);
                toast('ID скопирован', 'success');
            } catch (e) {
                toast('Не удалось скопировать', 'error');
            }
        });
    }

    document.getElementById('orderSaveBtn').addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        const id = btn.dataset.orderId;
        const newStatus = document.getElementById('orderStatusSelect').value;

        btn.disabled = true;
        btn.textContent = 'Сохранение...';

        try {
            await apiFetch('/api/admin.php?action=order-update-status', {
                method: 'POST',
                body: { id, status: newStatus },
            });
            toast('Статус обновлён', 'success');
            closeModal();
            await loadOrders();
            renderOrders();
            await loadStatsAndRender();
        } catch (err) {
            console.error('order-update-status:', err);
            toast('Не удалось обновить статус', 'error');
            btn.disabled = false;
            btn.textContent = 'Сохранить статус';
        }
    });
}

// ============================================
// ФИЛЬТР И ОБНОВЛЕНИЕ
// ============================================

export function initOrders() {
    const filter = document.getElementById('orderStatusFilter');
    if (filter) {
        filter.value = adminState.orderFilter || '';
        filter.addEventListener('change', async () => {
            adminState.orderFilter = filter.value;
            adminState.orderOffset = 0;
            await loadOrders();
            renderOrders();
        });
    }

    const btn = document.getElementById('refreshOrdersBtn');
    if (btn) {
        btn.addEventListener('click', async () => {
            btn.disabled = true;
            btn.textContent = 'Загрузка...';
            await loadOrders();
            renderOrders();
            btn.disabled = false;
            btn.textContent = 'Обновить';
            toast('Заказы обновлены', 'success');
        });
    }

    const exportBtn = document.getElementById('exportOrdersBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            const status = adminState.orderFilter || '';
            const url = '/api/admin.php?action=orders-export' +
                (status ? '&status=' + encodeURIComponent(status) : '');
            window.open(url, '_blank');
            toast('Экспорт запущен', 'success');
        });
    }
}