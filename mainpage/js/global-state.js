// ============================================
// global-state.js — Глобальное состояние LSYSTEM
// ============================================

(function() {
    'use strict';

    const demoData = window.LSYSTEM_DEMO_DATA || {};
    const state = {
        products: demoData.products || [],
        categories: demoData.categories || [],
        subcategories: demoData.subcategories || [],
        partners: demoData.partners || [],
        faq: demoData.faq || [],
        isLoading: false,
        isLoaded: Boolean(demoData.categories && demoData.categories.length && demoData.products && demoData.products.length),
        loadStartTime: null,
        loadEndTime: null,
        filters: {
            currentCategory: 'all',
            currentSubcategory: null,
            currentPrice: 500000,
            showNewOnly: false,
            showInStockOnly: true,
            searchQuery: '',
            visibleCount: 6
        },
        onLoadCallbacks: [],
        onUpdateCallbacks: [],
        productCache: {}
    };

    let isUpdating = false;

    // ============================================
    // 1. ОБНОВЛЕНИЕ КАТАЛОГА
    // ============================================
    function updateData(newData) {
        if (!newData) return;
        
        if (isUpdating) {
            console.log('Обновление уже выполняется, пропускаем');
            return;
        }
        
        isUpdating = true;
        console.log('Обновление глобального состояния данными каталога...');
        
        state.categories = newData.categories || [];
        state.subcategories = newData.subcategories || [];
        state.products = newData.products || [];
        state.partners = newData.partners || [];
        state.faq = newData.faq || [];
        state.productCache = {};
        
        state.isLoaded = true;
        state.isLoading = false;
        
        console.log('Состояние обновлено:');
        console.log('   Категорий:', state.categories.length);
        console.log('   Подкатегорий:', state.subcategories.length);
        console.log('   Товаров:', state.products.length);
        console.log('   Партнёров:', state.partners.length);
        console.log('   FAQ:', state.faq.length);
        
        const callbacks = state.onUpdateCallbacks.slice();
        state.onUpdateCallbacks = [];
        callbacks.forEach(cb => {
            try { cb(state); } catch (e) { console.error(e); }
        });
        
        if (state.onLoadCallbacks.length > 0) {
            const loadCallbacks = state.onLoadCallbacks.slice();
            state.onLoadCallbacks = [];
            loadCallbacks.forEach(cb => {
                try { cb(state); } catch (e) { console.error(e); }
            });
        }
        
        isUpdating = false;
    }

    // ============================================
    // 2. ЗАГРУЗКА ДАННЫХ (пассивное ожидание)
    // ============================================
    async function loadAllData() {
        return state.isLoaded && state.categories.length > 0 && state.products.length > 0;
    }

    // ============================================
    // 3. API
    // ============================================
    function getData() { return state; }
    function getCategories() { return state.categories; }
    function getSubcategories() { return state.subcategories; }
    function getProducts() { return state.products; }
    function getPartners() { return state.partners; }
    function getFaq() { return state.faq; }

    function getProductById(id) {
        if (state.productCache[id]) return state.productCache[id];
        const product = state.products.find(p => p.id == id);
        if (product) state.productCache[id] = product;
        return product || null;
    }

    function getFilteredProducts(filters = {}) {
        let result = [...state.products];
        const { categoryId = 'all', subcategoryId = null, maxPrice = 500000, isNew = false, inStock = true, search = '' } = filters;

        if (search.trim()) {
            const query = search.toLowerCase().trim();
            result = result.filter(p =>
                p.title.toLowerCase().includes(query) ||
                (p.description && p.description.toLowerCase().includes(query))
            );
        }

        if (categoryId !== 'all') {
            result = result.filter(p => p.category_id === categoryId);
            if (subcategoryId) {
                result = result.filter(p => p.subcategory_id === subcategoryId);
            }
        }

        if (isNew) result = result.filter(p => p.is_new);
        if (inStock) result = result.filter(p => p.in_stock);
        result = result.filter(p => p.price <= maxPrice);

        return result;
    }

    function getSubcategoriesForCategory(categoryId) {
        if (categoryId === 'all') return [];
        return state.subcategories.filter(s => s.category_id === categoryId);
    }

    function onLoad(callback) {
        if (state.isLoaded && state.categories.length > 0) {
            callback(state);
        } else {
            state.onLoadCallbacks.push(callback);
        }
    }

    function onUpdate(callback) {
        state.onUpdateCallbacks.push(callback);
    }

    function isLoaded() { return state.isLoaded && state.categories.length > 0; }
    function isLoading() { return state.isLoading; }

    // ============================================
    // 4. ЭКСПОРТ В ГЛОБАЛЬНУЮ ОБЛАСТЬ
    // ============================================
    const LSYSTEM = {
        state: state,
        loadAllData: loadAllData,
        onLoad: onLoad,
        onUpdate: onUpdate,
        isLoaded: isLoaded,
        isLoading: isLoading,
        getData: getData,
        getCategories: getCategories,
        getSubcategories: getSubcategories,
        getProducts: getProducts,
        getPartners: getPartners,
        getFaq: getFaq,
        getProductById: getProductById,
        getFilteredProducts: getFilteredProducts,
        getSubcategoriesForCategory: getSubcategoriesForCategory,
        filters: state.filters,
        productCache: state.productCache,
        updateData: updateData
    };

    window.LSYSTEM = LSYSTEM;

    console.log('Глобальное состояние LSYSTEM зарегистрировано');

})();