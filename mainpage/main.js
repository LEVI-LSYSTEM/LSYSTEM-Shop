// ============================================
// main.js — LSYSTEM (использует глобальное состояние и components.js)
// ============================================

(function() {
    'use strict';

    // ============================================
    // 1. ПОЛУЧАЕМ ДАННЫЕ ИЗ ГЛОБАЛЬНОГО СОСТОЯНИЯ
    // ============================================
    const L = window.LSYSTEM;

    // Ссылки на данные
    let products = [];
    let categories = [];
    let subcategories = [];
    let partners = [];
    let filteredProducts = [];

    // Фильтры
    let currentCategory = 'all';
    let currentSubcategory = null;
    let currentPrice = 500000;
    let showNewOnly = false;
    let showInStockOnly = true;
    let visibleCount = 6;
    let searchQuery = '';

    // DOM элементы
    const slider = document.getElementById('cardSlider');
    const dotsContainer = document.getElementById('dotsContainer');
    const prevBtn = document.getElementById('prevCard');
    const nextBtn = document.getElementById('nextCard');

    // Hero карусель
    let heroProducts = [];
    let heroCurrentIndex = 0;
    let heroAutoSlideInterval;

    // ============================================
    // 2. SVG-ИКОНКИ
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
        processor: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="25" width="60" height="30" rx="6" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <circle cx="35" cy="40" r="8" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <circle cx="65" cy="40" r="8" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <path d="M30 25 L70 25" stroke="#cc9999" stroke-width="1.5" opacity="0.2"/>
        </svg>`,
        subwoofer: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="12" y="18" width="76" height="44" rx="8" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <circle cx="30" cy="40" r="12" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <circle cx="70" cy="40" r="12" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <path d="M40 30 L60 30" stroke="#cc9999" stroke-width="1.5" opacity="0.2"/>
        </svg>`,
        studio: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="10" y="20" width="35" height="40" rx="4" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <rect x="55" y="20" width="35" height="40" rx="4" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <circle cx="27" cy="40" r="10" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
            <circle cx="72" cy="40" r="10" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
        </svg>`,
        cable: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M10 40 Q30 20, 50 40 T90 40" stroke="#cc9999" stroke-width="3" opacity="0.35"/>
            <circle cx="20" cy="35" r="5" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
            <circle cx="80" cy="35" r="5" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
        </svg>`,
        stand: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <line x1="20" y1="65" x2="50" y2="20" stroke="#cc9999" stroke-width="3" opacity="0.35"/>
            <line x1="80" y1="65" x2="50" y2="20" stroke="#cc9999" stroke-width="3" opacity="0.35"/>
            <line x1="25" y1="65" x2="75" y2="65" stroke="#cc9999" stroke-width="4" opacity="0.35"/>
            <rect x="40" y="15" width="20" height="8" rx="2" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
        </svg>`,
        hoodie: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M25 25 L50 10 L75 25 L75 65 L25 65 Z" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <circle cx="40" cy="45" r="8" stroke="#cc9999" stroke-width="2" opacity="0.2"/>
            <circle cx="60" cy="45" r="8" stroke="#cc9999" stroke-width="2" opacity="0.2"/>
            <path d="M35 30 L50 22 L65 30" stroke="#cc9999" stroke-width="1.5" opacity="0.2"/>
        </svg>`,
        mic: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="30" y="10" width="40" height="35" rx="8" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <line x1="40" y1="45" x2="40" y2="70" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <line x1="60" y1="45" x2="60" y2="70" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <line x1="35" y1="70" x2="65" y2="70" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
        </svg>`,
        mixer: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="10" y="25" width="80" height="30" rx="4" stroke="#cc9999" stroke-width="2" opacity="0.35"/>
            <circle cx="25" cy="40" r="4" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
            <circle cx="40" cy="40" r="4" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
            <circle cx="55" cy="40" r="4" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
            <circle cx="70" cy="40" r="4" stroke="#cc9999" stroke-width="2" opacity="0.25"/>
            <rect x="10" y="15" width="80" height="8" rx="2" stroke="#cc9999" stroke-width="1.5" opacity="0.15"/>
        </svg>`,
        panels: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="10" y="15" width="35" height="50" rx="3" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <rect x="55" y="15" width="35" height="50" rx="3" stroke="#cc9999" stroke-width="2" opacity="0.3"/>
            <line x1="20" y1="30" x2="35" y2="30" stroke="#cc9999" stroke-width="1.5" opacity="0.15"/>
            <line x1="20" y1="40" x2="35" y2="40" stroke="#cc9999" stroke-width="1.5" opacity="0.15"/>
            <line x1="65" y1="30" x2="80" y2="30" stroke="#cc9999" stroke-width="1.5" opacity="0.15"/>
            <line x1="65" y1="40" x2="80" y2="40" stroke="#cc9999" stroke-width="1.5" opacity="0.15"/>
        </svg>`
    };

    function getSvg(name) {
        return svgIcons[name] || svgIcons.speaker;
    }

    // ============================================
    // 3. МОДАЛКА ДЛЯ ПРОСМОТРА ФОТО УСТАНОВОК
    // ============================================
    function openImageModal(imageUrl, title) {
        // Создаём модалку
        const overlay = document.createElement('div');
        overlay.className = 'image-modal-overlay';
        overlay.innerHTML = `
            <div class="image-modal">
                <button class="image-modal__close" aria-label="Закрыть изображение">${window.LSYSTEM_ICON('close')}</button>
                <div class="image-modal__content">
                    <img src="${imageUrl}" alt="${title || 'Установка LSYSTEM'}" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22300%22 viewBox=%220 0 400 300%22%3E%3Crect fill=%22%231a1a1a%22 width=%22400%22 height=%22300%22/%3E%3Ctext x=%2250%%22 y=%2250%%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23333%22 font-family=%22Arial%22 font-size=%2224%22%3E%3C/text%3E%3C/svg%3E'">
                    <div class="image-modal__caption">${title || 'Установка LSYSTEM'}</div>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        // Закрытие
        const closeBtn = overlay.querySelector('.image-modal__close');
        closeBtn.addEventListener('click', () => {
            overlay.remove();
            document.body.style.overflow = '';
        });

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.remove();
                document.body.style.overflow = '';
            }
        });

        document.addEventListener('keydown', function handler(e) {
            if (e.key === 'Escape') {
                if (document.body.contains(overlay)) {
                    overlay.remove();
                    document.body.style.overflow = '';
                }
                document.removeEventListener('keydown', handler);
            }
        });

        document.body.style.overflow = 'hidden';
    }

    // Стили для модалки фото (добавляем динамически)
    function injectImageModalStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .image-modal-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.92);
                backdrop-filter: blur(12px);
                z-index: 99999;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 40px;
                animation: imageModalFadeIn 0.3s ease;
            }

            @keyframes imageModalFadeIn {
                from { opacity: 0; transform: scale(0.95); }
                to { opacity: 1; transform: scale(1); }
            }

            .image-modal {
                max-width: 90vw;
                max-height: 90vh;
                position: relative;
            }

            .image-modal__close {
                position: absolute;
                top: -44px;
                right: -44px;
                width: 36px;
                height: 36px;
                border-radius: 50%;
                border: 1px solid rgba(255, 255, 255, 0.06);
                background: rgba(10, 10, 10, 0.6);
                backdrop-filter: blur(8px);
                color: rgba(255, 255, 255, 0.3);
                font-size: 18px;
                cursor: pointer;
                transition: all 0.3s;
                display: flex;
                align-items: center;
                justify-content: center;
                font-family: 'Arial', sans-serif;
                z-index: 10;
            }

            .image-modal__close:hover {
                border-color: rgba(212, 180, 140, 0.15);
                color: #d4b48c;
                background: rgba(20, 20, 20, 0.8);
            }

            .image-modal__content {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 12px;
            }

            .image-modal__content img {
                max-width: 90vw;
                max-height: 80vh;
                border-radius: 16px;
                border: 1px solid rgba(255, 255, 255, 0.03);
                box-shadow: 0 40px 80px rgba(0, 0, 0, 0.6);
                object-fit: contain;
                background: #0a0a0a;
            }

            .image-modal__caption {
                font-size: 14px;
                color: rgba(255, 255, 255, 0.2);
                letter-spacing: 0.5px;
                text-align: center;
            }

            @media (max-width: 768px) {
                .image-modal-overlay {
                    padding: 16px;
                }
                .image-modal__close {
                    top: -40px;
                    right: 0;
                    width: 32px;
                    height: 32px;
                    font-size: 16px;
                }
                .image-modal__content img {
                    max-height: 70vh;
                    border-radius: 12px;
                }
                .image-modal__caption {
                    font-size: 12px;
                }
            }

            @media (max-width: 480px) {
                .image-modal-overlay {
                    padding: 10px;
                }
                .image-modal__content img {
                    max-height: 60vh;
                    border-radius: 10px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    // ============================================
    // 4. ПОЛУЧЕНИЕ ПОДКАТЕГОРИЙ
    // ============================================
    function getSubcategoriesForCategory(categoryId) {
        if (categoryId === 'all') return [];
        return subcategories.filter(s => s.category_id === categoryId);
    }

    // ============================================
    // 5. РЕНДЕР КАТЕГОРИЙ
    // ============================================
    function renderCategories() {
        const container = document.getElementById('categoriesContainer');
        if (!container) return;

        container.innerHTML = '';
        categories.forEach(cat => {
            const btn = document.createElement('button');
            btn.className = 'catalog__category' + (cat.id === currentCategory ? ' catalog__category--active' : '');
            btn.dataset.category = cat.id;
            btn.innerHTML = `${window.LSYSTEM_ICON(cat.icon || 'speaker')}<span>${cat.name}</span>`;
            btn.addEventListener('click', () => selectCategory(cat.id));
            container.appendChild(btn);
        });
    }

    function renderSubcategories() {
        const container = document.getElementById('subcategoriesContainer');
        if (!container) return;

        const subcats = getSubcategoriesForCategory(currentCategory);

        if (subcats.length === 0 || currentCategory === 'all') {
            container.style.display = 'none';
            return;
        }

        container.style.display = 'flex';
        container.innerHTML = '';

        const allBtn = document.createElement('button');
        allBtn.className = 'catalog__subcategory' + (currentSubcategory === null ? ' catalog__subcategory--active' : '');
        allBtn.textContent = 'Все';
        allBtn.dataset.subcategory = 'all';
        allBtn.addEventListener('click', () => selectSubcategory(null));
        container.appendChild(allBtn);

        subcats.forEach(sub => {
            const btn = document.createElement('button');
            btn.className = 'catalog__subcategory' + (sub.id === currentSubcategory ? ' catalog__subcategory--active' : '');
            btn.textContent = sub.name;
            btn.dataset.subcategory = sub.id;
            btn.addEventListener('click', () => selectSubcategory(sub.id));
            container.appendChild(btn);
        });
    }

    function selectCategory(categoryId) {
        currentCategory = categoryId;
        currentSubcategory = null;
        visibleCount = 6;
        L.filters.currentCategory = categoryId;
        L.filters.currentSubcategory = null;

        document.querySelectorAll('.catalog__category').forEach(btn => {
            btn.classList.toggle('catalog__category--active', btn.dataset.category === categoryId);
        });

        renderSubcategories();
        filterAndRender();
    }

    function selectSubcategory(subcategoryId) {
        currentSubcategory = subcategoryId;
        visibleCount = 6;
        L.filters.currentSubcategory = subcategoryId;

        document.querySelectorAll('.catalog__subcategory').forEach(btn => {
            btn.classList.toggle('catalog__subcategory--active', btn.dataset.subcategory === (subcategoryId || 'all'));
        });

        filterAndRender();
    }

    // ============================================
    // 6. ФИЛЬТРАЦИЯ
    // ============================================
    function filterProducts() {
        let result = [...products];

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase().trim();
            result = result.filter(p =>
                p.title.toLowerCase().includes(query) ||
                (p.description && p.description.toLowerCase().includes(query))
            );
        }

        if (currentCategory !== 'all') {
            result = result.filter(p => p.category_id === currentCategory);
            if (currentSubcategory) {
                result = result.filter(p => p.subcategory_id === currentSubcategory);
            }
        }

        if (showNewOnly) {
            result = result.filter(p => p.is_new);
        }

        if (showInStockOnly) {
            result = result.filter(p => p.in_stock);
        }

        result = result.filter(p => p.price <= currentPrice);

        filteredProducts = result;
        return result;
    }

    // ============================================
    // 7. РЕНДЕР КАТАЛОГА
    // ============================================
    function renderCatalog(showAll = false) {
        const grid = document.getElementById('catalogGrid');
        const loadMoreBtn = document.getElementById('loadMore');
        if (!grid) return;

        const items = filterProducts();
        const limit = showAll ? items.length : Math.min(visibleCount, items.length);
        const toShow = items.slice(0, limit);

        if (toShow.length === 0) {
            grid.innerHTML = `
                <div class="catalog__empty">
                    <span class="catalog__empty-icon">${window.LSYSTEM_ICON('search')}</span>
                    <h3>Товаров не найдено</h3>
                    <p>Попробуйте изменить параметры поиска или фильтры</p>
                </div>
            `;
            if (loadMoreBtn) loadMoreBtn.classList.add('hidden');
            return;
        }

        grid.innerHTML = '';
        toShow.forEach(product => {
            const item = document.createElement('div');
            item.className = 'catalog__item';
            item.dataset.id = product.id;
            item.innerHTML = `
                <div class="catalog__item-photo">
                    ${getSvg(product.image || 'speaker')}
                    ${product.is_new ? '<span class="catalog__item-badge">NEW</span>' : ''}
                </div>
                <div class="catalog__item-title">${product.title}</div>
                <div class="catalog__item-price">${product.priceFormatted || new Intl.NumberFormat('ru-RU').format(product.price) + ' ₽'}</div>
                <div class="catalog__item-desc">${product.description || ''}</div>
                <button class="catalog__item-buy" data-id="${product.id}">Купить</button>
            `;
            item.addEventListener('click', function(e) {
                if (e.target.closest('.catalog__item-buy')) return;
                const id = this.dataset.id;
                window.location.href = `../Catalog/card.html?id=${id}`;
            });
            grid.appendChild(item);
        });

        if (loadMoreBtn) {
            if (items.length > visibleCount && !showAll) {
                loadMoreBtn.classList.remove('hidden');
                loadMoreBtn.textContent = `Показать ещё (${items.length - visibleCount})`;
            } else {
                loadMoreBtn.classList.add('hidden');
            }
        }
    }

    // ============================================
    // 8. HERO-КАРУСЕЛЬ
    // ============================================
    function renderHeroCards() {
        if (!slider) return;
        heroProducts = products.slice(0, 5);
        slider.innerHTML = '';
        heroProducts.forEach((product) => {
            const card = document.createElement('div');
            card.className = 'hero__card';
            card.dataset.id = product.id;
            card.innerHTML = `
                <div class="hero__card-photo">
                    ${getSvg(product.image || 'speaker')}
                </div>
                <div class="hero__card-title">${product.title}</div>
                <div class="hero__card-desc">${product.description || ''}</div>
                <div class="hero__card-price">${product.priceFormatted || new Intl.NumberFormat('ru-RU').format(product.price) + ' ₽'}</div>
                <button class="hero__card-buy" data-id="${product.id}">Купить</button>
            `;
            card.addEventListener('click', function(e) {
                if (e.target.closest('.hero__card-buy')) return;
                const id = this.dataset.id;
                window.location.href = `../Catalog/card.html?id=${id}`;
            });
            slider.appendChild(card);
        });
    }

    function renderHeroDots() {
        if (!dotsContainer) return;
        dotsContainer.innerHTML = '';
        heroProducts.forEach((_, i) => {
            const dot = document.createElement('span');
            dot.className = 'hero__dot' + (i === 0 ? ' active' : '');
            dot.dataset.index = i;
            dot.addEventListener('click', function() {
                clearInterval(heroAutoSlideInterval);
                goToHeroSlide(parseInt(this.dataset.index));
                setTimeout(startHeroAutoSlide, 3000);
            });
            dotsContainer.appendChild(dot);
        });
    }

    function goToHeroSlide(index) {
        const total = heroProducts.length;
        if (total === 0) return;
        if (index < 0) index = total - 1;
        if (index >= total) index = 0;
        heroCurrentIndex = index;
        if (slider) {
            slider.style.transition = 'transform 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
            slider.style.transform = `translateX(-${heroCurrentIndex * 100}%)`;
        }
        const dots = dotsContainer ? dotsContainer.querySelectorAll('.hero__dot') : [];
        dots.forEach((d, i) => {
            d.classList.toggle('active', i === heroCurrentIndex);
        });
    }

    function nextHeroSlide() {
        const total = heroProducts.length;
        if (total === 0) return;
        const nextIndex = (heroCurrentIndex + 1) % total;
        goToHeroSlide(nextIndex);
    }

    function prevHeroSlide() {
        const total = heroProducts.length;
        if (total === 0) return;
        const prevIndex = (heroCurrentIndex - 1 + total) % total;
        goToHeroSlide(prevIndex);
    }

    function startHeroAutoSlide() {
        clearInterval(heroAutoSlideInterval);
        if (heroProducts.length > 1) {
            heroAutoSlideInterval = setInterval(function() {
                const nextIndex = (heroCurrentIndex + 1) % heroProducts.length;
                goToHeroSlide(nextIndex);
            }, 4000);
        }
    }

    function initHero() {
        renderHeroCards();
        renderHeroDots();
        if (heroProducts.length > 0) {
            goToHeroSlide(0);
            startHeroAutoSlide();
        }
    }

    // ============================================
    // 9. ОБРАБОТЧИКИ КНОПОК HERO
    // ============================================
    if (prevBtn) {
        const newPrevBtn = prevBtn.cloneNode(true);
        prevBtn.parentNode.replaceChild(newPrevBtn, prevBtn);
        newPrevBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            clearInterval(heroAutoSlideInterval);
            prevHeroSlide();
            setTimeout(startHeroAutoSlide, 3000);
        });
    }

    if (nextBtn) {
        const newNextBtn = nextBtn.cloneNode(true);
        nextBtn.parentNode.replaceChild(newNextBtn, nextBtn);
        newNextBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            clearInterval(heroAutoSlideInterval);
            nextHeroSlide();
            setTimeout(startHeroAutoSlide, 3000);
        });
    }

    // ============================================
    // 10. НАВЕДЕНИЕ НА КАРУСЕЛЬ (пауза)
    // ============================================
    const cardWrapper = document.querySelector('.hero__card-wrapper');
    if (cardWrapper) {
        cardWrapper.addEventListener('mouseenter', function() {
            clearInterval(heroAutoSlideInterval);
        });
        cardWrapper.addEventListener('mouseleave', function() {
            startHeroAutoSlide();
        });
    }

    // ============================================
    // 11. ТАЧ-СОБЫТИЯ (свайп)
    // ============================================
    if (slider) {
        let touchStartX = 0;
        let isSwiping = false;

        slider.addEventListener('touchstart', function(e) {
            touchStartX = e.changedTouches[0].screenX;
            isSwiping = true;
            clearInterval(heroAutoSlideInterval);
        }, { passive: true });

        slider.addEventListener('touchend', function(e) {
            if (!isSwiping) return;
            isSwiping = false;
            const touchEndX = e.changedTouches[0].screenX;
            const diff = touchStartX - touchEndX;
            if (Math.abs(diff) > 40) {
                if (diff > 0) {
                    nextHeroSlide();
                } else {
                    prevHeroSlide();
                }
                setTimeout(startHeroAutoSlide, 3000);
            } else {
                startHeroAutoSlide();
            }
        }, { passive: true });
    }

    // ============================================
    // 12. МЕРЦАНИЕ БУКВ
    // ============================================
    function initCharFlicker() {
        const chars = document.querySelectorAll('.hero__char');
        if (!chars.length) return;

        function toggleChar(charEl) {
            charEl.classList.toggle('off');
        }

        function randomInterval(min, max) {
            return Math.floor(Math.random() * (max - min + 1) + min) * 1000;
        }

        chars.forEach((char, index) => {
            function scheduleFlicker() {
                const delay = randomInterval(5, 15);
                setTimeout(() => {
                    const flickCount = Math.floor(Math.random() * 2) + 1;
                    let count = 0;

                    function doFlick() {
                        if (count >= flickCount) {
                            scheduleFlicker();
                            return;
                        }
                        toggleChar(char);
                        count++;
                        setTimeout(doFlick, 80 + Math.random() * 150);
                    }
                    doFlick();
                }, delay);
            }
            setTimeout(scheduleFlicker, 400 + index * 250);
        });

        setInterval(() => {
            if (Math.random() < 0.12) {
                chars.forEach(c => {
                    if (Math.random() < 0.25) {
                        toggleChar(c);
                        setTimeout(() => {
                            toggleChar(c);
                        }, 100 + Math.random() * 130);
                    }
                });
            }
        }, 8000);
    }

    // ============================================
    // 13. РЕНДЕР ПАРТНЁРОВ
    // ============================================
    function renderPartners() {
        const container = document.getElementById('modalPartners');
        if (!container) return;

        container.innerHTML = '';
        partners.forEach(p => {
            const link = document.createElement('a');
            link.className = 'modal__partner';
            link.dataset.partner = p.id;
            link.href = p.url || '#';
            link.innerHTML = `
                <span class="modal__partner-icon">${window.LSYSTEM_ICON(p.icon || 'store')}</span>
                <span class="modal__partner-name">${p.name}</span>
            `;
            link.addEventListener('click', function(e) {
                e.preventDefault();
                const partnerName = this.dataset.partner;
                const productNameEl = document.getElementById('modalProductName');
                const productName = productNameEl ? productNameEl.textContent : 'товар';
                alert(`Вы переходите на сайт ${partnerName} для покупки "${productName}"`);
            });
            container.appendChild(link);
        });
    }

    function renderFooterPartners() {
        const container = document.getElementById('footerPartners');
        if (!container) return;

        container.innerHTML = '';
        partners.slice(0, 8).forEach(p => {
            const span = document.createElement('span');
            span.className = 'footer__partner';
            span.textContent = p.name;
            container.appendChild(span);
        });
    }

    // ============================================
    // 14. МОДАЛКИ
    // ============================================
    function openBuyModal(productId) {
        if (typeof window.openBuyModal === 'function') {
            window.openBuyModal(productId);
        } else {
            console.warn('openBuyModal не найден в components.js');
        }
    }

    function closeBuyModal() {
        const modal = document.getElementById('buyModal');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    function openCallModal() {
        if (typeof window.openCallModal === 'function') {
            window.openCallModal();
        } else {
            console.warn('openCallModal не найден в components.js');
        }
    }

    function closeCallModal() {
        const callModal = document.getElementById('callModal');
        if (callModal) {
            callModal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    // ============================================
    // 15. ОБРАБОТЧИКИ
    // ============================================

    // ——— Поиск ———
    const searchInput = document.getElementById('searchInput');
    const searchClear = document.getElementById('searchClear');

    if (searchInput) {
        searchInput.addEventListener('input', function() {
            searchQuery = this.value;
            visibleCount = 6;
            L.filters.searchQuery = searchQuery;
            filterAndRender();
            if (searchClear) {
                searchClear.style.display = searchQuery ? 'block' : 'none';
            }
        });
    }

    if (searchClear) {
        searchClear.addEventListener('click', function() {
            if (searchInput) {
                searchInput.value = '';
                searchQuery = '';
                visibleCount = 6;
                L.filters.searchQuery = '';
                filterAndRender();
                this.style.display = 'none';
            }
        });
    }

    // ——— Цена ———
    const priceSlider = document.getElementById('priceSlider');
    const priceValue = document.getElementById('priceValue');

    if (priceSlider && priceValue) {
        priceSlider.addEventListener('input', function() {
            currentPrice = parseInt(this.value);
            priceValue.textContent = new Intl.NumberFormat('ru-RU').format(currentPrice) + ' ₽';
            visibleCount = 6;
            L.filters.currentPrice = currentPrice;
            filterAndRender();
        });
    }

    // ——— Новинки ———
    const newOnlyCheckbox = document.getElementById('newOnly');
    if (newOnlyCheckbox) {
        newOnlyCheckbox.addEventListener('change', function() {
            showNewOnly = this.checked;
            visibleCount = 6;
            L.filters.showNewOnly = showNewOnly;
            filterAndRender();
        });
    }

    // ——— В наличии ———
    const inStockCheckbox = document.getElementById('inStockOnly');
    if (inStockCheckbox) {
        inStockCheckbox.addEventListener('change', function() {
            showInStockOnly = this.checked;
            visibleCount = 6;
            L.filters.showInStockOnly = showInStockOnly;
            filterAndRender();
        });
    }

    // ——— Показать больше ———
    const loadMoreBtn = document.getElementById('loadMore');
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', function() {
            renderCatalog(true);
        });
    }

    // ——— Модалка покупки ———
    const modalClose = document.getElementById('modalClose');
    const modalOverlay = document.getElementById('buyModal');

    if (modalClose) {
        modalClose.addEventListener('click', closeBuyModal);
    }

    if (modalOverlay) {
        modalOverlay.addEventListener('click', function(e) {
            if (e.target === this) {
                closeBuyModal();
            }
        });
    }

    // ——— Модалка звонка ———
    const callModalClose = document.getElementById('callModalClose');
    const callModalOverlay = document.getElementById('callModal');
    const callNowBtn = document.getElementById('callNowBtn');

    if (callModalClose) {
        callModalClose.addEventListener('click', closeCallModal);
    }

    if (callModalOverlay) {
        callModalOverlay.addEventListener('click', function(e) {
            if (e.target === this) {
                closeCallModal();
            }
        });
    }

    if (callNowBtn) {
        callNowBtn.addEventListener('click', function() {
            window.location.href = 'tel:+78005553535';
        });
    }

    // ——— Кнопки "Горячая линия" ———
    document.addEventListener('DOMContentLoaded', function() {
        const callButtons = document.querySelectorAll('#callButton');
        callButtons.forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                openCallModal();
            });
        });

        const footerCallBtn = document.getElementById('footerCallBtn');
        if (footerCallBtn) {
            footerCallBtn.addEventListener('click', function(e) {
                e.preventDefault();
                openCallModal();
            });
        }
    });

    // ——— Кнопка "Реквизиты" ———
    const requisitesBtn = document.getElementById('requisitesBtn');
    const requisitesModal = document.getElementById('requisitesModal');
    const requisitesModalClose = document.getElementById('requisitesModalClose');

    if (requisitesBtn && requisitesModal) {
        requisitesBtn.addEventListener('click', function(e) {
            e.preventDefault();
            requisitesModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        });
    }

    if (requisitesModalClose && requisitesModal) {
        requisitesModalClose.addEventListener('click', function() {
            requisitesModal.classList.remove('active');
            document.body.style.overflow = '';
        });
    }

    if (requisitesModal) {
        requisitesModal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    }

    // ——— Копирование реквизитов ———
    const copyRequisitesBtn = document.getElementById('copyRequisitesBtn');
    if (copyRequisitesBtn) {
        copyRequisitesBtn.addEventListener('click', function() {
            const items = document.querySelectorAll('.requisites-item');
            let text = 'РЕКВИЗИТЫ LSYSTEM\n\n';
            items.forEach(item => {
                const label = item.querySelector('.requisites-label')?.textContent || '';
                const value = item.querySelector('.requisites-value')?.textContent || '';
                text += `${label}: ${value}\n`;
            });

            navigator.clipboard.writeText(text).then(() => {
                const originalText = this.innerHTML;
                this.innerHTML = `
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    Скопировано!
                `;
                this.style.borderColor = '#66dd88';
                this.style.color = '#66dd88';
                setTimeout(() => {
                    this.innerHTML = originalText;
                    this.style.borderColor = '';
                    this.style.color = '';
                }, 2500);
            }).catch(() => {
                alert('Не удалось скопировать. Попробуйте вручную.');
            });
        });
    }

    // ——— Скачивание реквизитов ———
    const downloadRequisitesBtn = document.getElementById('downloadRequisitesBtn');
    if (downloadRequisitesBtn) {
        downloadRequisitesBtn.addEventListener('click', function() {
            const items = document.querySelectorAll('.requisites-item');
            let text = 'РЕКВИЗИТЫ LSYSTEM\n\n';
            items.forEach(item => {
                const label = item.querySelector('.requisites-label')?.textContent || '';
                const value = item.querySelector('.requisites-value')?.textContent || '';
                text += `${label}: ${value}\n`;
            });

            const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'LSYSTEM_реквизиты.txt';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            const originalText = this.innerHTML;
            this.innerHTML = `
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                </svg>
                Скачано!
            `;
            this.style.borderColor = '#66dd88';
            this.style.color = '#66dd88';
            setTimeout(() => {
                this.innerHTML = originalText;
                this.style.borderColor = '';
                this.style.color = '';
            }, 2500);
        });
    }

    // ——— Кнопки "Купить" ———
    document.addEventListener('click', function(e) {
        const buyBtn = e.target.closest('.hero__card-buy, .catalog__item-buy');
        if (buyBtn) {
            e.preventDefault();
            e.stopPropagation();
            const id = buyBtn.dataset.id;
            openBuyModal(id);
        }
    });

    // ——— Закрытие по Escape ———
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeBuyModal();
            closeCallModal();
            if (requisitesModal && requisitesModal.classList.contains('active')) {
                requisitesModal.classList.remove('active');
                document.body.style.overflow = '';
            }
        }
    });

    // ============================================
    // 16. ОБЩАЯ ФУНКЦИЯ
    // ============================================
    function filterAndRender() {
        renderCatalog();
    }

    // ============================================
    // 17. ПРИМЕНЕНИЕ ДАННЫХ
    // ============================================
    function applyData() {
        const data = L.getData();
        products = data.products || [];
        categories = data.categories || [];
        subcategories = data.subcategories || [];
        partners = data.partners || [];

        const f = L.filters;
        currentCategory = f.currentCategory || 'all';
        currentSubcategory = f.currentSubcategory || null;
        currentPrice = f.currentPrice || 500000;
        showNewOnly = f.showNewOnly || false;
        showInStockOnly = f.showInStockOnly !== undefined ? f.showInStockOnly : true;
        visibleCount = f.visibleCount || 6;
        searchQuery = f.searchQuery || '';

        if (searchInput) {
            searchInput.value = searchQuery;
            if (searchClear) {
                searchClear.style.display = searchQuery ? 'block' : 'none';
            }
        }

        if (priceSlider && priceValue) {
            priceSlider.value = currentPrice;
            priceValue.textContent = new Intl.NumberFormat('ru-RU').format(currentPrice) + ' ₽';
        }

        if (newOnlyCheckbox) {
            newOnlyCheckbox.checked = showNewOnly;
        }

        if (inStockCheckbox) {
            inStockCheckbox.checked = showInStockOnly;
        }

        console.log('Данные применены:');
        console.log('   Категорий:', categories.length);
        console.log('   Товаров:', products.length);
        console.log('   Партнёров:', partners.length);
    }

    // ============================================
    // 18. РЕНДЕР ВСЕГО
    // ============================================
    function renderAll() {
        renderCategories();
        renderSubcategories();
        renderPartners();
        renderFooterPartners();
        renderCatalog();
    }

    // ============================================
    // 19. ПОКАЗАТЬ ЛОАДЕР
    // ============================================
    function showLoader() {
        const grid = document.getElementById('catalogGrid');
        if (grid && !grid.innerHTML.trim()) {
            grid.innerHTML = `
                <div class="catalog__empty" style="padding:60px 20px;">
                    <span style="font-size:28px; display:block; margin-bottom:10px;"></span>
                    <h3 style="color:rgba(255,255,255,0.3); font-size:18px;">Загрузка каталога...</h3>
                </div>
            `;
        }
    }

    // ============================================
    // 20. ИНИЦИАЛИЗАЦИЯ
    // ============================================
    let initialized = false;

    function renderReadyData() {
        applyData();
        renderAll();

        if (!initialized) {
            initialized = true;
            initHero();
            initCharFlicker();
        }
    }

    function init() {
        const L = window.LSYSTEM;

        if (!L) {
            throw new Error('LSYSTEM не загружен: проверьте порядок script-тегов');
        }

        injectImageModalStyles();

        if (L.onUpdate) {
            L.onUpdate(renderReadyData);
        }

        if (L.loadAllData) {
            Promise.resolve(L.loadAllData()).then(() => {
                if (L.isLoaded && L.isLoaded()) {
                    renderReadyData();
                }
            });
        } else if (L.isLoaded && L.isLoaded()) {
            renderReadyData();
        }
    }

    // ============================================
    // 21. ЗАПУСК
    // ============================================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // ============================================
    // 22. ЭКСПОРТ
    // ============================================
    window.openBuyModal = openBuyModal;
    window.closeBuyModal = closeBuyModal;
    window.getSvg = getSvg;
    window.openCallModal = openCallModal;
    window.closeCallModal = closeCallModal;
    window.openImageModal = openImageModal;

})();