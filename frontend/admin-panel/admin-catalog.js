// ============================================
// admin-catalog.js — CRUD каталога
// ============================================

import { adminState } from './admin-state.js';
import {
    apiFetch,
    escapeHtml,
    formatMoney,
    formatWeight,
    debounce,
    toast,
    openModal,
    closeModal,
    loadStatsAndRender,
} from './admin-core.js';

// ============================================
// ЗАГРУЗКА
// ============================================

export async function loadCatalog() {
    try {
        const data = await apiFetch('/api/catalog-admin.php?action=all');
        const c = data.catalog || {};
        adminState.catalog = {
            categories:    c.categories    || [],
            subcategories: c.subcategories || [],
            products:      c.products      || [],
            partners:      c.partners      || [],
            faq:           c.faq           || [],
            social:        c.social        || [],
        };
    } catch (e) {
        console.error('loadCatalog:', e);
        toast('Не удалось загрузить каталог', 'error');
    }
}

// ============================================
// ХЕЛПЕРЫ
// ============================================

function catName(id) {
    const c = adminState.catalog.categories.find(x => x.id === id);
    return c ? c.name : '—';
}

function subName(id) {
    if (!id) return '—';
    const s = adminState.catalog.subcategories.find(x => x.id === id);
    return s ? s.name : '—';
}

function statusBadge(ok, yesText, noText) {
    return ok
        ? `<span class="badge badge--in-stock">${yesText}</span>`
        : `<span class="badge badge--out-stock">${noText}</span>`;
}

// ============================================
// КАТЕГОРИИ
// ============================================

