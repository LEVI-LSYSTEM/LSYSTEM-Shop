// ============================================
// admin-promocodes.js — Промокоды
// ============================================

import { adminState } from './admin-state.js';
import {
    apiFetch,
    escapeHtml,
    formatDate,
    toast,
    openModal,
    closeModal,
} from './admin-core.js';

// ============================================
// ЗАГРУЗКА
// ============================================

export async function loadPromocodes() {
    try {
        const data = await apiFetch('/api/admin.php?action=promocodes');
        adminState.promocodes = data.promocodes || [];
    } catch (e) {
        console.error('loadPromocodes:', e);
        toast('Не удалось загрузить промокоды', 'error');
        adminState.promocodes = [];
    }
}

// ============================================
// РЕНДЕР
// ============================================

export function renderPromocodes() {
    const tbody = document.getElementById('promocodesBody');
    if (!tbody) return;

    const list = adminState.promocodes || [];

    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="cell-empty">Промокодов нет</td></tr>';
        return;
    }

    tbody.innerHTML = list.map(p => {
        const typeLabel = p.type === 'percent' ? '%' : '₽';
        const usesLeft = p.maxUses !== null
            ? `${p.usedCount} / ${p.maxUses}`
            : `${p.usedCount} / ∞`;

        return `
            <tr>
                <td><code>${escapeHtml(p.code)}</code></td>
                <td>${p.type === 'percent' ? 'Процент' : 'Фикс'}</td>
                <td>${p.value} ${typeLabel}</td>
                <td>${p.minTotal > 0 ? p.minTotal + ' ₽' : '—'}</td>
                <td>${usesLeft}</td>
                <td class="cell-nowrap">${p.expiresAt ? escapeHtml(formatDate(p.expiresAt)) : '—'}</td>
                <td>${p.isActive ? '<span class="badge badge--in-stock">Да</span>' : '<span class="badge badge--out-stock">Нет</span>'}</td>
                <td>
                    <div class="actions">
                        <button class="admin-btn admin-btn--edit" data-promo-edit="${escapeHtml(p.code)}">Изменить</button>
                        <button class="admin-btn admin-btn--delete" data-promo-del="${escapeHtml(p.code)}">Удалить</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    tbody.querySelectorAll('[data-promo-edit]').forEach(b => b.addEventListener('click', () => editPromocode(b.dataset.promoEdit)));
    tbody.querySelectorAll('[data-promo-del]').forEach(b => b.addEventListener('click', () => deletePromocode(b.dataset.promoDel)));
}

// ============================================
// МОДАЛКА
// ============================================

function promocodeFormHtml(p) {
    const isEdit = !!p;
    const data = p || {
        code: '', type: 'percent', value: 10,
        minTotal: 0, maxUses: null, expiresAt: null, isActive: true,
    };

    const expiresValue = data.expiresAt
        ? String(data.expiresAt).slice(0, 10)
        : '';

    return `
        <div class="field">
            <label>Код *</label>
            <input type="text" id="promoCode" value="${escapeHtml(data.code)}" placeholder="SUMMER2026" ${isEdit ? 'readonly' : ''}>
            <small>Латинские буквы, цифры, _, -</small>
        </div>

        <div class="field">
            <label>Тип *</label>
            <select id="promoType">
                <option value="percent" ${data.type === 'percent' ? 'selected' : ''}>Процент</option>
                <option value="fixed"   ${data.type === 'fixed'   ? 'selected' : ''}>Фиксированная сумма</option>
            </select>
        </div>

        <div class="field">
            <label>Значение *</label>
            <input type="number" id="promoValue" value="${data.value}" min="1">
            <small>Процент — от 1 до 100. Фикс — сумма в рублях</small>
        </div>

        <div class="field">
            <label>Минимальная сумма заказа, ₽</label>
            <input type="number" id="promoMinTotal" value="${data.minTotal}" min="0">
        </div>

        <div class="field">
            <label>Максимум использований</label>
            <input type="number" id="promoMaxUses" value="${data.maxUses ?? ''}" min="1" placeholder="оставьте пустым — без ограничений">
        </div>

        <div class="field">
            <label>Действует до</label>
            <input type="date" id="promoExpiresAt" value="${expiresValue}">
            <small>Пусто = без срока</small>
        </div>

        <div class="field-checkbox">
            <input type="checkbox" id="promoIsActive" ${data.isActive ? 'checked' : ''}>
            <label for="promoIsActive">Активен</label>
        </div>

        <div class="admin-modal__actions">
            <button class="admin-btn admin-btn--cancel" id="promoCancel">Отмена</button>
            <button class="admin-btn admin-btn--save" id="promoSave">${isEdit ? 'Сохранить' : 'Создать'}</button>
        </div>
    `;
}

function collectPromoForm() {
    const maxUsesRaw = document.getElementById('promoMaxUses').value.trim();
    const expiresRaw = document.getElementById('promoExpiresAt').value.trim();

    return {
        code:      document.getElementById('promoCode').value.trim().toUpperCase(),
        type:      document.getElementById('promoType').value,
        value:     parseInt(document.getElementById('promoValue').value, 10) || 0,
        minTotal:  parseInt(document.getElementById('promoMinTotal').value, 10) || 0,
        maxUses:   maxUsesRaw === '' ? null : (parseInt(maxUsesRaw, 10) || null),
        expiresAt: expiresRaw === '' ? null : expiresRaw,
        isActive:  document.getElementById('promoIsActive').checked,
    };
}

function editPromocode(code) {
    const p = adminState.promocodes.find(x => x.code === code);
    if (!p) return;

    openModal('Редактировать промокод', promocodeFormHtml(p));

    document.getElementById('promoCancel').addEventListener('click', closeModal);
    document.getElementById('promoSave').addEventListener('click', async () => {
        const body = collectPromoForm();
        if (!body.code) { toast('Введите код', 'error'); return; }
        if (body.value <= 0) { toast('Введите значение', 'error'); return; }
        if (body.type === 'percent' && body.value > 100) { toast('Процент не больше 100', 'error'); return; }

        try {
            await apiFetch('/api/admin.php?action=promocode-update', {
                method: 'POST',
                body,
            });
            toast('Промокод обновлён', 'success');
            closeModal();
            await loadPromocodes();
            renderPromocodes();
        } catch (e) {
            console.error('promocode-update:', e);
            toast(e.message === 'invalid_value' ? 'Неверное значение' : 'Ошибка сохранения', 'error');
        }
    });
}

async function deletePromocode(code) {
    if (!confirm(`Удалить промокод "${code}"?`)) return;

    try {
        await apiFetch('/api/admin.php?action=promocode-delete', {
            method: 'POST',
            body: { code },
        });
        toast('Промокод удалён', 'success');
        await loadPromocodes();
        renderPromocodes();
    } catch (e) {
        console.error('promocode-delete:', e);
        toast('Ошибка удаления', 'error');
    }
}

function createPromocodeModal() {
    openModal('Добавить промокод', promocodeFormHtml(null));

    document.getElementById('promoCancel').addEventListener('click', closeModal);
    document.getElementById('promoSave').addEventListener('click', async () => {
        const body = collectPromoForm();
        if (!body.code) { toast('Введите код', 'error'); return; }
        if (!/^[A-Z0-9_-]+$/.test(body.code)) { toast('Только A-Z, 0-9, _, -', 'error'); return; }
        if (body.value <= 0) { toast('Введите значение', 'error'); return; }
        if (body.type === 'percent' && body.value > 100) { toast('Процент не больше 100', 'error'); return; }

        try {
            await apiFetch('/api/admin.php?action=promocode-create', {
                method: 'POST',
                body,
            });
            toast('Промокод создан', 'success');
            closeModal();
            await loadPromocodes();
            renderPromocodes();
        } catch (e) {
            console.error('promocode-create:', e);
            toast(e.message === 'code_exists' ? 'Такой код уже есть' : 'Ошибка создания', 'error');
        }
    });
}

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================

export function initPromocodes() {
    const btn = document.getElementById('promocodeAddBtn');
    if (btn) btn.addEventListener('click', createPromocodeModal);
}