// ============================================
// helper.js — Страница помощи
// ============================================

(function() {
    'use strict';

    let faqData = {};
    let isInitialized = false;

    // ============================================
    // 1. ЗАГРУЗКА FAQ
    // ============================================
    function loadFaq() {
        const L = window.LSYSTEM;

        if (!L) {
            console.warn('LSYSTEM не загружен, ждём...');
            setTimeout(() => {
                if (window.LSYSTEM) {
                    console.log('LSYSTEM загружен, продолжаем');
                    loadFaq();
                }
            }, 200);
            return;
        }

        function processFaq() {
            const faq = L.getFaq();
            console.log('Получены данные FAQ:', faq);
            
            if (faq && faq.length > 0) {
                faqData = {};
                faq.forEach(item => {
                    const topicKey = item.topic || item.title || 'Без темы';
                    faqData[topicKey] = {
                        title: item.title || item.topic || 'Без названия',
                        text: item.content || item.text || 'Нет описания',
                        details: item.details || []
                    };
                });
                console.log('FAQ загружены из глобального состояния:', Object.keys(faqData).length);
                console.log('Темы:', Object.keys(faqData));
                
                renderCategories();
                renderFirstAnswer();
                isInitialized = true;
            } else {
                console.warn('FAQ не найдены в базе данных, ждём обновления...');
                L.onUpdate(function() {
                    console.log('Получено обновление FAQ...');
                    const newFaq = L.getFaq();
                    if (newFaq && newFaq.length > 0) {
                        faqData = {};
                        newFaq.forEach(item => {
                            const topicKey = item.topic || item.title || 'Без темы';
                            faqData[topicKey] = {
                                title: item.title || item.topic || 'Без названия',
                                text: item.content || item.text || 'Нет описания',
                                details: item.details || []
                            };
                        });
                        console.log('FAQ обновлены:', Object.keys(faqData).length);
                        renderCategories();
                        renderFirstAnswer();
                        isInitialized = true;
                    }
                });
            }
        }

        if (L.isLoaded()) {
            console.log('Загрузка FAQ из глобального состояния');
            processFaq();
            return;
        }

        if (L.isLoading()) {
            console.log('Ожидание загрузки данных...');
            const categoriesList = document.getElementById('helpCategories');
            if (categoriesList) {
                categoriesList.innerHTML = '<li class="loading-categories"> Загрузка категорий...</li>';
            }
            
            L.onLoad(processFaq);
            L.onUpdate(function() {
                if (!isInitialized) {
                    console.log('Получено обновление данных...');
                    const newFaq = L.getFaq();
                    if (newFaq && newFaq.length > 0) {
                        faqData = {};
                        newFaq.forEach(item => {
                            const topicKey = item.topic || item.title || 'Без темы';
                            faqData[topicKey] = {
                                title: item.title || item.topic || 'Без названия',
                                text: item.content || item.text || 'Нет описания',
                                details: item.details || []
                            };
                        });
                        console.log('FAQ обновлены:', Object.keys(faqData).length);
                        renderCategories();
                        renderFirstAnswer();
                        isInitialized = true;
                    }
                }
            });
            return;
        }

        console.log('Запуск загрузки данных...');
        L.loadAllData().then(processFaq).catch(() => {
            console.error('Ошибка загрузки FAQ');
        });
    }

    // ============================================
    // 2. РЕНДЕР КАТЕГОРИЙ
    // ============================================
    function renderCategories() {
        const categoriesList = document.getElementById('helpCategories');
        if (!categoriesList) return;

        const topics = Object.keys(faqData);
        
        if (topics.length === 0) {
            categoriesList.innerHTML = `
                <li class="no-categories"> Нет доступных категорий</li>
            `;
            return;
        }

        categoriesList.innerHTML = '';
        topics.forEach((topic, index) => {
            const li = document.createElement('li');
            li.dataset.topic = topic;
            li.textContent = topic;
            
            if (index === 0) {
                li.classList.add('active');
            }
            
            li.addEventListener('click', function() {
                document.querySelectorAll('.helper-categories li').forEach(c => c.classList.remove('active'));
                this.classList.add('active');
                const topicKey = this.dataset.topic;
                renderAnswer(topicKey);
                const search = document.getElementById('helpSearch');
                if (search) search.value = '';
            });
            
            categoriesList.appendChild(li);
        });

        console.log('Категории отрендерены:', topics.length);
    }

    // ============================================
    // 3. РЕНДЕР ОТВЕТА
    // ============================================
    function renderAnswer(topicKey) {
        const data = faqData[topicKey];
        const answerTitle = document.getElementById('answerTitle');
        const answerBody = document.getElementById('answerBody');

        if (!data || !answerTitle || !answerBody) {
            console.warn('Нет данных для отображения FAQ');
            if (answerTitle && answerBody) {
                answerTitle.textContent = 'Информация отсутствует';
                answerBody.innerHTML = `
                    <p class="helper-answers-text" style="color:rgba(255,255,255,0.3);">
                        По этой теме пока нет информации.
                    </p>
                `;
            }
            return;
        }

        answerTitle.textContent = data.title;

        let detailsHtml = '';
        if (data.details && data.details.length > 0) {
            detailsHtml = `<div class="helper-answers-details">`;
            data.details.forEach(d => {
                detailsHtml += `
                    <div class="helper-answers-detail">
                        <span class="helper-answers-detail-label">${d.label}</span>
                        <span class="helper-answers-detail-value">${d.value}</span>
                    </div>
                `;
            });
            detailsHtml += `</div>`;
        }

        answerBody.innerHTML = `
            <p class="helper-answers-text">${data.text}</p>
            ${detailsHtml}
        `;
    }

    function renderFirstAnswer() {
        const active = document.querySelector('.helper-categories li.active');
        if (active) {
            const topic = active.dataset.topic || active.textContent.trim();
            renderAnswer(topic);
        } else {
            const first = document.querySelector('.helper-categories li:not(.no-categories):not(.loading-categories)');
            if (first) {
                first.classList.add('active');
                const topic = first.dataset.topic || first.textContent.trim();
                renderAnswer(topic);
            }
        }
    }

    // ============================================
    // 4. ПОИСК
    // ============================================
    const searchInput = document.getElementById('helpSearch');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const query = this.value.toLowerCase().trim();
            const answerTitle = document.getElementById('answerTitle');
            const answerBody = document.getElementById('answerBody');
            const categories = document.querySelectorAll('.helper-categories li:not(.no-categories):not(.loading-categories)');

            if (!query) {
                categories.forEach(c => c.style.display = 'flex');
                const active = document.querySelector('.helper-categories li.active');
                if (active) {
                    const topic = active.dataset.topic || active.textContent.trim();
                    renderAnswer(topic);
                }
                return;
            }

            let found = false;
            categories.forEach(cat => {
                const text = cat.textContent.toLowerCase();
                const topic = cat.dataset.topic || text.trim();
                if (text.includes(query)) {
                    cat.style.display = 'flex';
                    if (!found) {
                        found = true;
                        const data = faqData[topic];
                        if (data && answerTitle && answerBody) {
                            const preview = data.text.split('.').slice(0, 2).join('.') + '.';
                            answerTitle.textContent = ` ${topic}`;
                            answerBody.innerHTML = `
                                <p class="helper-answers-text">${preview}</p>
                                <p style="font-size:13px; color:rgba(255,255,255,0.15); margin-top:8px;">
                                    Нажмите на категорию для полного ответа
                                </p>
                            `;
                        }
                        categories.forEach(c => c.classList.remove('active'));
                        cat.classList.add('active');
                    }
                } else {
                    cat.style.display = 'none';
                }
            });

            if (!found && answerTitle && answerBody) {
                answerTitle.textContent = 'Ничего не найдено';
                answerBody.innerHTML = `
                    <p class="helper-answers-text" style="color:rgba(255,255,255,0.3);">
                        Попробуйте изменить запрос
                    </p>
                `;
            }
        });
    }

    // ============================================
    // 5. ЗАПУСК
    // ============================================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadFaq);
    } else {
        loadFaq();
    }

    console.log('Страница помощи LSYSTEM загружена');

})();