export function renderCategories() {
    const tbody = document.getElementById('categoriesBody');
    if (!tbody) return;

    const list = [...adminState.catalog.categories].sort((a, b) => (a.order || 0) - (b.order || 0));
    const subs = adminState.catalog.subcategories;

    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="cell-empty">Категорий нет</td></tr>';
        return;
    }

    tbody.innerHTML = list.map(c => {
        const subCount = subs.filter(s => s.categoryId === c.id).length;
        return `
            <tr>
                <td><code>${escapeHtml(c.id)}</code></td>
                <td>${escapeHtml(c.iconKey || '—')}</td>
                <td>${escapeHtml(c.name)}</td>
                <td>${c.order || 0}</td>
                <td>${subCount}</td>
                <td>
                    <div class="actions">
                        <button class="admin-btn admin-btn--edit" data-cat-edit="${escapeHtml(c.id)}">Изменить</button>
                        <button class="admin-btn admin-btn--delete" data-cat-del="${escapeHtml(c.id)}">Удалить</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    tbody.querySelectorAll('[data-cat-edit]').forEach(b => b.addEventListener('click', () => editCategory(b.dataset.catEdit)));
    tbody.querySelectorAll('[data-cat-del]').forEach(b => b.addEventListener('click', () => deleteCategory(b.dataset.catDel)));

    bindDragDrop('categoriesBody', 'categories', 'category-update');
}

function editCategory(id) {
    const c = adminState.catalog.categories.find(x => x.id === id);
    if (!c) return;

    openModal('Редактировать категорию', `
        <div class="field">
            <label>ID</label>
            <input type="text" value="${escapeHtml(c.id)}" readonly>
        </div>
        <div class="field">
            <label>Название</label>
            <input type="text" id="catName" value="${escapeHtml(c.name)}">
        </div>
        <div class="field">
            <label>Иконка (iconKey)</label>
            <input type="text" id="catIcon" value="${escapeHtml(c.iconKey || 'speaker')}">
        </div>
        <div class="field">
            <label>Порядок</label>
            <input type="number" id="catOrder" value="${c.order || 0}">
        </div>
        <div class="admin-modal__actions">
            <button class="admin-btn admin-btn--cancel" id="catCancel">Отмена</button>
            <button class="admin-btn admin-btn--save" id="catSave">Сохранить</button>
        </div>
    `);

    document.getElementById('catCancel').addEventListener('click', closeModal);
    document.getElementById('catSave').addEventListener('click', async () => {
        const name    = document.getElementById('catName').value.trim();
        const iconKey = document.getElementById('catIcon').value.trim();
        const order   = parseInt(document.getElementById('catOrder').value, 10) || 0;
        if (!name) { toast('Введите название', 'error'); return; }

        try {
            await apiFetch('/api/catalog-admin.php?action=category-update', {
                method: 'POST',
                body: { id, name, iconKey, order },
            });
            toast('Категория обновлена', 'success');
            closeModal();
            await refreshAll();
        } catch (e) {
            console.error('category-update:', e);
            toast('Ошибка сохранения', 'error');
        }
    });
}

async function deleteCategory(id) {
    const subs = adminState.catalog.subcategories.filter(s => s.categoryId === id);
    const prods = adminState.catalog.products.filter(p => p.categoryId === id);
    const msg = `Удалить категорию "${id}"?\n\nБудет удалено: подкатегорий — ${subs.length}, товаров — ${prods.length}.`;

    if (!confirm(msg)) return;

    try {
        await apiFetch('/api/catalog-admin.php?action=category-delete', {
            method: 'POST',
            body: { id },
        });
        toast('Категория удалена', 'success');
        await refreshAll();
    } catch (e) {
        console.error('category-delete:', e);
        toast('Ошибка удаления', 'error');
    }
}

function createCategoryModal() {
    openModal('Добавить категорию', `
        <div class="field">
            <label>Название</label>
            <input type="text" id="catName" placeholder="Акустика">
        </div>
        <div class="field">
            <label>Иконка (iconKey)</label>
            <input type="text" id="catIcon" value="speaker">
        </div>
        <div class="field">
            <label>Порядок</label>
            <input type="number" id="catOrder" value="0">
        </div>
        <div class="admin-modal__actions">
            <button class="admin-btn admin-btn--cancel" id="catCancel">Отмена</button>
            <button class="admin-btn admin-btn--save" id="catSave">Создать</button>
        </div>
    `);

    document.getElementById('catCancel').addEventListener('click', closeModal);
    document.getElementById('catSave').addEventListener('click', async () => {
        const name    = document.getElementById('catName').value.trim();
        const iconKey = document.getElementById('catIcon').value.trim();
        const order   = parseInt(document.getElementById('catOrder').value, 10) || 0;
        if (!name) { toast('Введите название', 'error'); return; }

        try {
            await apiFetch('/api/catalog-admin.php?action=category-create', {
                method: 'POST',
                body: { name, iconKey, order },
            });
            toast('Категория создана', 'success');
            closeModal();
            await refreshAll();
        } catch (e) {
            console.error('category-create:', e);
            toast(e.message === 'id_exists' ? 'Категория с таким ID уже есть' : 'Ошибка', 'error');
        }
    });
}

// ============================================
// ПОДКАТЕГОРИИ
// ============================================

export function renderSubcategories() {
    const tbody = document.getElementById('subcategoriesBody');
    if (!tbody) return;

    const list = [...adminState.catalog.subcategories].sort((a, b) => (a.order || 0) - (b.order || 0));
    const prods = adminState.catalog.products;

    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="cell-empty">Подкатегорий нет</td></tr>';
        return;
    }

    tbody.innerHTML = list.map(s => {
        const count = prods.filter(p => p.subcategoryId === s.id).length;
        return `
            <tr>
                <td><code>${escapeHtml(s.id)}</code></td>
                <td>${escapeHtml(s.name)}</td>
                <td>${escapeHtml(catName(s.categoryId))}</td>
                <td>${s.order || 0}</td>
                <td>${count}</td>
                <td>
                    <div class="actions">
                        <button class="admin-btn admin-btn--edit" data-sub-edit="${escapeHtml(s.id)}">Изменить</button>
                        <button class="admin-btn admin-btn--delete" data-sub-del="${escapeHtml(s.id)}">Удалить</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    tbody.querySelectorAll('[data-sub-edit]').forEach(b => b.addEventListener('click', () => editSubcategory(b.dataset.subEdit)));
    tbody.querySelectorAll('[data-sub-del]').forEach(b => b.addEventListener('click', () => deleteSubcategory(b.dataset.subDel)));
}

function categoriesOptions(selectedId) {
    return adminState.catalog.categories
        .map(c => `<option value="${escapeHtml(c.id)}" ${c.id === selectedId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)
        .join('');
}

function editSubcategory(id) {
    const s = adminState.catalog.subcategories.find(x => x.id === id);
    if (!s) return;

    openModal('Редактировать подкатегорию', `
        <div class="field">
            <label>ID</label>
            <input type="text" value="${escapeHtml(s.id)}" readonly>
        </div>
        <div class="field">
            <label>Название</label>
            <input type="text" id="subName" value="${escapeHtml(s.name)}">
        </div>
        <div class="field">
            <label>Категория</label>
            <select id="subCat">${categoriesOptions(s.categoryId)}</select>
        </div>
        <div class="field">
            <label>Порядок</label>
            <input type="number" id="subOrder" value="${s.order || 0}">
        </div>
        <div class="admin-modal__actions">
            <button class="admin-btn admin-btn--cancel" id="subCancel">Отмена</button>
            <button class="admin-btn admin-btn--save" id="subSave">Сохранить</button>
        </div>
    `);

    document.getElementById('subCancel').addEventListener('click', closeModal);
    document.getElementById('subSave').addEventListener('click', async () => {
        const name       = document.getElementById('subName').value.trim();
        const categoryId = document.getElementById('subCat').value;
        const order      = parseInt(document.getElementById('subOrder').value, 10) || 0;
        if (!name || !categoryId) { toast('Заполните поля', 'error'); return; }

        try {
            await apiFetch('/api/catalog-admin.php?action=subcategory-update', {
                method: 'POST',
                body: { id, name, categoryId, order },
            });
            toast('Подкатегория обновлена', 'success');
            closeModal();
            await refreshAll();
        } catch (e) {
            console.error('subcategory-update:', e);
            toast('Ошибка сохранения', 'error');
        }
    });
}

async function deleteSubcategory(id) {
    if (!confirm(`Удалить подкатегорию "${id}"? Товары этой подкатегории потеряют привязку.`)) return;
    try {
        await apiFetch('/api/catalog-admin.php?action=subcategory-delete', {
            method: 'POST',
            body: { id },
        });
        toast('Подкатегория удалена', 'success');
        await refreshAll();
    } catch (e) {
        console.error('subcategory-delete:', e);
        toast('Ошибка удаления', 'error');
    }
}

function createSubcategoryModal() {
    openModal('Добавить подкатегорию', `
        <div class="field">
            <label>Название</label>
            <input type="text" id="subName" placeholder="Портативная">
        </div>
        <div class="field">
            <label>Категория</label>
            <select id="subCat">${categoriesOptions(adminState.catalog.categories[0]?.id)}</select>
        </div>
        <div class="field">
            <label>Порядок</label>
            <input type="number" id="subOrder" value="0">
        </div>
        <div class="admin-modal__actions">
            <button class="admin-btn admin-btn--cancel" id="subCancel">Отмена</button>
            <button class="admin-btn admin-btn--save" id="subSave">Создать</button>
        </div>
    `);

    document.getElementById('subCancel').addEventListener('click', closeModal);
    document.getElementById('subSave').addEventListener('click', async () => {
        const name       = document.getElementById('subName').value.trim();
        const categoryId = document.getElementById('subCat').value;
        const order      = parseInt(document.getElementById('subOrder').value, 10) || 0;
        if (!name || !categoryId) { toast('Заполните поля', 'error'); return; }

        try {
            await apiFetch('/api/catalog-admin.php?action=subcategory-create', {
                method: 'POST',
                body: { name, categoryId, order },
            });
            toast('Подкатегория создана', 'success');
            closeModal();
            await refreshAll();
        } catch (e) {
            console.error('subcategory-create:', e);
            toast(e.message === 'id_exists' ? 'Подкатегория с таким ID уже есть' : 'Ошибка', 'error');
        }
    });
}

// ============================================
// ТОВАРЫ
// ============================================

export function renderProducts() {
    const tbody = document.getElementById('productsBody');
    if (!tbody) return;

    const search = (adminState.productSearch || '').toLowerCase();
    let list = [...adminState.catalog.products].sort((a, b) => {
        const t1 = (a.title || '').toLowerCase();
        const t2 = (b.title || '').toLowerCase();
        return t1.localeCompare(t2, 'ru');
    });

    if (search) {
        list = list.filter(p =>
            (p.title || '').toLowerCase().includes(search) ||
            (p.id || '').toLowerCase().includes(search) ||
            (p.brand || '').toLowerCase().includes(search)
        );
    }

    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="cell-empty">Товаров нет</td></tr>';
        return;
    }

    tbody.innerHTML = list.map(p => `
        <tr>
            <td><code>${escapeHtml(p.id)}</code></td>
            <td>${escapeHtml(p.title)}</td>
            <td class="cell-nowrap">${formatMoney(p.price)}</td>
            <td class="cell-nowrap">${formatWeight(p.weight)}</td>
            <td>${escapeHtml(catName(p.categoryId))}</td>
            <td>${escapeHtml(subName(p.subcategoryId))}</td>
            <td>${p.isNew ? '<span class="badge badge--new">NEW</span>' : '—'}</td>
            <td>${statusBadge(p.inStock !== false, 'Да', 'Нет')}</td>
            <td>
                <div class="actions">
                    <button class="admin-btn admin-btn--edit" data-prod-edit="${escapeHtml(p.id)}">Изменить</button>
                    <button class="admin-btn admin-btn--delete" data-prod-del="${escapeHtml(p.id)}">Удалить</button>
                </div>
            </td>
        </tr>
    `).join('');

    tbody.querySelectorAll('[data-prod-edit]').forEach(b => b.addEventListener('click', () => editProduct(b.dataset.prodEdit)));
    tbody.querySelectorAll('[data-prod-del]').forEach(b => b.addEventListener('click', () => deleteProduct(b.dataset.prodDel)));
}

function subcategoriesOptions(categoryId, selectedId) {
    const list = adminState.catalog.subcategories.filter(s => s.categoryId === categoryId);
    let html = '<option value="">— Нет —</option>';
    html += list.map(s => `<option value="${escapeHtml(s.id)}" ${s.id === selectedId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('');
    return html;
}

function specsRows(specs) {
    const entries = Object.entries(specs || {});
    if (!entries.length) return specRowHtml('', '');
    return entries.map(([k, v]) => specRowHtml(k, v)).join('');
}

function specRowHtml(k, v) {
    return `
        <div class="spec-field">
            <input type="text" class="spec-key" placeholder="Название" value="${escapeHtml(k)}">
            <input type="text" class="spec-value" placeholder="Значение" value="${escapeHtml(v)}">
            <button type="button" class="spec-remove">×</button>
        </div>
    `;
}

function featuresRows(features) {
    const arr = Array.isArray(features) ? features : [];
    if (!arr.length) return featureRowHtml('');
    return arr.map(f => featureRowHtml(f)).join('');
}

function featureRowHtml(f) {
    return `
        <div class="spec-field">
            <input type="text" class="feature-value" placeholder="Особенность" value="${escapeHtml(f)}" style="flex:1">
            <button type="button" class="spec-remove">×</button>
        </div>
    `;
}

function productFormHtml(p) {
    const isEdit = !!p;
    const data = p || {
        id: '', title: '', description: '', fullDescription: '',
        categoryId: adminState.catalog.categories[0]?.id || '',
        subcategoryId: '', price: 0, oldPrice: null, weight: 0,
        image: '', brand: 'LSYSTEM', model: '',
        isNew: false, inStock: true, rating: 0, reviewsCount: 0,
        specs: {}, features: [],
    };

    return `
        ${isEdit ? `
            <div class="field">
                <label>ID</label>
                <input type="text" value="${escapeHtml(data.id)}" readonly>
            </div>
        ` : ''}

        <div class="field">
            <label>Название *</label>
            <input type="text" id="pTitle" value="${escapeHtml(data.title)}" placeholder="Акустика LSYSTEM X1">
        </div>

        <div class="field">
            <label>Краткое описание</label>
            <input type="text" id="pDescription" value="${escapeHtml(data.description)}" placeholder="Флагманская портативная акустика">
        </div>

        <div class="field">
            <label>Полное описание</label>
            <textarea id="pFullDescription" rows="3" placeholder="Подробное описание">${escapeHtml(data.fullDescription)}</textarea>
        </div>

        <div class="field">
            <label>Категория *</label>
            <select id="pCategory">${categoriesOptions(data.categoryId)}</select>
        </div>

        <div class="field">
            <label>Подкатегория</label>
            <select id="pSubcategory">${subcategoriesOptions(data.categoryId, data.subcategoryId)}</select>
        </div>

        <div class="field">
            <label>Цена, ₽ *</label>
            <input type="number" id="pPrice" value="${data.price || 0}" min="0">
        </div>

        <div class="field">
            <label>Старая цена, ₽ (для скидки)</label>
            <input type="number" id="pOldPrice" value="${data.oldPrice || ''}" min="0" placeholder="оставьте пустым, если нет">
        </div>

        <div class="field">
            <label>Вес, г</label>
            <input type="number" id="pWeight" value="${data.weight || 0}" min="0" placeholder="4500">
        </div>

        <div class="field">
            <label>Изображение (имя файла)</label>
            <input type="text" id="pImage" value="${escapeHtml(data.image)}" placeholder="lsystem-x1.jpg">
        </div>

        <div class="field">
            <label>Бренд</label>
            <input type="text" id="pBrand" value="${escapeHtml(data.brand)}">
        </div>

        <div class="field">
            <label>Модель</label>
            <input type="text" id="pModel" value="${escapeHtml(data.model)}">
        </div>

        <div class="field">
            <label>Рейтинг (0–5)</label>
            <input type="number" id="pRating" value="${data.rating || 0}" step="0.1" min="0" max="5">
        </div>

        <div class="field">
            <label>Количество отзывов</label>
            <input type="number" id="pReviewsCount" value="${data.reviewsCount || 0}" min="0">
        </div>

        <div class="field">
            <label>Характеристики</label>
            <div id="specsContainer">${specsRows(data.specs)}</div>
            <button type="button" class="admin-btn admin-btn--add-spec" id="addSpec">+ Добавить характеристику</button>
        </div>

        <div class="field">
            <label>Особенности</label>
            <div id="featuresContainer">${featuresRows(data.features)}</div>
            <button type="button" class="admin-btn admin-btn--add-spec" id="addFeature">+ Добавить особенность</button>
        </div>

        <div class="field-checkbox">
            <input type="checkbox" id="pIsNew" ${data.isNew ? 'checked' : ''}>
            <label for="pIsNew">Новинка</label>
        </div>

        <div class="field-checkbox">
            <input type="checkbox" id="pInStock" ${data.inStock !== false ? 'checked' : ''}>
            <label for="pInStock">В наличии</label>
        </div>

        <div class="admin-modal__actions">
            <button class="admin-btn admin-btn--cancel" id="prodCancel">Отмена</button>
            <button class="admin-btn admin-btn--save" id="prodSave">${isEdit ? 'Сохранить' : 'Создать'}</button>
        </div>
    `;
}

function bindProductForm() {
    const addSpecBtn = document.getElementById('addSpec');
    if (addSpecBtn) {
        addSpecBtn.addEventListener('click', () => {
            document.getElementById('specsContainer').insertAdjacentHTML('beforeend', specRowHtml('', ''));
        });
    }

    const addFeatureBtn = document.getElementById('addFeature');
    if (addFeatureBtn) {
        addFeatureBtn.addEventListener('click', () => {
            document.getElementById('featuresContainer').insertAdjacentHTML('beforeend', featureRowHtml(''));
        });
    }

    const specsContainer = document.getElementById('specsContainer');
    if (specsContainer) {
        specsContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.spec-remove');
            if (btn) btn.closest('.spec-field')?.remove();
        });
    }

    const featuresContainer = document.getElementById('featuresContainer');
    if (featuresContainer) {
        featuresContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.spec-remove');
            if (btn) btn.closest('.spec-field')?.remove();
        });
    }

    const catSelect = document.getElementById('pCategory');
    const subSelect = document.getElementById('pSubcategory');
    if (catSelect && subSelect) {
        catSelect.addEventListener('change', () => {
            subSelect.innerHTML = subcategoriesOptions(catSelect.value, '');
        });
    }
}

