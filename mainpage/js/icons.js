// Общий вывод SVG-иконок из локального спрайта.
(function (window) {
    'use strict';

    const allowedIcons = new Set([
        'speaker', 'studio', 'home', 'headphones', 'store', 'search', 'lock', 'mail',
        'logout', 'cart', 'package', 'inbox', 'fire', 'clock', 'clipboard', 'check',
        'info', 'trash', 'plus', 'star', 'sparkles', 'music', 'link', 'phone', 'user',
        'building', 'message', 'file', 'truck', 'calendar', 'wallet', 'refresh', 'camera',
        'guitar', 'stadium', 'video', 'pin', 'send', 'alert', 'copy', 'close'
    ]);

    window.LSYSTEM_ICON = function (name, className = 'icon-svg') {
        const iconName = allowedIcons.has(name) ? name : 'info';
        return `<svg class="${className}" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="../assets/icons.svg#icon-${iconName}"></use></svg>`;
    };
})(window);
