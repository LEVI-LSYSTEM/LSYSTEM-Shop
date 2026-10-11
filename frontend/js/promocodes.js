// ============================================
// promocodes.js — Промокоды LSYSTEM (API-обёртка)
// ============================================
//
// ОГЛАВЛЕНИЕ
//   1. ВАЛИДАЦИЯ
//   2. ФОРМАТИРОВАНИЕ
// ============================================

import { apiFetch } from './ui.js';

// ============================================
// 1. ВАЛИДАЦИЯ
// ============================================

/**
 * Валидировать промокод на сервере.
 * @param {string} code
 * @param {number} subtotal
 * @returns {Promise<{ok:boolean, code?:string, type?:string, value?:number, discount?:number, error?:string}>}
 */
export async function validatePromocode(code, subtotal) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return { ok: false, error: 'empty' };

  try {
    const data = await apiFetch('/api/promocodes.php?action=validate', {
      method: 'POST',
      body: { code: clean, subtotal: Number(subtotal) || 0 },
    });

    const p = data.promocode || {};
    return {
      ok: true,
      code: p.code,
      type: p.type,
      value: p.value,
      discount: p.discount,
    };
  } catch (e) {
    return { ok: false, error: e.code || 'unknown' };
  }
}

// ============================================
// 2. ФОРМАТИРОВАНИЕ
// ============================================

export function describePromocode(promo) {
  if (!promo) return '';
  if (promo.type === 'percent') return `−${promo.value}%`;
  if (promo.type === 'fixed') return `−${promo.value} ₽`;
  return '';
}

export function errorMessage(code) {
  return {
    not_found:   'Промокод не найден',
    inactive:    'Промокод неактивен',
    expired:     'Срок действия истёк',
    exhausted:   'Промокод больше не действует',
    min_total:   'Сумма заказа слишком мала',
    invalid_code:'Неверный промокод',
    missing_code:'Введите промокод',
  }[code] || 'Не удалось применить промокод';
}