function collectProductForm() {
    const specs = {};
    document.querySelectorAll('#specsContainer .spec-field').forEach(row => {
        const k = row.querySelector('.spec-key')?.value.trim();
        const v = row.querySelector('.spec-value')?.value.trim();
        if (k && v) specs[k] = v;
    });

    const features = [];
    document.querySelectorAll('#featuresContainer .spec-field').forEach(row => {
        const v = row.querySelector('.feature-value')?.value.trim();
        if (v) features.push(v);
    });

    const oldPriceRaw = document.getElementById('pOldPrice').value.trim();

    return {
        title:            document.getElementById('pTitle').value.trim(),
        description:      document.getElementById('pDescription').value.trim(),
        fullDescription:  document.getElementById('pFullDescription').value.trim(),
        categoryId:       document.getElementById('pCategory').value,
        subcategoryId:    document.getElementById('pSubcategory').value,
        price:            parseInt(document.getElementById('pPrice').value, 10) || 0,
        oldPrice:         oldPriceRaw === '' ? null : (parseInt(oldPriceRaw, 10) || null),
        weight:           parseInt(document.getElementById('pWeight').value, 10) || 0,
        image:            document.getElementById('pImage').value.trim(),
        brand:            document.getElementById('pBrand').value.trim() || 'LSYSTEM',
        model:            document.getElementById('pModel').value.trim(),
        rating:           parseFloat(document.getElementById('pRating').value) || 0,
        reviewsCount:     parseInt(document.getElementById('pReviewsCount').value, 10) || 0,
        specs,
        features,
        isNew:            document.getElementById('pIsNew').checked,
        inStock:          document.getElementById('pInStock').checked,
    };
}

