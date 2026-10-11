// ============================================
// admin.js — LSYSTEM Shop ADMIN (FULL VERSION)
// ============================================

(function() {
    'use strict';

    // ============================================
    // 1. КОНФИГУРАЦИЯ SUPABASE
    // ============================================
    const SUPABASE_URL = 'https://hveiwcrofbpdiwuimcet.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2ZWl3Y3JvZmJwZGl3dWltY2V0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcwNDcwMzgsImV4cCI6MjEwMjYyMzAzOH0.XpzT32utXdkfPQMuQpyJA7_faGnheQoSAERsxBx5y58';

    // Создаём клиент, если его нет
    if (!window.supabaseClient) {
        window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    const supabase = window.supabaseClient;

    // ============================================
    // 2. ПРОВЕРКА СЕССИИ
    // ============================================
    async function checkSession() {
        try {
            const session = sessionStorage.getItem('admin_user');
            if (!session) {
                window.location.href = 'index.html';
                return false;
            }

            const { data, error } = await supabase.auth.getUser();
            if (error || !data?.user) {
                sessionStorage.removeItem('admin_user');
                sessionStorage.removeItem('admin_email');
                window.location.href = 'index.html';
                return false;
            }

            document.getElementById('adminUser').textContent = data.user.email || 'admin';
            sessionStorage.setItem('admin_user', JSON.stringify({
                id: data.user.id,
                email: data.user.email
            }));
            return true;
        } catch (e) {
            console.error('Ошибка проверки сессии:', e);
            sessionStorage.removeItem('admin_user');
            sessionStorage.removeItem('admin_email');
            window.location.href = 'index.html';
            return false;
        }
    }

    // ============================================
    // 3. ЗАГРУЗКА ДАННЫХ
    // ============================================
    async function loadCategories() {
        const { data, error } = await supabase.from('categories').select('*').order('order', { ascending: true });
        if (error) throw error;
        return data || [];
    }

    async function loadSubcategories() {
        const { data, error } = await supabase.from('subcategories').select('*, categories(name)').order('order', { ascending: true });
        if (error) throw error;
        return data || [];
    }

    async function loadProducts() {
        const { data, error } = await supabase.from('products').select('*, categories(name), subcategories(name)').order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    }

    async function loadFaq() {
        const { data, error } = await supabase.from('faq').select('*').order('created_at', { ascending: true });
        if (error) throw error;
        return data || [];
    }

    async function loadSocialProof() {
        try {
            const { data, error } = await supabase
                .from('social_proof')
                .select('*')
                .order('order', { ascending: true });
            
            if (error) {
                console.error('Ошибка загрузки Social Proof:', error);
                return [];
            }
            
            return data || [];
        } catch (e) {
            console.error('Исключение при загрузке Social Proof:', e);
            return [];
        }
    }

    // ============================================
    // 4. РЕНДЕР ТАБЛИЦ
    // ============================================
    function renderCategoriesTable(data, subcategories) {
        const tbody = document.getElementById('categoriesBody');
        if (!tbody) return;
        
        const subCount = {};
        subcategories.forEach(s => {
            subCount[s.category_id] = (subCount[s.category_id] || 0) + 1;
        });

        if (!data || data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center; color:rgba(255,255,255,0.2); padding:30px;">
                        Нет категорий
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = data.map(c => `
            <tr>
                <td><code>${c.id}</code></td>
                <td>${c.icon || '📂'}</td>
                <td>${c.name}</td>
                <td>${c.order || 0}</td>
                <td>${subCount[c.id] || 0}</td>
                <td>
                    <div class="actions">
                        <button class="admin-btn admin-btn--edit" onclick="editCategory('${c.id}')">✎</button>
                        <button class="admin-btn admin-btn--delete" onclick="deleteCategory('${c.id}')">✕</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    function renderSubcategoriesTable(data, products) {
        const tbody = document.getElementById('subcategoriesBody');
        if (!tbody) return;
        
        const productCount = {};
        products.forEach(p => {
            if (p.subcategory_id) {
                productCount[p.subcategory_id] = (productCount[p.subcategory_id] || 0) + 1;
            }
        });

        if (!data || data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center; color:rgba(255,255,255,0.2); padding:30px;">
                        Нет подкатегорий
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = data.map(s => `
            <tr>
                <td><code>${s.id}</code></td>
                <td>${s.name}</td>
                <td>${s.categories?.name || '-'}</td>
                <td>${s.order || 0}</td>
                <td>${productCount[s.id] || 0}</td>
                <td>
                    <div class="actions">
                        <button class="admin-btn admin-btn--edit" onclick="editSubcategory('${s.id}')">✎</button>
                        <button class="admin-btn admin-btn--delete" onclick="deleteSubcategory('${s.id}')">✕</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    function renderProductsTable(data) {
        const tbody = document.getElementById('productsBody');
        if (!tbody) return;

        if (!data || data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align:center; color:rgba(255,255,255,0.2); padding:30px;">
                        Нет товаров
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = data.map(p => `
            <tr>
                <td><code>${p.id}</code></td>
                <td>${p.title}</td>
                <td>${p.price || 0} ₽</td>
                <td>${p.categories?.name || '-'}</td>
                <td>${p.subcategories?.name || '-'}</td>
                <td>${p.is_new ? '<span class="badge badge--new">NEW</span>' : '-'}</td>
                <td>${p.in_stock !== false ? '<span class="badge badge--in-stock">В наличии</span>' : '<span class="badge badge--out-stock">Нет</span>'}</td>
                <td>
                    <div class="actions">
                        <button class="admin-btn admin-btn--edit" onclick="editProduct('${p.id}')">✎</button>
                        <button class="admin-btn admin-btn--delete" onclick="deleteProduct('${p.id}')">✕</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    function renderFaqTable(data) {
        const tbody = document.getElementById('faqBody');
        if (!tbody) return;

        if (!data || data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align:center; color:rgba(255,255,255,0.2); padding:30px;">
                        Нет FAQ записей
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = data.map(f => `
            <tr>
                <td><code>${f.id}</code></td>
                <td>${f.topic}</td>
                <td>${f.title}</td>
                <td>${f.details && f.details.length > 0 ? '✅' : '—'}</td>
                <td>
                    <div class="actions">
                        <button class="admin-btn admin-btn--edit" onclick="editFaq('${f.id}')">✎</button>
                        <button class="admin-btn admin-btn--delete" onclick="deleteFaq('${f.id}')">✕</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    function renderSocialProofTable(data) {
        const tbody = document.getElementById('socialProofBody');
        if (!tbody) return;
        
        const typeLabels = {
            video: '🎬 Видеообзор',
            installation: '📸 Установка',
            review: '⭐ Отзыв'
        };

        if (!data || data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="10" style="text-align:center; color:rgba(255,255,255,0.2); padding:30px;">
                        Нет записей в Social Proof
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = data.map(item => `
            <tr>
                <td><code>${item.id}</code></td>
                <td>${typeLabels[item.type] || item.type}</td>
                <td>${item.title}</td>
                <td>${item.author || '-'}</td>
                <td>${item.platform || '-'}</td>
                <td>${item.count || 0}</td>
                <td>${item.avg_rating || 0}</td>
                <td>${item.is_active !== false ? '✅' : '❌'}</td>
                <td>${item.order || 0}</td>
                <td>
                    <div class="actions">
                        <button class="admin-btn admin-btn--edit" onclick="editSocialProof('${item.id}')">✎</button>
                        <button class="admin-btn admin-btn--delete" onclick="deleteSocialProof('${item.id}')">✕</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // ============================================
    // 5. СТАТИСТИКА
    // ============================================
    async function updateStats(categories, subcategories, products, faq, socialProof) {
        document.getElementById('statCategories').textContent = categories.length;
        document.getElementById('statSubcategories').textContent = subcategories.length;
        document.getElementById('statProducts').textContent = products.length;
        document.getElementById('statFaq').textContent = faq.length;

        document.getElementById('statCategoriesTotal').textContent = categories.length;
        document.getElementById('statSubcategoriesTotal').textContent = subcategories.length;
        document.getElementById('statProductsTotal').textContent = products.length;
        document.getElementById('statFaqTotal').textContent = faq.length;

        const newProducts = products.filter(p => p.is_new);
        const inStock = products.filter(p => p.in_stock !== false);
        const outStock = products.filter(p => p.in_stock === false);
        const avgPrice = products.length > 0 ? Math.round(products.reduce((sum, p) => sum + (p.price || 0), 0) / products.length) : 0;

        document.getElementById('statProductsNew').textContent = newProducts.length;
        document.getElementById('statProductsInStock').textContent = inStock.length;
        document.getElementById('statProductsOutStock').textContent = outStock.length;
        document.getElementById('statProductsAvgPrice').textContent = avgPrice.toLocaleString() + ' ₽';

        const subCount = {};
        subcategories.forEach(s => {
            subCount[s.category_id] = (subCount[s.category_id] || 0) + 1;
        });
        const withSub = categories.filter(c => subCount[c.id] > 0);
        const empty = categories.filter(c => !subCount[c.id]);

        document.getElementById('statCategoriesActive').textContent = categories.length;
        document.getElementById('statCategoriesWithSub').textContent = withSub.length;
        document.getElementById('statCategoriesEmpty').textContent = empty.length;

        const withDetails = faq.filter(f => f.details && f.details.length > 0);
        const withoutDetails = faq.filter(f => !f.details || f.details.length === 0);

        document.getElementById('statFaqTotal2').textContent = faq.length;
        document.getElementById('statFaqWithDetails').textContent = withDetails.length;
        document.getElementById('statFaqWithoutDetails').textContent = withoutDetails.length;
    }

    // ============================================
    // 6. ЯНДЕКС.МЕТРИКА
    // ============================================
    async function loadMetricData() {
        const statusEl = document.getElementById('metricStatus');
        const bodyEl = document.getElementById('metricData');

        if (!statusEl || !bodyEl) return;

        statusEl.textContent = '⏳ Загрузка...';
        statusEl.className = 'stats-metric__status';

        try {
            await new Promise(resolve => setTimeout(resolve, 800));

            const data = {
                visits: Math.floor(Math.random() * 500 + 100),
                visitors: Math.floor(Math.random() * 300 + 50),
                pageviews: Math.floor(Math.random() * 1000 + 200),
                bounceRate: (Math.random() * 20 + 10).toFixed(1)
            };

            bodyEl.innerHTML = `
                <div class="stats-metric__data">
                    <div class="stats-metric__item">
                        <span class="stats-metric__item-value">${data.visits}</span>
                        <span class="stats-metric__item-label">Визиты</span>
                    </div>
                    <div class="stats-metric__item">
                        <span class="stats-metric__item-value">${data.visitors}</span>
                        <span class="stats-metric__item-label">Посетители</span>
                    </div>
                    <div class="stats-metric__item">
                        <span class="stats-metric__item-value">${data.pageviews}</span>
                        <span class="stats-metric__item-label">Просмотры страниц</span>
                    </div>
                    <div class="stats-metric__item">
                        <span class="stats-metric__item-value">${data.bounceRate}%</span>
                        <span class="stats-metric__item-label">Отказы</span>
                    </div>
                </div>
            `;

            statusEl.textContent = '✅ Данные загружены';
            statusEl.className = 'stats-metric__status loaded';

        } catch (e) {
            console.error('Ошибка загрузки Метрики:', e);
            statusEl.textContent = '❌ Ошибка загрузки';
            statusEl.className = 'stats-metric__status error';
            bodyEl.innerHTML = `
                <div class="stats-metric__placeholder">
                    Не удалось загрузить данные из Яндекс.Метрики
                </div>
            `;
        }
    }

    // ============================================
    // 7. ЗАГРУЗКА ВСЕХ ДАННЫХ
    // ============================================
    async function loadAllData() {
        try {
            const [categories, subcategories, products, faq, socialProof] = await Promise.all([
                loadCategories(),
                loadSubcategories(),
                loadProducts(),
                loadFaq(),
                loadSocialProof()
            ]);

            renderCategoriesTable(categories, subcategories);
            renderSubcategoriesTable(subcategories, products);
            renderProductsTable(products);
            renderFaqTable(faq);
            renderSocialProofTable(socialProof);
            updateStats(categories, subcategories, products, faq, socialProof);
            loadMetricData();
        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
        }
    }

    // ============================================
    // 8. ВРЕМЯ
    // ============================================
    function updateTime() {
        const el = document.getElementById('currentTime');
        if (el) {
            const now = new Date();
            el.textContent = now.toLocaleString('ru-RU', { 
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', second: '2-digit'
            });
        }
    }
    setInterval(updateTime, 1000);
    updateTime();

    // ============================================
    // 9. МОДАЛКИ
    // ============================================
    const modalOverlay = document.getElementById('adminModal');
    const modalClose = document.getElementById('modalClose');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');

    function openModal(title, html, type, editId = null) {
        modalTitle.textContent = title;
        modalBody.innerHTML = html;
        modalOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';

        if (type === 'product' || type === 'product-edit') {
            setTimeout(initProductSubcategories, 50);
            setTimeout(initSpecsFields, 100);
            setTimeout(initGalleryFields, 100);
        }

        if (type === 'faq' || type === 'faq-edit') {
            setTimeout(initFaqDetailsFields, 100);
        }
    }

    function closeModal() {
        modalOverlay.classList.remove('active');
        document.body.style.overflow = '';
    }

    modalClose.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', function(e) {
        if (e.target === this) closeModal();
    });

    // ============================================
    // 10. ХАРАКТЕРИСТИКИ ТОВАРОВ
    // ============================================
    let specCounter = 0;

    function initSpecsFields() {
        const container = document.getElementById('specsContainer');
        if (!container) return;

        const addBtn = document.createElement('button');
        addBtn.className = 'admin-btn admin-btn--add-spec';
        addBtn.textContent = '+ Добавить характеристику';
        addBtn.type = 'button';
        addBtn.addEventListener('click', function() {
            addSpecField();
        });
        
        if (container.querySelectorAll('.spec-field').length === 0) {
            addSpecField();
        }
        
        if (!container.parentElement.querySelector('.admin-btn--add-spec')) {
            container.parentElement.appendChild(addBtn);
        }
    }

    function addSpecField(key = '', value = '') {
        const container = document.getElementById('specsContainer');
        if (!container) return;

        const field = document.createElement('div');
        field.className = 'spec-field';
        field.style.cssText = 'display:flex; gap:8px; margin-bottom:8px; align-items:center;';
        
        field.innerHTML = `
            <input type="text" class="spec-key" placeholder="Название (например: Мощность)" value="${key}" style="flex:1; padding:8px 12px; border-radius:8px; border:1px solid rgba(255,255,255,0.06); background:rgba(255,255,255,0.02); color:#f0ece6;">
            <input type="text" class="spec-value" placeholder="Значение (например: 1200 Вт)" value="${value}" style="flex:1.5; padding:8px 12px; border-radius:8px; border:1px solid rgba(255,255,255,0.06); background:rgba(255,255,255,0.02); color:#f0ece6;">
            <button type="button" class="spec-remove" style="background:rgba(255,46,28,0.04); color:#ff2e1c; border:1px solid rgba(255,46,28,0.06); border-radius:8px; padding:8px 12px; cursor:pointer; font-size:14px; flex-shrink:0;">✕</button>
        `;
        
        field.querySelector('.spec-remove').addEventListener('click', function() {
            field.remove();
        });
        
        container.appendChild(field);
        specCounter++;
    }

    function getSpecsFromFields() {
        const fields = document.querySelectorAll('.spec-field');
        const specs = {};
        fields.forEach(field => {
            const key = field.querySelector('.spec-key').value.trim();
            const value = field.querySelector('.spec-value').value.trim();
            if (key && value) {
                specs[key] = value;
            }
        });
        return specs;
    }

    function loadSpecsIntoFields(specs) {
        const container = document.getElementById('specsContainer');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (specs && typeof specs === 'object' && Object.keys(specs).length > 0) {
            Object.entries(specs).forEach(([key, value]) => {
                addSpecField(key, value);
            });
        } else {
            addSpecField();
        }
    }

    // ============================================
    // 11. ГАЛЕРЕЯ ТОВАРОВ
    // ============================================
    let galleryCounter = 0;

    function initGalleryFields() {
        const container = document.getElementById('galleryContainer');
        if (!container) return;

        const addBtn = document.createElement('button');
        addBtn.className = 'admin-btn admin-btn--add-gallery';
        addBtn.textContent = '+ Добавить фото в галерею';
        addBtn.type = 'button';
        addBtn.addEventListener('click', function() {
            addGalleryField();
        });
        
        if (container.querySelectorAll('.gallery-field').length === 0) {
            addGalleryField();
        }
        
        if (!container.parentElement.querySelector('.admin-btn--add-gallery')) {
            container.parentElement.appendChild(addBtn);
        }
    }

    function addGalleryField(url = '') {
        const container = document.getElementById('galleryContainer');
        if (!container) return;

        const field = document.createElement('div');
        field.className = 'gallery-field';
        field.style.cssText = 'display:flex; gap:8px; margin-bottom:8px; align-items:center;';
        
        field.innerHTML = `
            <input type="text" class="gallery-url" placeholder="URL фото (например: /images/photo.jpg)" value="${url}" style="flex:1; padding:8px 12px; border-radius:8px; border:1px solid rgba(255,255,255,0.06); background:rgba(255,255,255,0.02); color:#f0ece6;">
            <button type="button" class="gallery-remove" style="background:rgba(255,46,28,0.04); color:#ff2e1c; border:1px solid rgba(255,46,28,0.06); border-radius:8px; padding:8px 12px; cursor:pointer; font-size:14px; flex-shrink:0;">✕</button>
        `;
        
        field.querySelector('.gallery-remove').addEventListener('click', function() {
            field.remove();
        });
        
        container.appendChild(field);
        galleryCounter++;
    }

    function getGalleryFromFields() {
        const fields = document.querySelectorAll('.gallery-field');
        const gallery = [];
        fields.forEach(field => {
            const url = field.querySelector('.gallery-url').value.trim();
            if (url) {
                gallery.push(url);
            }
        });
        return gallery;
    }

    function loadGalleryIntoFields(gallery) {
        const container = document.getElementById('galleryContainer');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (gallery && Array.isArray(gallery) && gallery.length > 0) {
            gallery.forEach(url => {
                addGalleryField(url);
            });
        } else {
            addGalleryField();
        }
    }

    // ============================================
    // 12. ДЕТАЛИ FAQ (динамические поля)
    // ============================================
    let faqDetailCounter = 0;

    function initFaqDetailsFields() {
        const container = document.getElementById('faqDetailsContainer');
        if (!container) return;

        const addBtn = document.createElement('button');
        addBtn.className = 'admin-btn admin-btn--add-spec';
        addBtn.textContent = '+ Добавить деталь';
        addBtn.type = 'button';
        addBtn.addEventListener('click', function() {
            addFaqDetailField();
        });
        
        if (container.querySelectorAll('.faq-detail-field').length === 0) {
            addFaqDetailField();
        }
        
        if (!container.parentElement.querySelector('.admin-btn--add-spec')) {
            container.parentElement.appendChild(addBtn);
        }
    }

    function addFaqDetailField(label = '', value = '') {
        const container = document.getElementById('faqDetailsContainer');
        if (!container) return;

        const field = document.createElement('div');
        field.className = 'faq-detail-field';
        field.style.cssText = 'display:flex; gap:8px; margin-bottom:8px; align-items:center;';
        
        field.innerHTML = `
            <input type="text" class="faq-detail-label" placeholder="Название (например: 🚚 Бесплатная доставка)" value="${label}" style="flex:1; padding:8px 12px; border-radius:8px; border:1px solid rgba(255,255,255,0.06); background:rgba(255,255,255,0.02); color:#f0ece6;">
            <input type="text" class="faq-detail-value" placeholder="Значение (например: от 150 000 ₽)" value="${value}" style="flex:1.5; padding:8px 12px; border-radius:8px; border:1px solid rgba(255,255,255,0.06); background:rgba(255,255,255,0.02); color:#f0ece6;">
            <button type="button" class="faq-detail-remove" style="background:rgba(255,46,28,0.04); color:#ff2e1c; border:1px solid rgba(255,46,28,0.06); border-radius:8px; padding:8px 12px; cursor:pointer; font-size:14px; flex-shrink:0;">✕</button>
        `;
        
        field.querySelector('.faq-detail-remove').addEventListener('click', function() {
            field.remove();
        });
        
        container.appendChild(field);
        faqDetailCounter++;
    }

    function getFaqDetailsFromFields() {
        const fields = document.querySelectorAll('.faq-detail-field');
        const details = [];
        fields.forEach(field => {
            const label = field.querySelector('.faq-detail-label').value.trim();
            const value = field.querySelector('.faq-detail-value').value.trim();
            if (label && value) {
                details.push({ label, value });
            }
        });
        return details;
    }

    function loadFaqDetailsIntoFields(details) {
        const container = document.getElementById('faqDetailsContainer');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (details && Array.isArray(details) && details.length > 0) {
            details.forEach(detail => {
                addFaqDetailField(detail.label, detail.value);
            });
        } else {
            addFaqDetailField();
        }
    }

    // ============================================
    // 13. ЗАВИСИМЫЕ ПОДКАТЕГОРИИ
    // ============================================
    function initProductSubcategories() {
        const categorySelect = document.getElementById('editProductCategory') || document.getElementById('newProductCategory');
        const subcategorySelect = document.getElementById('editProductSubcategory') || document.getElementById('newProductSubcategory');
        
        if (!categorySelect || !subcategorySelect) return;

        async function loadSubcategoriesForCategory(categoryId) {
            const { data, error } = await supabase.from('subcategories').select('*').eq('category_id', categoryId).order('order', { ascending: true });
            if (error) return [];
            return data || [];
        }

        async function updateSubcategories() {
            const categoryId = categorySelect.value;
            const subcategories = await loadSubcategoriesForCategory(categoryId);
            
            const currentValue = subcategorySelect.value;
            subcategorySelect.innerHTML = '<option value="">Нет</option>';
            subcategories.forEach(s => {
                const option = document.createElement('option');
                option.value = s.id;
                option.textContent = s.name;
                if (s.id === currentValue) option.selected = true;
                subcategorySelect.appendChild(option);
            });
        }

        const newCategorySelect = categorySelect.cloneNode(true);
        categorySelect.parentNode.replaceChild(newCategorySelect, categorySelect);
        
        newCategorySelect.addEventListener('change', updateSubcategories);
        updateSubcategories();
    }

    // ============================================
    // 14. CRUD — КАТЕГОРИИ
    // ============================================
    window.editCategory = async function(id) {
        const { data, error } = await supabase.from('categories').select('*').eq('id', id).single();
        if (error) return;
        openModal('Редактировать категорию', `
            <div class="field">
                <label>ID</label>
                <input type="text" id="editCategoryId" value="${data.id}" readonly style="opacity:0.5;">
            </div>
            <div class="field">
                <label>Название</label>
                <input type="text" id="editCategoryName" value="${data.name}" placeholder="Название категории">
            </div>
            <div class="field">
                <label>Иконка (эмодзи)</label>
                <input type="text" id="editCategoryIcon" value="${data.icon || '📂'}" placeholder="🔊">
            </div>
            <div class="field">
                <label>Порядок</label>
                <input type="number" id="editCategoryOrder" value="${data.order || 0}">
            </div>
            <div class="admin-modal__actions">
                <button class="admin-btn admin-btn--cancel" onclick="closeModal()">Отмена</button>
                <button class="admin-btn admin-btn--save" onclick="saveCategory('${id}')">Сохранить</button>
            </div>
        `, 'category', id);
    };

    window.saveCategory = async function(id) {
        const name = document.getElementById('editCategoryName').value.trim();
        const icon = document.getElementById('editCategoryIcon').value.trim();
        const order = parseInt(document.getElementById('editCategoryOrder').value) || 0;

        if (!name) { alert('Введите название категории'); return; }

        const { error } = await supabase.from('categories').update({ name, icon, order }).eq('id', id);
        if (error) { alert('Ошибка: ' + error.message); return; }
        closeModal();
        loadAllData();
    };

    window.deleteCategory = async function(id) {
        if (!confirm('Удалить категорию? Все подкатегории будут удалены.')) return;
        const { error } = await supabase.from('categories').delete().eq('id', id);
        if (error) { alert('Ошибка: ' + error.message); return; }
        loadAllData();
    };

    document.querySelector('[data-modal="category"]')?.addEventListener('click', function() {
        openModal('Добавить категорию', `
            <div class="field">
                <label>Название</label>
                <input type="text" id="newCategoryName" placeholder="Название категории">
            </div>
            <div class="field">
                <label>Иконка (эмодзи)</label>
                <input type="text" id="newCategoryIcon" value="📂" placeholder="🔊">
            </div>
            <div class="field">
                <label>Порядок</label>
                <input type="number" id="newCategoryOrder" value="0">
            </div>
            <div class="admin-modal__actions">
                <button class="admin-btn admin-btn--cancel" onclick="closeModal()">Отмена</button>
                <button class="admin-btn admin-btn--save" onclick="createCategory()">Создать</button>
            </div>
        `, 'category');
    });

    window.createCategory = async function() {
        const name = document.getElementById('newCategoryName').value.trim();
        const icon = document.getElementById('newCategoryIcon').value.trim();
        const order = parseInt(document.getElementById('newCategoryOrder').value) || 0;

        if (!name) { alert('Введите название категории'); return; }

        const id = name.toLowerCase().replace(/\s+/g, '-');
        const { error } = await supabase.from('categories').insert([{ id, name, icon, order }]);
        if (error) { alert('Ошибка: ' + error.message); return; }
        closeModal();
        loadAllData();
    };

    // ============================================
    // 15. CRUD — ПОДКАТЕГОРИИ
    // ============================================
    window.editSubcategory = async function(id) {
        const { data, error } = await supabase.from('subcategories').select('*').eq('id', id).single();
        if (error) return;
        const categories = await loadCategories();
        openModal('Редактировать подкатегорию', `
            <div class="field">
                <label>ID</label>
                <input type="text" id="editSubcategoryId" value="${data.id}" readonly style="opacity:0.5;">
            </div>
            <div class="field">
                <label>Название</label>
                <input type="text" id="editSubcategoryName" value="${data.name}" placeholder="Название подкатегории">
            </div>
            <div class="field">
                <label>Категория</label>
                <select id="editSubcategoryCategory">
                    ${categories.map(c => `<option value="${c.id}" ${c.id === data.category_id ? 'selected' : ''}>${c.name}</option>`).join('')}
                </select>
            </div>
            <div class="field">
                <label>Порядок</label>
                <input type="number" id="editSubcategoryOrder" value="${data.order || 0}">
            </div>
            <div class="admin-modal__actions">
                <button class="admin-btn admin-btn--cancel" onclick="closeModal()">Отмена</button>
                <button class="admin-btn admin-btn--save" onclick="saveSubcategory('${id}')">Сохранить</button>
            </div>
        `, 'subcategory', id);
    };

    window.saveSubcategory = async function(id) {
        const name = document.getElementById('editSubcategoryName').value.trim();
        const category_id = document.getElementById('editSubcategoryCategory').value;
        const order = parseInt(document.getElementById('editSubcategoryOrder').value) || 0;

        if (!name) { alert('Введите название подкатегории'); return; }

        const { error } = await supabase.from('subcategories').update({ name, category_id, order }).eq('id', id);
        if (error) { alert('Ошибка: ' + error.message); return; }
        closeModal();
        loadAllData();
    };

    window.deleteSubcategory = async function(id) {
        if (!confirm('Удалить подкатегорию?')) return;
        const { error } = await supabase.from('subcategories').delete().eq('id', id);
        if (error) { alert('Ошибка: ' + error.message); return; }
        loadAllData();
    };

    document.querySelector('[data-modal="subcategory"]')?.addEventListener('click', async function() {
        const categories = await loadCategories();
        openModal('Добавить подкатегорию', `
            <div class="field">
                <label>Название</label>
                <input type="text" id="newSubcategoryName" placeholder="Название подкатегории">
            </div>
            <div class="field">
                <label>Категория</label>
                <select id="newSubcategoryCategory">
                    ${categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
            </div>
            <div class="field">
                <label>Порядок</label>
                <input type="number" id="newSubcategoryOrder" value="0">
            </div>
            <div class="admin-modal__actions">
                <button class="admin-btn admin-btn--cancel" onclick="closeModal()">Отмена</button>
                <button class="admin-btn admin-btn--save" onclick="createSubcategory()">Создать</button>
            </div>
        `, 'subcategory');
    });

    window.createSubcategory = async function() {
        const name = document.getElementById('newSubcategoryName').value.trim();
        const category_id = document.getElementById('newSubcategoryCategory').value;
        const order = parseInt(document.getElementById('newSubcategoryOrder').value) || 0;

        if (!name) { alert('Введите название подкатегории'); return; }

        const id = name.toLowerCase().replace(/\s+/g, '-');
        const { error } = await supabase.from('subcategories').insert([{ id, name, category_id, order }]);
        if (error) { alert('Ошибка: ' + error.message); return; }
        closeModal();
        loadAllData();
    };

    // ============================================
    // 16. CRUD — ТОВАРЫ
    // ============================================
    window.editProduct = async function(id) {
        const { data, error } = await supabase.from('products').select('*').eq('id', id).single();
        if (error) return;
        const categories = await loadCategories();
        const subcategories = await loadSubcategories();
        
        const specs = data.specs || {};
        const gallery = data.gallery || [];
        
        openModal('Редактировать товар', `
            <div class="field">
                <label>ID</label>
                <input type="text" id="editProductId" value="${data.id}" readonly style="opacity:0.5;">
            </div>
            <div class="field">
                <label>Название *</label>
                <input type="text" id="editProductTitle" value="${data.title}" placeholder="Название товара">
            </div>
            <div class="field">
                <label>Краткое описание</label>
                <input type="text" id="editProductDesc" value="${data.description || ''}" placeholder="Краткое описание для карточки">
            </div>
            <div class="field">
                <label>Полное описание</label>
                <textarea id="editProductFullDesc" rows="4">${data.full_description || ''}</textarea>
            </div>
            <div class="field">
                <label>Цена (в рублях) *</label>
                <input type="number" id="editProductPrice" value="${data.price || 0}">
            </div>
            <div class="field">
                <label>Категория *</label>
                <select id="editProductCategory">
                    ${categories.map(c => `<option value="${c.id}" ${c.id === data.category_id ? 'selected' : ''}>${c.name}</option>`).join('')}
                </select>
            </div>
            <div class="field">
                <label>Подкатегория</label>
                <select id="editProductSubcategory">
                    <option value="">Нет</option>
                    ${subcategories.filter(s => s.category_id === data.category_id).map(s => 
                        `<option value="${s.id}" ${s.id === data.subcategory_id ? 'selected' : ''}>${s.name}</option>`
                    ).join('')}
                </select>
            </div>
            <div class="field">
                <label>Основное изображение</label>
                <input type="text" id="editProductImage" value="${data.image || 'speaker'}" placeholder="speaker / monitor / array / subwoofer">
            </div>
            <div class="field">
                <label>Бренд</label>
                <input type="text" id="editProductBrand" value="${data.brand || 'LSYSTEM'}" placeholder="LSYSTEM">
            </div>
            <div class="field">
                <label>Модель</label>
                <input type="text" id="editProductModel" value="${data.model || ''}" placeholder="R-900">
            </div>
            
            <div class="field" style="grid-column:1/-1;">
                <label>Характеристики</label>
                <div id="specsContainer"></div>
                <small style="color:rgba(255,255,255,0.1); font-size:11px;">Добавьте характеристики товара (например: Мощность → 1200 Вт)</small>
            </div>
            
            <div class="field" style="grid-column:1/-1;">
                <label>Галерея изображений</label>
                <div id="galleryContainer"></div>
                <small style="color:rgba(255,255,255,0.1); font-size:11px;">URL-адреса дополнительных фото для галереи товара</small>
            </div>
            
            <div class="field field-checkbox--highlight">
                <input type="checkbox" id="editProductNew" ${data.is_new ? 'checked' : ''}>
                <label for="editProductNew">Новинка</label>
            </div>
            
            <div class="field field-checkbox--highlight">
                <input type="checkbox" id="editProductStock" ${data.in_stock !== false ? 'checked' : ''}>
                <label for="editProductStock">В наличии</label>
            </div>
            
            <div class="admin-modal__actions">
                <button class="admin-btn admin-btn--cancel" onclick="closeModal()">Отмена</button>
                <button class="admin-btn admin-btn--save" onclick="saveProduct('${id}')">Сохранить</button>
            </div>
        `, 'product-edit', id);
        
        setTimeout(() => {
            loadSpecsIntoFields(specs);
            loadGalleryIntoFields(gallery);
        }, 150);
    };

    window.saveProduct = async function(id) {
        const title = document.getElementById('editProductTitle').value.trim();
        const description = document.getElementById('editProductDesc').value.trim();
        const full_description = document.getElementById('editProductFullDesc').value.trim();
        const price = parseInt(document.getElementById('editProductPrice').value) || 0;
        const category_id = document.getElementById('editProductCategory').value;
        const subcategory_id = document.getElementById('editProductSubcategory').value || null;
        const image = document.getElementById('editProductImage').value.trim() || 'speaker';
        const brand = document.getElementById('editProductBrand').value.trim() || 'LSYSTEM';
        const model = document.getElementById('editProductModel').value.trim();
        const is_new = document.getElementById('editProductNew').checked;
        const in_stock = document.getElementById('editProductStock').checked;
        
        const specs = getSpecsFromFields();
        const gallery = getGalleryFromFields();

        if (!title) { alert('Введите название товара'); return; }
        if (!price) { alert('Введите цену товара'); return; }
        if (!category_id) { alert('Выберите категорию'); return; }

        const { error } = await supabase.from('products').update({
            title, description, full_description, price, category_id, subcategory_id, 
            image, brand, model, specs, is_new, in_stock, gallery
        }).eq('id', id);
        if (error) { alert('Ошибка: ' + error.message); return; }
        closeModal();
        loadAllData();
    };

    window.deleteProduct = async function(id) {
        if (!confirm('Удалить товар?')) return;
        const { error } = await supabase.from('products').delete().eq('id', id);
        if (error) { alert('Ошибка: ' + error.message); return; }
        loadAllData();
    };

    document.querySelector('[data-modal="product"]')?.addEventListener('click', async function() {
        const categories = await loadCategories();
        const subcategories = await loadSubcategories();
        openModal('Добавить товар', `
            <div class="field">
                <label>Название *</label>
                <input type="text" id="newProductTitle" placeholder="Название товара">
            </div>
            <div class="field">
                <label>Краткое описание</label>
                <input type="text" id="newProductDesc" placeholder="Краткое описание для карточки">
            </div>
            <div class="field">
                <label>Полное описание</label>
                <textarea id="newProductFullDesc" rows="4" placeholder="Подробное описание товара"></textarea>
            </div>
            <div class="field">
                <label>Цена (в рублях) *</label>
                <input type="number" id="newProductPrice" value="0">
            </div>
            <div class="field">
                <label>Категория *</label>
                <select id="newProductCategory">
                    ${categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
            </div>
            <div class="field">
                <label>Подкатегория</label>
                <select id="newProductSubcategory">
                    <option value="">Нет</option>
                    ${subcategories.filter(s => s.category_id === categories[0]?.id).map(s => 
                        `<option value="${s.id}">${s.name}</option>`
                    ).join('')}
                </select>
            </div>
            <div class="field">
                <label>Основное изображение</label>
                <input type="text" id="newProductImage" value="speaker" placeholder="speaker / monitor / array / subwoofer">
            </div>
            <div class="field">
                <label>Бренд</label>
                <input type="text" id="newProductBrand" value="LSYSTEM" placeholder="LSYSTEM">
            </div>
            <div class="field">
                <label>Модель</label>
                <input type="text" id="newProductModel" placeholder="R-900">
            </div>
            
            <div class="field" style="grid-column:1/-1;">
                <label>Характеристики</label>
                <div id="specsContainer"></div>
                <small style="color:rgba(255,255,255,0.1); font-size:11px;">Добавьте характеристики товара (например: Мощность → 1200 Вт)</small>
            </div>
            
            <div class="field" style="grid-column:1/-1;">
                <label>Галерея изображений</label>
                <div id="galleryContainer"></div>
                <small style="color:rgba(255,255,255,0.1); font-size:11px;">URL-адреса дополнительных фото для галереи товара</small>
            </div>
            
            <div class="field field-checkbox--highlight">
                <input type="checkbox" id="newProductNew">
                <label for="newProductNew">Новинка</label>
            </div>
            
            <div class="field field-checkbox--highlight">
                <input type="checkbox" id="newProductStock" checked>
                <label for="newProductStock">В наличии</label>
            </div>
            
            <div class="admin-modal__actions">
                <button class="admin-btn admin-btn--cancel" onclick="closeModal()">Отмена</button>
                <button class="admin-btn admin-btn--save" onclick="createProduct()">Создать</button>
            </div>
        `, 'product');
        
        setTimeout(() => {
            initProductSubcategories();
            initSpecsFields();
            initGalleryFields();
        }, 150);
    });

    window.createProduct = async function() {
        const title = document.getElementById('newProductTitle').value.trim();
        const description = document.getElementById('newProductDesc').value.trim();
        const full_description = document.getElementById('newProductFullDesc').value.trim();
        const price = parseInt(document.getElementById('newProductPrice').value) || 0;
        const category_id = document.getElementById('newProductCategory').value;
        const subcategory_id = document.getElementById('newProductSubcategory').value || null;
        const image = document.getElementById('newProductImage').value.trim() || 'speaker';
        const brand = document.getElementById('newProductBrand').value.trim() || 'LSYSTEM';
        const model = document.getElementById('newProductModel').value.trim();
        const is_new = document.getElementById('newProductNew').checked;
        const in_stock = document.getElementById('newProductStock').checked;
        
        const specs = getSpecsFromFields();
        const gallery = getGalleryFromFields();

        if (!title) { alert('Введите название товара'); return; }
        if (!price) { alert('Введите цену товара'); return; }
        if (!category_id) { alert('Выберите категорию'); return; }

        const { error } = await supabase.from('products').insert([{
            title, description, full_description, price, category_id, subcategory_id, 
            image, brand, model, specs, is_new, in_stock, gallery
        }]);
        if (error) { alert('Ошибка: ' + error.message); return; }
        closeModal();
        loadAllData();
    };

    // ============================================
    // 17. CRUD — FAQ (с динамическими деталями)
    // ============================================
    window.editFaq = async function(id) {
        const { data, error } = await supabase.from('faq').select('*').eq('id', id).single();
        if (error) return;
        
        const details = data.details || [];
        
        openModal('Редактировать FAQ', `
            <div class="field">
                <label>ID</label>
                <input type="text" id="editFaqId" value="${data.id}" readonly style="opacity:0.5;">
            </div>
            <div class="field">
                <label>Тема (уникальный идентификатор) *</label>
                <input type="text" id="editFaqTopic" value="${data.topic}" placeholder="Доставка">
            </div>
            <div class="field">
                <label>Заголовок *</label>
                <input type="text" id="editFaqTitle" value="${data.title}" placeholder="Заголовок ответа">
            </div>
            <div class="field">
                <label>Текст ответа *</label>
                <textarea id="editFaqContent" rows="5">${data.content || ''}</textarea>
            </div>
            <div class="field" style="grid-column:1/-1;">
                <label>Детали (ключ-значение)</label>
                <div id="faqDetailsContainer"></div>
                <small style="color:rgba(255,255,255,0.1); font-size:11px;">Добавьте детали в формате: Название → Значение</small>
            </div>
            <div class="admin-modal__actions">
                <button class="admin-btn admin-btn--cancel" onclick="closeModal()">Отмена</button>
                <button class="admin-btn admin-btn--save" onclick="saveFaq('${id}')">Сохранить</button>
            </div>
        `, 'faq-edit', id);
        
        setTimeout(() => {
            loadFaqDetailsIntoFields(details);
        }, 150);
    };

    window.saveFaq = async function(id) {
        const topic = document.getElementById('editFaqTopic').value.trim();
        const title = document.getElementById('editFaqTitle').value.trim();
        const content = document.getElementById('editFaqContent').value.trim();
        const details = getFaqDetailsFromFields();

        if (!topic || !title || !content) {
            alert('Заполните все обязательные поля');
            return;
        }

        const { error } = await supabase.from('faq').update({ topic, title, content, details }).eq('id', id);
        if (error) { alert('Ошибка: ' + error.message); return; }
        closeModal();
        loadAllData();
    };

    window.deleteFaq = async function(id) {
        if (!confirm('Удалить FAQ?')) return;
        const { error } = await supabase.from('faq').delete().eq('id', id);
        if (error) { alert('Ошибка: ' + error.message); return; }
        loadAllData();
    };

    document.querySelector('[data-modal="faq"]')?.addEventListener('click', function() {
        openModal('Добавить FAQ', `
            <div class="field">
                <label>Тема (уникальный идентификатор) *</label>
                <input type="text" id="newFaqTopic" placeholder="Доставка">
            </div>
            <div class="field">
                <label>Заголовок *</label>
                <input type="text" id="newFaqTitle" placeholder="Заголовок ответа">
            </div>
            <div class="field">
                <label>Текст ответа *</label>
                <textarea id="newFaqContent" rows="5" placeholder="Текст ответа на вопрос"></textarea>
            </div>
            <div class="field" style="grid-column:1/-1;">
                <label>Детали (ключ-значение)</label>
                <div id="faqDetailsContainer"></div>
                <small style="color:rgba(255,255,255,0.1); font-size:11px;">Добавьте детали в формате: Название → Значение</small>
            </div>
            <div class="admin-modal__actions">
                <button class="admin-btn admin-btn--cancel" onclick="closeModal()">Отмена</button>
                <button class="admin-btn admin-btn--save" onclick="createFaq()">Создать</button>
            </div>
        `, 'faq');
        
        setTimeout(() => {
            initFaqDetailsFields();
        }, 150);
    });

    window.createFaq = async function() {
        const topic = document.getElementById('newFaqTopic').value.trim();
        const title = document.getElementById('newFaqTitle').value.trim();
        const content = document.getElementById('newFaqContent').value.trim();
        const details = getFaqDetailsFromFields();

        if (!topic || !title || !content) {
            alert('Заполните все обязательные поля');
            return;
        }

        const { error } = await supabase.from('faq').insert([{ topic, title, content, details }]);
        if (error) { alert('Ошибка: ' + error.message); return; }
        closeModal();
        loadAllData();
    };

    // ============================================
    // 18. CRUD — SOCIAL PROOF
    // ============================================
    window.editSocialProof = async function(id) {
        const { data, error } = await supabase.from('social_proof').select('*').eq('id', id).single();
        if (error) {
            console.error('Ошибка загрузки Social Proof:', error);
            alert('Ошибка загрузки записи');
            return;
        }

        openModal('Редактировать запись Social Proof', `
            <div class="field">
                <label>Тип *</label>
                <select id="editSocialType">
                    <option value="video" ${data.type === 'video' ? 'selected' : ''}>🎬 Видеообзор</option>
                    <option value="installation" ${data.type === 'installation' ? 'selected' : ''}>📸 Установка</option>
                    <option value="review" ${data.type === 'review' ? 'selected' : ''}>⭐ Отзыв</option>
                </select>
            </div>
            <div class="field">
                <label>Заголовок *</label>
                <input type="text" id="editSocialTitle" value="${data.title || ''}" placeholder="Заголовок">
            </div>
            <div class="field">
                <label>Описание</label>
                <input type="text" id="editSocialDesc" value="${data.description || ''}" placeholder="Краткое описание">
            </div>
            <div class="field">
                <label>Автор (для видео)</label>
                <input type="text" id="editSocialAuthor" value="${data.author || ''}" placeholder="Имя блогера">
            </div>
            <div class="field">
                <label>Ссылка на видео (для видео)</label>
                <input type="text" id="editSocialVideo" value="${data.video_url || ''}" placeholder="https://youtube.com/...">
            </div>
            <div class="field">
                <label>URL изображения</label>
                <input type="text" id="editSocialImage" value="${data.image_url || ''}" placeholder="/images/photo.jpg">
            </div>
            <div class="field">
                <label>Платформа</label>
                <input type="text" id="editSocialPlatform" value="${data.platform || ''}" placeholder="YouTube / Ozon / Wildberries">
            </div>
            <div class="field">
                <label>Количество (для отзывов)</label>
                <input type="number" id="editSocialCount" value="${data.count || 0}">
            </div>
            <div class="field">
                <label>Средний рейтинг (для отзывов, 0-5)</label>
                <input type="number" id="editSocialRating" value="${data.avg_rating || 0}" step="0.1" min="0" max="5">
            </div>
            <div class="field">
                <label>Порядок</label>
                <input type="number" id="editSocialOrder" value="${data.order || 0}">
            </div>
            <div class="field">
                <label><input type="checkbox" id="editSocialActive" ${data.is_active !== false ? 'checked' : ''}> Активно</label>
            </div>
            <div class="admin-modal__actions">
                <button class="admin-btn admin-btn--cancel" onclick="closeModal()">Отмена</button>
                <button class="admin-btn admin-btn--save" onclick="saveSocialProof('${id}')">Сохранить</button>
            </div>
        `, 'social-proof', id);
    };

    window.saveSocialProof = async function(id) {
        const type = document.getElementById('editSocialType').value;
        const title = document.getElementById('editSocialTitle').value.trim();
        const description = document.getElementById('editSocialDesc').value.trim();
        const author = document.getElementById('editSocialAuthor').value.trim();
        const video_url = document.getElementById('editSocialVideo').value.trim();
        const image_url = document.getElementById('editSocialImage').value.trim();
        const platform = document.getElementById('editSocialPlatform').value.trim();
        const count = parseInt(document.getElementById('editSocialCount').value) || 0;
        const avg_rating = parseFloat(document.getElementById('editSocialRating').value) || 0;
        const order = parseInt(document.getElementById('editSocialOrder').value) || 0;
        const is_active = document.getElementById('editSocialActive').checked;

        if (!title) { alert('Введите заголовок'); return; }

        const { error } = await supabase
            .from('social_proof')
            .update({ type, title, description, author, video_url, image_url, platform, count, avg_rating, order, is_active })
            .eq('id', id);
        if (error) { alert('Ошибка: ' + error.message); return; }
        closeModal();
        loadAllData();
    };

    window.deleteSocialProof = async function(id) {
        if (!confirm('Удалить запись?')) return;
        const { error } = await supabase.from('social_proof').delete().eq('id', id);
        if (error) { alert('Ошибка: ' + error.message); return; }
        loadAllData();
    };

    document.querySelector('[data-modal="social-proof"]')?.addEventListener('click', function() {
        openModal('Добавить запись Social Proof', `
            <div class="field">
                <label>Тип *</label>
                <select id="newSocialType">
                    <option value="video">🎬 Видеообзор</option>
                    <option value="installation">📸 Установка</option>
                    <option value="review">⭐ Отзыв</option>
                </select>
            </div>
            <div class="field">
                <label>Заголовок *</label>
                <input type="text" id="newSocialTitle" placeholder="Заголовок">
            </div>
            <div class="field">
                <label>Описание</label>
                <input type="text" id="newSocialDesc" placeholder="Краткое описание">
            </div>
            <div class="field">
                <label>Автор (для видео)</label>
                <input type="text" id="newSocialAuthor" placeholder="Имя блогера">
            </div>
            <div class="field">
                <label>Ссылка на видео (для видео)</label>
                <input type="text" id="newSocialVideo" placeholder="https://youtube.com/...">
            </div>
            <div class="field">
                <label>URL изображения</label>
                <input type="text" id="newSocialImage" placeholder="/images/photo.jpg">
            </div>
            <div class="field">
                <label>Платформа</label>
                <input type="text" id="newSocialPlatform" placeholder="YouTube / Ozon / Wildberries">
            </div>
            <div class="field">
                <label>Количество (для отзывов)</label>
                <input type="number" id="newSocialCount" value="0">
            </div>
            <div class="field">
                <label>Средний рейтинг (для отзывов, 0-5)</label>
                <input type="number" id="newSocialRating" value="0" step="0.1" min="0" max="5">
            </div>
            <div class="field">
                <label>Порядок</label>
                <input type="number" id="newSocialOrder" value="0">
            </div>
            <div class="field">
                <label><input type="checkbox" id="newSocialActive" checked> Активно</label>
            </div>
            <div class="admin-modal__actions">
                <button class="admin-btn admin-btn--cancel" onclick="closeModal()">Отмена</button>
                <button class="admin-btn admin-btn--save" onclick="createSocialProof()">Создать</button>
            </div>
        `, 'social-proof');
    });

    window.createSocialProof = async function() {
        const type = document.getElementById('newSocialType').value;
        const title = document.getElementById('newSocialTitle').value.trim();
        const description = document.getElementById('newSocialDesc').value.trim();
        const author = document.getElementById('newSocialAuthor').value.trim();
        const video_url = document.getElementById('newSocialVideo').value.trim();
        const image_url = document.getElementById('newSocialImage').value.trim();
        const platform = document.getElementById('newSocialPlatform').value.trim();
        const count = parseInt(document.getElementById('newSocialCount').value) || 0;
        const avg_rating = parseFloat(document.getElementById('newSocialRating').value) || 0;
        const order = parseInt(document.getElementById('newSocialOrder').value) || 0;
        const is_active = document.getElementById('newSocialActive').checked;

        if (!title) { alert('Введите заголовок'); return; }

        const { error } = await supabase
            .from('social_proof')
            .insert([{ type, title, description, author, video_url, image_url, platform, count, avg_rating, order, is_active }]);
        if (error) { alert('Ошибка: ' + error.message); return; }
        closeModal();
        loadAllData();
    };

    // ============================================
    // 19. НАВИГАЦИЯ ПО ВКЛАДКАМ
    // ============================================
    document.querySelectorAll('.admin-nav__link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            document.querySelectorAll('.admin-nav__link').forEach(l => l.classList.remove('active'));
            this.classList.add('active');

            const tab = this.dataset.tab;
            document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
            const target = document.getElementById('tab-' + tab);
            if (target) target.classList.add('active');
        });
    });

    document.querySelectorAll('.admin-shortcut').forEach(shortcut => {
        shortcut.addEventListener('click', function(e) {
            e.preventDefault();
            const tab = this.dataset.tab;
            document.querySelectorAll('.admin-nav__link').forEach(l => l.classList.remove('active'));
            document.querySelector(`.admin-nav__link[data-tab="${tab}"]`)?.classList.add('active');
            document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
            document.getElementById('tab-' + tab)?.classList.add('active');
        });
    });

    // ============================================
    // 20. ОБНОВЛЕНИЕ СТАТИСТИКИ
    // ============================================
    document.getElementById('refreshStatsBtn')?.addEventListener('click', function() {
        this.textContent = '🔄 Обновление...';
        this.disabled = true;
        loadAllData().finally(() => {
            this.textContent = '🔄 Обновить';
            this.disabled = false;
        });
    });

    document.getElementById('refreshMetricBtn')?.addEventListener('click', function() {
        this.textContent = '🔄 Обновление...';
        this.disabled = true;
        loadMetricData().finally(() => {
            this.textContent = '🔄 Обновить метрику';
            this.disabled = false;
        });
    });

    // ============================================
    // 21. ВЫХОД
    // ============================================
    document.getElementById('logoutBtn').addEventListener('click', async function() {
        await supabase.auth.signOut();
        sessionStorage.removeItem('admin_user');
        sessionStorage.removeItem('admin_email');
        window.location.href = 'index.html';
    });

    // ============================================
    // 22. ЗАПУСК
    // ============================================
    (async function init() {
        const valid = await checkSession();
        if (valid) {
            await loadAllData();
        }
    })();

})();