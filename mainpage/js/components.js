// ============================================
// components.js — Загрузка общих компонентов
// ============================================

(function() {
    'use strict';

    // ============================================
    // 1. ЗАГРУЗКА КОМПОНЕНТА
    // ============================================
    async function loadComponent(name, containerId) {
        try {
            const container = document.getElementById(containerId);
            if (!container) {
                return false;
            }

            // Every page lives one directory below the repository root.
            // Keep this relative so it also works on project sites (/owner/repo/).
            const paths = [`../components/${name}.html`];

            let html = null;

            for (const url of paths) {
                try {
                    const response = await fetch(url);
                    if (response.ok) {
                        html = await response.text();
                        break;
                    }
                } catch (e) {}
            }

            if (!html) {
                return false;
            }

            container.innerHTML = html;

            return true;
        } catch (error) {
            return false;
        }
    }

    // ============================================
    // 2. ЗАГРУЗКА ВСЕХ КОМПОНЕНТОВ
    // ============================================
    async function loadAllComponents() {
        const components = [
            { name: 'footer', containerId: 'footer-placeholder' },
            { name: 'call-modal', containerId: 'call-modal-placeholder' },
            { name: 'buy-modal', containerId: 'buy-modal-placeholder' },
            { name: 'requisites-modal', containerId: 'requisites-modal-placeholder' }
        ];

        await Promise.all(components.map(comp => loadComponent(comp.name, comp.containerId)));
        initComponentHandlers();
    }

    // ============================================
    // 3. ПОКАЗАТЬ УВЕДОМЛЕНИЕ (тост)
    // ============================================
    function showCopyToast(text, highlight = '') {
        // Удаляем старый тост
        const oldToast = document.querySelector('.copy-toast');
        if (oldToast) oldToast.remove();

        const toast = document.createElement('div');
        toast.className = 'copy-toast';
        toast.innerHTML = `
            <span class="icon">${window.LSYSTEM_ICON('check')}</span>
            <span class="text">${text} <span class="highlight">${highlight}</span></span>
        `;
        document.body.appendChild(toast);

        // Показываем с анимацией
        requestAnimationFrame(() => {
            toast.classList.add('show');
        });

        // Скрываем через 2.5 секунды
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                toast.remove();
            }, 400);
        }, 2500);
    }

    // ============================================
    // 4. КОПИРОВАНИЕ ПОЧТЫ
    // ============================================
    function initCopyEmail() {
        const emailLinks = document.querySelectorAll('[data-copy-email]');
        emailLinks.forEach(link => {
            const newLink = link.cloneNode(true);
            link.parentNode.replaceChild(newLink, link);

            const feedbackIcon = document.createElement('span');
            feedbackIcon.className = 'copy-feedback-icon';
            feedbackIcon.setAttribute('aria-hidden', 'true');
            feedbackIcon.style.cssText = 'display:none; margin-left:6px; vertical-align:middle; color:#66dd88;';
            feedbackIcon.innerHTML = window.LSYSTEM_ICON('check');
            newLink.appendChild(feedbackIcon);
            
            newLink.addEventListener('click', function(e) {
                e.preventDefault();
                const email = this.getAttribute('data-copy-email') || this.textContent.trim();
                
                navigator.clipboard.writeText(email).then(() => {
                    this.classList.add('copied');
                    feedbackIcon.style.display = 'inline-flex';
                    showCopyToast('Почта скопирована:', email);
                    setTimeout(() => {
                        this.classList.remove('copied');
                        feedbackIcon.style.display = 'none';
                    }, 2500);
                }).catch(() => {
                    const range = document.createRange();
                    range.selectNode(this);
                    window.getSelection().removeAllRanges();
                    window.getSelection().addRange(range);
                    document.execCommand('copy');
                    window.getSelection().removeAllRanges();
                    
                    this.classList.add('copied');
                    feedbackIcon.style.display = 'inline-flex';
                    showCopyToast('Почта скопирована:', email);
                    setTimeout(() => {
                        this.classList.remove('copied');
                        feedbackIcon.style.display = 'none';
                    }, 2500);
                });
            });
        });
    }

    // ============================================
    // 5. КОПИРОВАНИЕ НОМЕРА ТЕЛЕФОНА
    // ============================================
    function copyPhoneNumber(phone) {
        const cleanPhone = phone.replace(/[^0-9+]/g, '');
        
        navigator.clipboard.writeText(cleanPhone).then(() => {
            const btn = document.getElementById('callCopyBtn');
            if (btn) {
                const originalText = btn.innerHTML;
                btn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    Скопировано!
                `;
                btn.style.background = '#66dd88';
                btn.style.color = '#0a0a0a';
                setTimeout(() => {
                    btn.innerHTML = originalText;
                    btn.style.background = '';
                    btn.style.color = '';
                }, 2500);
            }
            showCopyToast('Номер скопирован:', cleanPhone);
        }).catch(() => {
            const textArea = document.createElement('textarea');
            textArea.value = cleanPhone;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            
            const btn = document.getElementById('callCopyBtn');
            if (btn) {
                const originalText = btn.innerHTML;
                btn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    Скопировано!
                `;
                btn.style.background = '#66dd88';
                btn.style.color = '#0a0a0a';
                setTimeout(() => {
                    btn.innerHTML = originalText;
                    btn.style.background = '';
                    btn.style.color = '';
                }, 2500);
            }
            showCopyToast('Номер скопирован:', cleanPhone);
        });
    }

    // ============================================
    // 6. ИНИЦИАЛИЗАЦИЯ ОБРАБОТЧИКОВ
    // ============================================
    function initComponentHandlers() {

        // ============================================
        // МОДАЛКА ЗВОНКА
        // ============================================
        const callModal = document.getElementById('callModal');
        const callModalClose = document.getElementById('callModalClose');

        window.openCallModal = function() {
            if (callModal) {
                callModal.classList.add('active');
                document.body.style.overflow = 'hidden';
            }
        };

        window.closeCallModal = function() {
            if (callModal) {
                callModal.classList.remove('active');
                document.body.style.overflow = '';
            }
        };

        const callButtons = document.querySelectorAll('[data-call="true"]');
        callButtons.forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                window.openCallModal();
            });
        });

        const headerCallBtn = document.getElementById('callButton');
        if (headerCallBtn) {
            headerCallBtn.addEventListener('click', function(e) {
                e.preventDefault();
                window.openCallModal();
            });
        }

        if (callModalClose) {
            callModalClose.addEventListener('click', window.closeCallModal);
        }

        if (callModal) {
            callModal.addEventListener('click', function(e) {
                if (e.target === this) {
                    window.closeCallModal();
                }
            });
        }

        // ============================================
        // КНОПКА "СКОПИРОВАТЬ НОМЕР" В МОДАЛКЕ ЗВОНКА
        // ============================================
        const callCopyBtn = document.getElementById('callCopyBtn');
        if (callCopyBtn) {
            callCopyBtn.addEventListener('click', function() {
                const phone = '+78005553535';
                copyPhoneNumber(phone);
            });
        }

        // ============================================
        // КОПИРОВАНИЕ ПОЧТЫ
        // ============================================
        initCopyEmail();

        // ============================================
        // МОДАЛКА ПОКУПКИ
        // ============================================
        const buyModal = document.getElementById('buyModal');
        const modalClose = document.getElementById('modalClose');

        window.closeBuyModal = function() {
            if (buyModal) {
                buyModal.classList.remove('active');
                document.body.style.overflow = '';
            }
        };

        window.openBuyModal = function(productId) {
            if (!buyModal) return;

            const modalProductName = document.getElementById('modalProductName');
            if (window.LSYSTEM && modalProductName) {
                const product = window.LSYSTEM.getProductById(productId);
                if (product) {
                    modalProductName.textContent = product.title;
                }
            }

            const partnersContainer = document.getElementById('modalPartners');
            if (partnersContainer && window.LSYSTEM) {
                const partners = window.LSYSTEM.getPartners();
                partnersContainer.innerHTML = '';
                if (partners && partners.length > 0) {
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
                            const productName = document.getElementById('modalProductName')?.textContent || 'товар';
                            alert(`Вы переходите на сайт ${partnerName} для покупки "${productName}"`);
                        });
                        partnersContainer.appendChild(link);
                    });
                }
            }

            buyModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        };

        if (modalClose) {
            modalClose.addEventListener('click', window.closeBuyModal);
        }

        if (buyModal) {
            buyModal.addEventListener('click', function(e) {
                if (e.target === this) {
                    window.closeBuyModal();
                }
            });
        }

        // ============================================
        // МОДАЛКА РЕКВИЗИТОВ
        // ============================================
        const requisitesModal = document.getElementById('requisitesModal');
        const requisitesModalClose = document.getElementById('requisitesModalClose');
        const requisitesBtn = document.getElementById('requisitesBtn');

        window.openRequisitesModal = function() {
            if (requisitesModal) {
                requisitesModal.classList.add('active');
                document.body.style.overflow = 'hidden';
            }
        };

        window.closeRequisitesModal = function() {
            if (requisitesModal) {
                requisitesModal.classList.remove('active');
                document.body.style.overflow = '';
            }
        };

        if (requisitesBtn) {
            requisitesBtn.addEventListener('click', function(e) {
                e.preventDefault();
                window.openRequisitesModal();
            });
        }

        if (requisitesModalClose) {
            requisitesModalClose.addEventListener('click', window.closeRequisitesModal);
        }

        if (requisitesModal) {
            requisitesModal.addEventListener('click', function(e) {
                if (e.target === this) {
                    window.closeRequisitesModal();
                }
            });
        }

        // ============================================
        // КОПИРОВАНИЕ РЕКВИЗИТОВ
        // ============================================
        const copyBtn = document.getElementById('copyRequisitesBtn');
        if (copyBtn) {
            copyBtn.addEventListener('click', function() {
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

        // ============================================
        // СКАЧИВАНИЕ РЕКВИЗИТОВ
        // ============================================
        const downloadBtn = document.getElementById('downloadRequisitesBtn');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', function() {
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

        // ============================================
        // ЗАКРЫТИЕ ПО ESCAPE
        // ============================================
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                window.closeCallModal();
                window.closeBuyModal();
                window.closeRequisitesModal();
            }
        });
    }

    // ============================================
    // 7. ЗАПУСК
    // ============================================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadAllComponents);
    } else {
        loadAllComponents();
    }

    window.loadComponents = loadAllComponents;
    window.initComponentHandlers = initComponentHandlers;
    window.copyPhoneNumber = copyPhoneNumber;
    window.showCopyToast = showCopyToast;

})();