function editProduct(id) {
    const p = adminState.catalog.products.find(x => x.id === id);
    if (!p) return;

    openModal('Редактировать товар', productFormHtml(p));
    bindProductForm();

    document.getElementById('prodCancel').addEventListener('click', closeModal);
    document.getElementById('prodSave').addEventListener('click', async () => {
        const body = collectProductForm();
        if (!body.title) { toast('Введите название', 'error'); return; }
        if (body.price <= 0) { toast('Введите цену', 'error'); return; }

        try {
            await apiFetch('/api/catalog-admin.php?action=product-update', {
                method: 'POST',
                body: { id, ...body },
            });
            toast('Товар обновлён', 'success');
            closeModal();
            await refreshAll();
        } catch (e) {
            console.error('product-update:', e);
            toast('Ошибка сохранения', 'error');
        }
    });
}

async function deleteProduct(id) {
    if (!confirm(`Удалить товар "${id}"?`)) return;
    try {
        await apiFetch('/api/catalog-admin.php?action=product-delete', {
            method: 'POST',
            body: { id },
        });
        toast('Товар удалён', 'success');
        await refreshAll();
    } catch (e) {
        console.error('product-delete:', e);
        toast('Ошибка удаления', 'error');
    }
}

function createProductModal() {
    openModal('Добавить товар', productFormHtml(null));
    bindProductForm();

    document.getElementById('prodCancel').addEventListener('click', closeModal);
    document.getElementById('prodSave').addEventListener('click', async () => {
        const body = collectProductForm();
        if (!body.title) { toast('Введите название', 'error'); return; }
        if (body.price <= 0) { toast('Введите цену', 'error'); return; }

        try {
            await apiFetch('/api/catalog-admin.php?action=product-create', {
                method: 'POST',
                body,
            });
            toast('Товар создан', 'success');
            closeModal();
            await refreshAll();
        } catch (e) {
            console.error('product-create:', e);
            toast('Ошибка создания', 'error');
        }
    });
}

