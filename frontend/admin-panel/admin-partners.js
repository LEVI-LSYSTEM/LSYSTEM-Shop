// ============================================
// admin-partners.js — заявки партнёров
// ============================================

import { adminState } from './admin-state.js';
import {
    apiFetch,
    escapeHtml,
    formatDate,
    toast,
    loadStatsAndRender,
} from './admin-core.js';

// ============================================
// ЗАГРУЗКА
// ============================================

export async function loadPartners() {
    const filter = adminState.partnerFilter || 'all';
    const limit  = adminState.partnerLimit || 50;
    const offset = adminState.partnerOffset || 0;

    const params = new URLSearchParams({
        action: 'partners',
        filter,
        limit: String(limit),
        offset: String(offset),
    });

    try {
        const data = await apiFetch('/api/admin.php?' + params.toString());
        adminState.partners = data.requests || [];
    } catch (e) {
        console.error('loadPartners:', e);
        toast('Не удалось загрузить заявки', 'error');
        adminState.partners = [];
    }
}

// ============================================
// РЕНДЕР
// ============================================

export function renderPartners() {
    const tbody = document.getElementById('partnersBody');
    if (!tbody) return;

    const list = adminState.partners;

    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="cell-empty">Заявок нет</td></tr>';
        renderPagination();
        return;
    }

    tbody.innerHTML = list.map(r => {
        const processed = !!r.processedAt;
        const badge = processed
            ? '<span class="badge badge--in-stock">Обработана</span>'
            : '<span class="badge badge--new">Новая</span>';

        const phoneClean = (r.phone || '').replace(/[^\d+]/g, '');
        const digits = (r.phone || '').replace(/\D/g, '');
        const waLink = digits ? `https://wa.me/${digits}` : '';
        const tgLink = digits ? `https://t.me/+${digits}` : '';

        return `
            <tr>
                <td><code>#${r.id}</code></td>
                <td class="cell-nowrap">${escapeHtml(formatDate(r.createdAt))}</td>
                <td>${escapeHtml(r.name || '—')}</td>
                <td>${escapeHtml(r.company || '—')}</td>
                <td class="cell-nowrap">
                    <a href="tel:${escapeHtml(phoneClean)}" style="color:var(--a-accent);text-decoration:none">${escapeHtml(r.phone)}</a>
                    <div class="cell-muted cell-nowrap">
                        ${waLink ? `<a href="${waLink}" target="_blank" rel="noopener" class="contact-link">WA</a>` : ''}
                        ${tgLink ? `<a href="${tgLink}" target="_blank" rel="noopener" class="contact-link">TG</a>` : ''}
                    </div>
                </td>
                <td class="cell-muted">${escapeHtml(r.comment || '—')}</td>
                <td>${badge}</td>
                <td class="cell-muted">${escapeHtml(r.ip || '—')}</td>
                <td>
                    <div class="actions">
                        ${processed
                            ? `<button class="admin-btn admin-btn--edit" data-partner-toggle="${r.id}" data-processed="0">Вернуть</button>`
                            : `<button class="admin-btn admin-btn--edit" data-partner-toggle="${r.id}" data-processed="1">Отметить</button>`}
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    tbody.querySelectorAll('[data-partner-toggle]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = parseInt(btn.dataset.partnerToggle, 10);
            const processed = btn.dataset.processed === '1';
            btn.disabled = true;
            try {
                await apiFetch('/api/admin.php?action=partner-mark-processed', {
                    method: 'POST',
                    body: { id, processed },
                });
                toast(processed ? 'Заявка обработана' : 'Заявка возвращена', 'success');
                await loadPartners();
                renderPartners();
                await loadStatsAndRender();
            } catch (e) {
                console.error('partner-mark-processed:', e);
                toast('Не удалось обновить', 'error');
                btn.disabled = false;
            }
        });
    });

    renderPagination();
}

function renderPagination() {
    let wrap = document.getElementById('partnersPagination');
    if (!wrap) return;

    const offset = adminState.partnerOffset || 0;
    const limit  = adminState.partnerLimit || 50;
    const count  = adminState.partners.length;

    const prevDisabled = offset <= 0;
    const nextDisabled = count < limit;

    wrap.innerHTML = `
        <button class="admin-btn admin-btn--ghost" id="partnersPrev" ${prevDisabled ? 'disabled' : ''}>← Назад</button>
        <span class="pagination-info">${offset + 1}–${offset + count}</span>
        <button class="admin-btn admin-btn--ghost" id="partnersNext" ${nextDisabled ? 'disabled' : ''}>Вперёд →</button>
    `;

    const prev = document.getElementById('partnersPrev');
    const next = document.getElementById('partnersNext');

    if (prev) prev.addEventListener('click', async () => {
        adminState.partnerOffset = Math.max(0, offset - limit);
        await loadPartners();
        renderPartners();
    });

    if (next) next.addEventListener('click', async () => {
        adminState.partnerOffset = offset + limit;
        await loadPartners();
        renderPartners();
    });
}

// ============================================
// ФИЛЬТР И ОБНОВЛЕНИЕ
// ============================================

export function initPartners() {
    const wrap = document.getElementById('partnerFilter');
    if (wrap) {
        wrap.querySelectorAll('.admin-tab-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                wrap.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                adminState.partnerFilter = btn.dataset.filter || 'all';
                adminState.partnerOffset = 0;
                await loadPartners();
                renderPartners();
            });
        });
    }

    const refresh = document.getElementById('refreshPartnersBtn');
    if (refresh) {
        refresh.addEventListener('click', async () => {
            refresh.disabled = true;
            refresh.textContent = 'Загрузка...';
            await loadPartners();
            renderPartners();
            refresh.disabled = false;
            refresh.textContent = 'Обновить';
            toast('Заявки обновлены', 'success');
        });
    }
}