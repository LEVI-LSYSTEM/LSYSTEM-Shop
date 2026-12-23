// ============================================
// card.js — Страница товара (глобальное состояние)
// ============================================

(function() {
    'use strict';

    const productId = parseInt(new URLSearchParams(window.location.search).get('id'));

    console.log('Загружена страница товара с ID:', productId);

    // ============================================
    // 1. SVG-ИКОНКИ
    // ============================================
    const svgIcons = {
        speaker: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="10" y="20" width="80" height="40" rx="6" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <circle cx="40" cy="40" r="12" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <circle cx="65" cy="35" r="6" stroke="#cc9999" stroke-width="2" opacity="0.2"/>
            <path d="M30 60 L50 45 L70 60" stroke="#cc9999" stroke-width="2" opacity="0.2"/>
        </svg>`,
        monitor: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="15" y="15" width="70" height="50" rx="8" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <circle cx="35" cy="40" r="10" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <circle cx="65" cy="40" r="10" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <path d="M20 20 L80 20" stroke="#cc9999" stroke-width="1.5" opacity="0.2"/>
        </svg>`,
        array: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="10" y="20" width="80" height="40" rx="4" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <rect x="25" y="30" width="50" height="20" rx="2" stroke="#cc9999" stroke-width="1.5" opacity="0.2"/>
            <circle cx="30" cy="40" r="6" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <circle cx="70" cy="40" r="6" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
        </svg>`,
        subwoofer: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="12" y="18" width="76" height="44" rx="8" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <circle cx="30" cy="40" r="12" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <circle cx="70" cy="40" r="12" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <path d="M40 30 L60 30" stroke="#cc9999" stroke-width="1.5" opacity="0.2"/>
        </svg>`,
        processor: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="25" width="60" height="30" rx="6" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <circle cx="35" cy="40" r="8" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <circle cx="65" cy="40" r="8" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <path d="M30 25 L70 25" stroke="#cc9999" stroke-width="1.5" opacity="0.2"/>
        </svg>`,
        studio: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="10" y="20" width="35" height="40" rx="4" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <rect x="55" y="20" width="35" height="40" rx="4" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <circle cx="27" cy="40" r="10" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
            <circle cx="72" cy="40" r="10" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
        </svg>`,
        mixer: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="10" y="25" width="80" height="30" rx="4" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <circle cx="25" cy="40" r="4" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
            <circle cx="40" cy="40" r="4" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
            <circle cx="55" cy="40" r="4" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
            <circle cx="70" cy="40" r="4" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
            <rect x="10" y="15" width="80" height="8" rx="2" stroke="#cc9999" stroke-width="1.5" opacity="0.15"/>
        </svg>`
    };

    function getSvg(name) {
        return svgIcons[name] || svgIcons.speaker;
    }

    // ============================================
    // 2. ОТКРЫТИЕ МОДАЛКИ (через components.js)
    // ============================================
    function openBuyModal(productId) {
        if (typeof window.openBuyModalExternal === 'function') {
            window.openBuyModalExternal(productId);
        } else if (typeof window.openBuyModal === 'function') {
            window.openBuyModal(productId);
        } else {
            console.warn('Функция открытия модалки не найдена');
            const L = window.LSYSTEM;
            if (L) {
                const product = L.getProductById(productId);
                alert(`Товар "${product?.title || 'Товар'}" добавлен в корзину!`);
            }
        }
    }

    // ============================================
    // 3. ЗАГРУЗКА ТОВАРА (с ожиданием данных)
    // ============================================
    function loadProduct() {
        const L = window.LSYSTEM;

        if (!L) {
            console.log('Ожидание загрузки LSYSTEM...');
            setTimeout(loadProduct, 100);
            return;
        }

        function renderFromState() {
            console.log('Получение товара из глобального состояния, ID:', productId);
            
            const allProducts = L.getProducts();
            console.log('Всего товаров в состоянии:', allProducts?.length || 0);
            
            const product = L.getProductById(productId);
            
            if (product) {
                console.log('ТОВАР ЗАГРУЖЕН:', product.title);
                renderProduct(product);
            } else {
                console.warn('ТОВАР С ID', productId, 'НЕ НАЙДЕН');
                console.log('Доступные ID товаров:', allProducts?.map(p => p.id) || []);
                renderProduct(null);
            }
        }

        function tryRender() {
            // Проверяем, загружены ли данные
            if (L.isLoaded && L.isLoaded()) {
                const data = L.getData();
                if (data.categories && data.categories.length > 0) {
                    console.log('Данные загружены, рендерим товар');
                    renderFromState();
                    return true;
                }
            }

            // Если данные загружаются — ждём
            if (L.isLoading && L.isLoading()) {
                console.log('Данные загружаются, ждём...');
                showLoader();
                
                // Подписываемся на загрузку
                if (L.onLoad) {
                    L.onLoad(function() {
                        console.log('Данные загружены, рендерим товар');
                        renderFromState();
                    });
                }
                
                // Подписываемся на обновления (на случай, если данные придут позже)
                if (L.onUpdate) {
                    L.onUpdate(function() {
                        console.log('Данные обновлены, рендерим товар');
                        renderFromState();
                    });
                }
                return false;
            }

            // Если данные ещё не загружались — запускаем загрузку и ждём
            console.log('Запуск загрузки данных...');
            showLoader();
            
            // Запускаем загрузку
            if (L.loadAllData) {
                L.loadAllData().then(() => {
                    // Проверяем, загрузились ли данные
                    const data = L.getData();
                    if (data.categories && data.categories.length > 0) {
                        console.log('Данные загружены, рендерим товар');
                        renderFromState();
                    } else {
                        console.log('Данные ещё не загружены, ждём обновления...');
                        // Подписываемся на обновление
                        if (L.onUpdate) {
                            L.onUpdate(function() {
                                console.log('Данные обновлены, рендерим товар');
                                renderFromState();
                            });
                        }
                    }
                }).catch((err) => {
                    console.error('Ошибка загрузки данных:', err);
                    renderProduct(null);
                });
            }
            
            // Подписываемся на обновления на всякий случай
            if (L.onUpdate) {
                L.onUpdate(function() {
                    console.log('Данные обновлены (onUpdate), рендерим товар');
                    renderFromState();
                });
            }
            
            return false;
        }

        // Пробуем отрендерить
        tryRender();
    }

    function showLoader() {
        const container = document.querySelector('.product-page');
        if (container && !container.querySelector('.loader-placeholder')) {
            container.innerHTML = `
                <div class="loader-placeholder" style="display:flex; justify-content:center; align-items:center; min-height:400px; color:rgba(255,255,255,0.3);">
                    <span style="font-size:24px;">${window.LSYSTEM_ICON('clock')} Загрузка...</span>
                </div>
            `;
        }
    }

    // ============================================
    // 4. РЕНДЕР ТОВАРА
    // ============================================
    function renderProduct(product) {
        const container = document.querySelector('.product-page');
        if (!container) return;

        if (!product) {
            container.innerHTML = `
                <div class="product-not-found">
                    <h2>Товар не найден</h2>
                    <p>Извините, но товар с указанным ID не существует.</p>
                    <a href="../mainpage/index.html#catalog" class="product-back-link">Вернуться в каталог</a>
                </div>
            `;
            return;
        }

        const title = product.title || 'Без названия';
        const desc = product.description || '';
        const priceNumber = product.price || 0;
        const price = new Intl.NumberFormat('ru-RU').format(priceNumber) + ' ₽';
        const isNew = product.is_new || false;
        const image = product.image || 'speaker';
        const inStock = product.in_stock !== undefined ? product.in_stock : true;
        const fullDesc = product.full_description || product.description || '';
        let specs = product.specs || product.spec || {};
        if (typeof specs === 'string') {
            try { specs = JSON.parse(specs); } catch (e) { specs = {}; }
        }
        const features = product.features || [];
        const gallery = product.gallery || [image];
        const brand = product.brand || 'LSYSTEM';
        const model = product.model || '';

        let galleryHtml = '';
        gallery.forEach((img, index) => {
            galleryHtml += `
                <div class="product-gallery-item ${index === 0 ? 'active' : ''}" data-index="${index}">
                    ${getSvg(img)}
                </div>
            `;
        });

        let specsHtml = '';
        if (specs && Object.keys(specs).length > 0) {
            specsHtml = `<div class="product-specs"><h3 class="product-specs-title">Характеристики</h3>`;
            Object.entries(specs).forEach(([key, value]) => {
                if (value !== null && value !== undefined && value !== '') {
                    specsHtml += `
                        <div class="product-spec-item">
                            <span class="product-spec-label">${key}</span>
                            <span class="product-spec-value">${value}</span>
                        </div>
                    `;
                }
            });
            specsHtml += `</div>`;
        }

        let featuresHtml = '';
        if (features && features.length > 0) {
            featuresHtml = '<div class="product-features"><h3 class="product-features-title">Особенности</h3><ul class="product-features-list">';
            features.forEach(feature => {
                featuresHtml += `<li>${feature}</li>`;
            });
            featuresHtml += '</ul></div>';
        }

        const stockStatus = inStock
            ? `<span class="product-stock product-stock--in">${window.LSYSTEM_ICON('check')} В наличии</span>`
            : `<span class="product-stock product-stock--out">${window.LSYSTEM_ICON('close')} Нет в наличии</span>`;

        const newBadge = isNew
            ? '<span class="product-badge product-badge--new">НОВИНКА</span>'
            : '';

        container.innerHTML = `
            <div class="product-wrapper">
                <div class="product-breadcrumb">
                    <a href="../mainpage/index.html">Главная</a>
                    <span>›</span>
                    <a href="../mainpage/index.html#catalog">Каталог</a>
                    <span>›</span>
                    <span class="product-breadcrumb-current">${title}</span>
                </div>

                <div class="product-layout">
                    <div class="product-gallery">
                        <div class="product-gallery-main">
                            ${getSvg(image)}
                        </div>
                        <div class="product-gallery-thumbs">
                            ${galleryHtml}
                        </div>
                    </div>

                    <div class="product-info">
                        <div class="product-header">
                            <h1 class="product-title">${title}</h1>
                            <div class="product-meta">
                                ${newBadge}
                                ${stockStatus}
                            </div>
                            <div class="product-brand">${brand} · ${model || ''}</div>
                        </div>

                        <div class="product-price-block">
                            <div class="product-price product-price--large">${price}</div>
                            <p class="product-demo-note">Демо-данные: цена и наличие приведены для примера.</p>
                        </div>

                        <div class="product-description">
                            <p>${fullDesc || desc}</p>
                        </div>

                        <div class="product-actions">
                            <button class="product-buy-btn" data-id="${product.id}">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <circle cx="9" cy="21" r="1"/>
                                    <circle cx="20" cy="21" r="1"/>
                                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                                </svg>
                                Купить
                            </button>
                            <button class="product-fav-btn" data-id="${product.id}">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                                </svg>
                            </button>
                        </div>

                        ${specsHtml}
                        ${featuresHtml}
                    </div>
                </div>
            </div>
        `;

        // ============================================
        // 5. ОБРАБОТЧИКИ
        // ============================================

        const thumbs = container.querySelectorAll('.product-gallery-thumbs .product-gallery-item');
        const main = container.querySelector('.product-gallery-main');

        thumbs.forEach((thumb) => {
            thumb.addEventListener('click', function() {
                thumbs.forEach(t => t.classList.remove('active'));
                this.classList.add('active');
                if (main) {
                    main.innerHTML = this.innerHTML;
                    main.style.transform = 'scale(0.95)';
                    setTimeout(() => main.style.transform = 'scale(1)', 150);
                }
            });
        });

        const buyBtn = container.querySelector('.product-buy-btn');
        if (buyBtn) {
            buyBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                const id = this.dataset.id;
                console.log('Клик по кнопке "Купить", ID:', id);
                this.style.transform = 'scale(0.92)';
                setTimeout(() => this.style.transform = 'scale(1)', 150);
                openBuyModal(id);
            });
        }

        const favBtn = container.querySelector('.product-fav-btn');
        if (favBtn) {
            favBtn.addEventListener('click', function() {
                const isFav = this.classList.toggle('active');
                this.style.transform = 'scale(0.85)';
                setTimeout(() => this.style.transform = 'scale(1)', 150);
                const svg = this.querySelector('svg');
                if (svg) {
                    svg.style.fill = isFav ? '#ff2e1c' : 'none';
                    svg.style.stroke = isFav ? '#ff2e1c' : 'currentColor';
                }
            });
        }
    }

    // ============================================
    // 6. ЗАПУСК
    // ============================================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            setTimeout(loadProduct, 300);
        });
    } else {
        setTimeout(loadProduct, 300);
    }

})();