// ============================================
// FAQ
// ============================================

export function renderFaq() {
    const tbody = document.getElementById('faqBody');
    if (!tbody) return;

    const list = [...adminState.catalog.faq].sort((a, b) => (a.topic || '').localeCompare(b.topic || ''));

    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="cell-empty">FAQ пуст</td></tr>';
        return;
    }

    tbody.innerHTML = list.map(f => `
        <tr>
            <td><code>${escapeHtml(f.id || '—')}</code></td>
            <td>${escapeHtml(f.topic)}</td>
            <td>${escapeHtml(f.title)}</td>
            <td>${(f.details && f.details.length) ? f.details.length : '—'}</td>
            <td>
                <div class="actions">
                    <button class="admin-btn admin-btn--edit" data-faq-edit="${escapeHtml(f.id || '')}">Изменить</button>
                    <button class="admin-btn admin-btn--delete" data-faq-del="${escapeHtml(f.id || '')}">Удалить</button>
                </div>
            </td>
        </tr>
    `).join('');

    tbody.querySelectorAll('[data-faq-edit]').forEach(b => b.addEventListener('click', () => editFaq(b.dataset.faqEdit)));
    tbody.querySelectorAll('[data-faq-del]').forEach(b => b.addEventListener('click', () => deleteFaq(b.dataset.faqDel)));
}

function faqDetailsRows(details) {
    const arr = Array.isArray(details) ? details : [];
    if (!arr.length) return faqDetailRowHtml('', '');
    return arr.map(d => faqDetailRowHtml(d.label || '', d.value || '')).join('');
}

function faqDetailRowHtml(label, value) {
    return `
        <div class="spec-field">
            <input type="text" class="detail-label" placeholder="Название" value="${escapeHtml(label)}">
            <input type="text" class="detail-value" placeholder="Значение" value="${escapeHtml(value)}">
            <button type="button" class="spec-remove">×</button>
        </div>
    `;
}

