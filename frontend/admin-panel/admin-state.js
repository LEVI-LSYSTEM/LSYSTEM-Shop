// ============================================
// admin-state.js — общее состояние админки
// ============================================

export const adminState = {
    admin: null,
    csrf: sessionStorage.getItem('lsystem_admin_csrf') || '',
    catalog: {
        categories: [],
        subcategories: [],
        products: [],
        partners: [],
        faq: [],
        social: [],
    },
    orders: [],
    orderFilter: '',
    orderLimit: 50,
    orderOffset: 0,
    partners: [],
    partnerFilter: 'all',
    partnerLimit: 50,
    partnerOffset: 0,
    productSearch: '',
    promocodes: [],
    stats: null,
};

export function setCsrf(token) {
    adminState.csrf = token || '';
    if (token) {
        sessionStorage.setItem('lsystem_admin_csrf', token);
    } else {
        sessionStorage.removeItem('lsystem_admin_csrf');
    }
}

export function resetState() {
    adminState.admin = null;
    setCsrf('');
    adminState.catalog = {
        categories: [], subcategories: [], products: [],
        partners: [], faq: [], social: [],
    };
    adminState.orders = [];
    adminState.partners = [];
    adminState.stats = null;
}