function faqFormHtml(f) {
    const isEdit = !!f;
    const data = f || { topic: '', title: '', content: '', details: [] };

    return `
        ${isEdit ? `
            <div class="field">
                <label>ID</label>
                <input type="text" value="${escapeHtml(data.id)}" readonly>
            </div>
        ` : ''}

        <div class="field">
            <label>Тема (уникальный код) *</label>
            <input type="text" id="faqTopic" value="${escapeHtml(data.topic)}" placeholder="delivery">
        </div>

        <div class="field">
            <label>Заголовок *</label>
            <input type="text" id="faqTitle" value="${escapeHtml(data.title)}" placeholder="Доставка">
        </div>

        <div class="field">
            <label>Текст ответа *</label>
            <textarea id="faqContent" rows="4">${escapeHtml(data.content)}</textarea>
        </div>

        <div class="field">
            <label>Детали</label>
            <div id="faqDetailsContainer">${faqDetailsRows(data.details)}</div>
            <button type="button" class="admin-btn admin-btn--add-spec" id="addFaqDetail">+ Добавить деталь</button>
        </div>

        <div class="admin-modal__actions">
            <button class="admin-btn admin-btn--cancel" id="faqCancel">Отмена</button>
            <button class="admin-btn admin-btn--save" id="faqSave">${isEdit ? 'Сохранить' : 'Создать'}</button>
        </div>
    `;
}

function bindFaqForm() {
    const addBtn = document.getElementById('addFaqDetail');
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            document.getElementById('faqDetailsContainer').insertAdjacentHTML('beforeend', faqDetailRowHtml('', ''));
        });
    }

    const container = document.getElementById('faqDetailsContainer');
    if (container) {
        container.addEventListener('click', (e) => {
            const btn = e.target.closest('.spec-remove');
            if (btn) btn.closest('.spec-field')?.remove();
        });
    }
}

function collectFaqForm() {
    const details = [];
    document.querySelectorAll('#faqDetailsContainer .spec-field').forEach(row => {
        const label = row.querySelector('.detail-label')?.value.trim();
        const value = row.querySelector('.detail-value')?.value.trim();
        if (label && value) details.push({ label, value });
    });

    return {
        topic:   document.getElementById('faqTopic').value.trim(),
        title:   document.getElementById('faqTitle').value.trim(),
        content: document.getElementById('faqContent').value.trim(),
        details,
    };
}

function editFaq(id) {
    const f = adminState.catalog.faq.find(x => x.id === id);
    if (!f) return;

    openModal('Редактировать FAQ', faqFormHtml(f));
    bindFaqForm();

    document.getElementById('faqCancel').addEventListener('click', closeModal);
    document.getElementById('faqSave').addEventListener('click', async () => {
        const body = collectFaqForm();
        if (!body.topic || !body.title || !body.content) { toast('Заполните обязательные поля', 'error'); return; }

        try {
            await apiFetch('/api/catalog-admin.php?action=faq-update', {
                method: 'POST',
                body: { id, ...body },
            });
            toast('FAQ обновлён', 'success');
            closeModal();
            await refreshAll();
        } catch (e) {
            console.error('faq-update:', e);
            toast('Ошибка сохранения', 'error');
        }
    });
}

async function deleteFaq(id) {
    if (!confirm('Удалить запись FAQ?')) return;
    try {
        await apiFetch('/api/catalog-admin.php?action=faq-delete', {
            method: 'POST',
            body: { id },
        });
        toast('FAQ удалён', 'success');
        await refreshAll();
    } catch (e) {
        console.error('faq-delete:', e);
        toast('Ошибка удаления', 'error');
    }
}

function createFaqModal() {
    openModal('Добавить FAQ', faqFormHtml(null));
    bindFaqForm();

    document.getElementById('faqCancel').addEventListener('click', closeModal);
    document.getElementById('faqSave').addEventListener('click', async () => {
        const body = collectFaqForm();
        if (!body.topic || !body.title || !body.content) { toast('Заполните обязательные поля', 'error'); return; }

        try {
            await apiFetch('/api/catalog-admin.php?action=faq-create', {
                method: 'POST',
                body,
            });
            toast('FAQ создан', 'success');
            closeModal();
            await refreshAll();
        } catch (e) {
            console.error('faq-create:', e);
            toast('Ошибка создания', 'error');
        }
    });
}

// ============================================
// SOCIAL PROOF
// ============================================

const SOCIAL_TYPES = {
    video: 'Видеообзор',
    installation: 'Установка',
    review: 'Отзыв (агрегат)',
    'customer-review': 'Отзыв покупателя',
};

export function renderSocial() {
    const tbody = document.getElementById('socialProofBody');
    if (!tbody) return;

    const list = [...adminState.catalog.social].sort((a, b) => (a.order || 0) - (b.order || 0));

    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="10" class="cell-empty">Записей нет</td></tr>';
        return;
    }

    tbody.innerHTML = list.map(s => `
        <tr>
            <td><code>${escapeHtml(s.id || '—')}</code></td>
            <td>${escapeHtml(SOCIAL_TYPES[s.type] || s.type)}</td>
            <td>${escapeHtml(s.title || '—')}</td>
            <td>${escapeHtml(s.author || '—')}</td>
            <td>${escapeHtml(s.platform || '—')}</td>
            <td>${s.count || '—'}</td>
            <td>${s.avgRating || s.rating || '—'}</td>
            <td>${s.isActive !== false ? 'Да' : 'Нет'}</td>
            <td>${s.order || 0}</td>
            <td>
                <div class="actions">
                    <button class="admin-btn admin-btn--edit" data-sp-edit="${escapeHtml(s.id || '')}">Изменить</button>
                    <button class="admin-btn admin-btn--delete" data-sp-del="${escapeHtml(s.id || '')}">Удалить</button>
                </div>
            </td>
        </tr>
    `).join('');

    tbody.querySelectorAll('[data-sp-edit]').forEach(b => b.addEventListener('click', () => editSocial(b.dataset.spEdit)));
    tbody.querySelectorAll('[data-sp-del]').forEach(b => b.addEventListener('click', () => deleteSocial(b.dataset.spDel)));

    bindDragDrop('socialProofBody', 'social', 'social-update');
}

function socialFormHtml(s) {
    const isEdit = !!s;
    const data = s || { type: 'video', isActive: true, order: 0 };

    const typeOptions = Object.entries(SOCIAL_TYPES)
        .map(([k, v]) => `<option value="${k}" ${k === data.type ? 'selected' : ''}>${v}</option>`)
        .join('');

    return `
        ${isEdit ? `
            <div class="field">
                <label>ID</label>
                <input type="text" value="${escapeHtml(data.id)}" readonly>
            </div>
        ` : ''}

        <div class="field">
            <label>Тип *</label>
            <select id="spType">${typeOptions}</select>
        </div>

        <div class="field">
            <label>Заголовок</label>
            <input type="text" id="spTitle" value="${escapeHtml(data.title || '')}">
        </div>

        <div class="field">
            <label>Описание</label>
            <input type="text" id="spDescription" value="${escapeHtml(data.description || '')}">
        </div>

        <div class="field">
            <label>Автор</label>
            <input type="text" id="spAuthor" value="${escapeHtml(data.author || '')}">
        </div>

        <div class="field">
            <label>Платформа</label>
            <input type="text" id="spPlatform" value="${escapeHtml(data.platform || '')}" placeholder="YouTube / Ozon / ...">
        </div>

        <div class="field">
            <label>URL видео</label>
            <input type="text" id="spVideoUrl" value="${escapeHtml(data.videoUrl || '')}">
        </div>

        <div class="field">
            <label>URL изображения</label>
            <input type="text" id="spImageUrl" value="${escapeHtml(data.imageUrl || '')}">
        </div>

        <div class="field">
            <label>Продукт (для отзыва покупателя)</label>
            <input type="text" id="spProduct" value="${escapeHtml(data.product || '')}">
        </div>

        <div class="field">
            <label>Текст отзыва (для отзыва покупателя)</label>
            <textarea id="spText" rows="3">${escapeHtml(data.text || '')}</textarea>
        </div>

        <div class="field">
            <label>Количество (для агрегата)</label>
            <input type="number" id="spCount" value="${data.count || 0}" min="0">
        </div>

        <div class="field">
            <label>Средний рейтинг (для агрегата)</label>
            <input type="number" id="spAvgRating" value="${data.avgRating || 0}" step="0.1" min="0" max="5">
        </div>

        <div class="field">
            <label>Рейтинг (для отзыва покупателя, 0–5)</label>
            <input type="number" id="spRating" value="${data.rating || 0}" min="0" max="5">
        </div>

        <div class="field">
            <label>Порядок</label>
            <input type="number" id="spOrder" value="${data.order || 0}">
        </div>

        <div class="field-checkbox">
            <input type="checkbox" id="spActive" ${data.isActive !== false ? 'checked' : ''}>
            <label for="spActive">Активно</label>
        </div>

        <div class="admin-modal__actions">
            <button class="admin-btn admin-btn--cancel" id="spCancel">Отмена</button>
            <button class="admin-btn admin-btn--save" id="spSave">${isEdit ? 'Сохранить' : 'Создать'}</button>
        </div>
    `;
}

function collectSocialForm() {
    return {
        type:        document.getElementById('spType').value,
        title:       document.getElementById('spTitle').value.trim(),
        description: document.getElementById('spDescription').value.trim(),
        author:      document.getElementById('spAuthor').value.trim(),
        platform:    document.getElementById('spPlatform').value.trim(),
        videoUrl:    document.getElementById('spVideoUrl').value.trim(),
        imageUrl:    document.getElementById('spImageUrl').value.trim(),
        product:     document.getElementById('spProduct').value.trim(),
        text:        document.getElementById('spText').value.trim(),
        count:       parseInt(document.getElementById('spCount').value, 10) || 0,
        avgRating:   parseFloat(document.getElementById('spAvgRating').value) || 0,
        rating:      parseInt(document.getElementById('spRating').value, 10) || 0,
        order:       parseInt(document.getElementById('spOrder').value, 10) || 0,
        isActive:    document.getElementById('spActive').checked,
    };
}

function editSocial(id) {
    const s = adminState.catalog.social.find(x => x.id === id);
    if (!s) return;

    openModal('Редактировать запись', socialFormHtml(s));

    document.getElementById('spCancel').addEventListener('click', closeModal);
    document.getElementById('spSave').addEventListener('click', async () => {
        const body = collectSocialForm();
        try {
            await apiFetch('/api/catalog-admin.php?action=social-update', {
                method: 'POST',
                body: { id, ...body },
            });
            toast('Запись обновлена', 'success');
            closeModal();
            await refreshAll();
        } catch (e) {
            console.error('social-update:', e);
            toast('Ошибка сохранения', 'error');
        }
    });
}

async function deleteSocial(id) {
    if (!confirm('Удалить запись?')) return;
    try {
        await apiFetch('/api/catalog-admin.php?action=social-delete', {
            method: 'POST',
            body: { id },
        });
        toast('Запись удалена', 'success');
        await refreshAll();
    } catch (e) {
        console.error('social-delete:', e);
        toast('Ошибка удаления', 'error');
    }
}

function createSocialModal() {
    openModal('Добавить запись', socialFormHtml(null));

    document.getElementById('spCancel').addEventListener('click', closeModal);
    document.getElementById('spSave').addEventListener('click', async () => {
        const body = collectSocialForm();
        try {
            await apiFetch('/api/catalog-admin.php?action=social-create', {
                method: 'POST',
                body,
            });
            toast('Запись создана', 'success');
            closeModal();
            await refreshAll();
        } catch (e) {
            console.error('social-create:', e);
            toast('Ошибка создания', 'error');
        }
    });
}

// ============================================
// DRAG & DROP (категории, social)
// ============================================

let dragSrcRow = null;

function bindDragDrop(tbodyId, listKey, updateAction) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;

    const rows = tbody.querySelectorAll('tr');
    rows.forEach(row => {
        row.draggable = true;
        row.style.cursor = 'grab';

        row.addEventListener('dragstart', (e) => {
            dragSrcRow = row;
            row.style.opacity = '0.4';
            e.dataTransfer.effectAllowed = 'move';
        });

        row.addEventListener('dragend', () => {
            row.style.opacity = '';
            dragSrcRow = null;
        });

        row.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        });

        row.addEventListener('dragenter', (e) => {
            e.preventDefault();
            if (row !== dragSrcRow) row.classList.add('drag-over');
        });

        row.addEventListener('dragleave', () => {
            row.classList.remove('drag-over');
        });

        row.addEventListener('drop', async (e) => {
            e.preventDefault();
            row.classList.remove('drag-over');
            if (!dragSrcRow || dragSrcRow === row) return;

            const tbodyEl = row.parentElement;
            const rowsArr = [...tbodyEl.querySelectorAll('tr')];
            const srcIdx  = rowsArr.indexOf(dragSrcRow);
            const dstIdx  = rowsArr.indexOf(row);

            if (srcIdx < dstIdx) {
                row.parentNode.insertBefore(dragSrcRow, row.nextSibling);
            } else {
                row.parentNode.insertBefore(dragSrcRow, row);
            }

            const newRows = [...tbodyEl.querySelectorAll('tr')];
            const updates = newRows.map((r, idx) => {
                const id = extractRowId(r);
                return { id, order: idx + 1 };
            }).filter(x => x.id);

            const list = adminState.catalog[listKey];
            updates.forEach(u => {
                const item = list.find(x => x.id === u.id);
                if (item) item.order = u.order;
            });

            try {
                for (const u of updates) {
                    const item = list.find(x => x.id === u.id);
                    if (!item) continue;
                    await apiFetch('/api/catalog-admin.php?action=' + updateAction, {
                        method: 'POST',
                        body: buildUpdateBody(updateAction, item),
                    });
                }
                toast('Порядок сохранён', 'success');
                await loadStatsAndRender();
            } catch (err) {
                console.error('drag-drop save:', err);
                toast('Не удалось сохранить порядок', 'error');
                await refreshAll();
            }
        });
    });
}

function extractRowId(row) {
    const code = row.querySelector('code');
    return code ? code.textContent.trim() : '';
}

function buildUpdateBody(action, item) {
    if (action === 'category-update') {
        return {
            id:      item.id,
            name:    item.name,
            iconKey: item.iconKey || 'speaker',
            order:   item.order,
        };
    }
    if (action === 'social-update') {
        return {
            id:          item.id,
            type:        item.type,
            title:       item.title || '',
            description: item.description || '',
            author:      item.author || '',
            platform:    item.platform || '',
            videoUrl:    item.videoUrl || '',
            imageUrl:    item.imageUrl || '',
            product:     item.product || '',
            text:        item.text || '',
            count:       item.count || 0,
            avgRating:   item.avgRating || 0,
            rating:      item.rating || 0,
            order:       item.order,
            isActive:    item.isActive !== false,
        };
    }
    return {};
}

// ============================================
// ОБНОВЛЕНИЕ
// ============================================

async function refreshAll() {
    await loadCatalog();
    renderCategories();
    renderSubcategories();
    renderProducts();
    renderFaq();
    renderSocial();
    await loadStatsAndRender();
}

// ============================================
// ПОИСК ТОВАРОВ
// ============================================

function initProductSearch() {
    const input = document.getElementById('productSearch');
    if (!input) return;

    const handler = debounce(() => {
        adminState.productSearch = input.value.trim();
        renderProducts();
    }, 250);

    input.addEventListener('input', handler);
}

// ============================================
// КНОПКИ ДОБАВЛЕНИЯ
// ============================================

export function initCatalog() {
    document.querySelectorAll('[data-modal]').forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.modal;
            if (type === 'category')    createCategoryModal();
            if (type === 'subcategory') createSubcategoryModal();
            if (type === 'product')     createProductModal();
            if (type === 'faq')         createFaqModal();
            if (type === 'social-proof') createSocialModal();
        });
    });

    initProductSearch();
}