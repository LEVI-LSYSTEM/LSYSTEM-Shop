// Локальный каталог для GitHub Pages и автономного демо.
// Замените демонстрационные позиции на актуальные данные перед публикацией.
(function () {
    'use strict';

    window.LSYSTEM_DEMO_DATA = {
        categories: [
            { id: 1, name: 'Портативная акустика', icon: 'speaker' },
            { id: 2, name: 'Студийный звук', icon: 'studio' },
            { id: 3, name: 'Домашние системы', icon: 'home' }
        ],
        subcategories: [
            { id: 11, category_id: 1, name: 'Bluetooth-колонки' },
            { id: 12, category_id: 1, name: 'Уличные системы' },
            { id: 21, category_id: 2, name: 'Мониторы' },
            { id: 22, category_id: 2, name: 'Наушники' },
            { id: 31, category_id: 3, name: 'Саундбары' },
            { id: 32, category_id: 3, name: 'Ресиверы' }
        ],
        products: [
            {
                id: 1001, category_id: 1, subcategory_id: 11, title: 'LS Boom 40', brand: 'LSYSTEM', model: 'Boom 40',
                price: 12990, description: 'Компактная колонка с мощным и чистым звучанием.', full_description: 'Универсальная Bluetooth-колонка для дома и поездок. До 18 часов автономной работы, защита от брызг и насыщенный бас.',
                image: 'speaker', gallery: ['speaker', 'speaker', 'speaker'], is_new: true, in_stock: true,
                specs: { 'Мощность': '40 Вт', 'Автономность': 'до 18 часов', 'Защита': 'IPX5' },
                features: ['Bluetooth 5.3', 'Быстрая зарядка USB-C', 'Стереопара']
            },
            {
                id: 1002, category_id: 2, subcategory_id: 21, title: 'LS Monitor 5', brand: 'LSYSTEM', model: 'Monitor 5',
                price: 24990, description: 'Студийный монитор с детальной и ровной подачей.', full_description: 'Активный ближнепольный монитор для домашней студии и точного контроля микса. Продуманная настройка для небольших помещений.',
                image: 'speaker', gallery: ['speaker', 'speaker'], is_new: false, in_stock: true,
                specs: { 'Мощность': '80 Вт', 'Частотный диапазон': '45 Гц – 20 кГц', 'Входы': 'XLR, TRS, RCA' },
                features: ['Активная двухполосная система', 'Настройка низких частот', 'Корпус с низким резонансом']
            },
            {
                id: 1003, category_id: 3, subcategory_id: 31, title: 'LS Cinema Bar', brand: 'LSYSTEM', model: 'Cinema Bar',
                price: 31990, description: 'Объёмный звук для фильмов, игр и музыки.', full_description: 'Тонкий саундбар с беспроводным сабвуфером и простым подключением к телевизору. Несколько режимов звучания для разного контента.',
                image: 'speaker', gallery: ['speaker', 'speaker'], is_new: true, in_stock: true,
                specs: { 'Мощность': '200 Вт', 'Подключение': 'HDMI ARC, Bluetooth, Optical', 'Каналы': '2.1' },
                features: ['Ночной режим', 'Беспроводной сабвуфер', 'Настройка одним касанием']
            },
            {
                id: 1004, category_id: 1, subcategory_id: 12, title: 'LS Trail 80', brand: 'LSYSTEM', model: 'Trail 80',
                price: 18990, description: 'Надёжная акустика для путешествий и отдыха.', full_description: 'Портативная система с усиленным корпусом для выездов на природу. Удобная ручка и запас громкости для открытого пространства.',
                image: 'speaker', gallery: ['speaker', 'speaker'], is_new: false, in_stock: true,
                specs: { 'Мощность': '80 Вт', 'Автономность': 'до 12 часов', 'Защита': 'IP67' },
                features: ['Защита от воды и пыли', 'Режим внешнего аккумулятора', 'Беспроводное соединение']
            },
            {
                id: 1005, category_id: 2, subcategory_id: 22, title: 'LS Studio Headphones', brand: 'LSYSTEM', model: 'Studio HP',
                price: 9990, description: 'Комфортные наушники для долгих рабочих сессий.', full_description: 'Закрытые мониторные наушники с нейтральным характером звучания. Съёмный кабель и мягкие амбушюры подходят для ежедневной работы.',
                image: 'studio', gallery: ['headphones', 'headphones'], is_new: false, in_stock: true,
                specs: { 'Тип': 'Закрытые', 'Сопротивление': '32 Ом', 'Подключение': '3,5 мм' },
                features: ['Съёмный кабель', 'Складная конструкция', 'Сменные амбушюры']
            },
            {
                id: 1006, category_id: 3, subcategory_id: 32, title: 'LS Receiver 7', brand: 'LSYSTEM', model: 'Receiver 7',
                price: 54990, description: 'Центр домашней аудиосистемы с поддержкой 4K.', full_description: 'Многоканальный AV-ресивер для домашнего кинотеатра. Гибкая конфигурация входов и автоматическая калибровка под комнату.',
                image: 'speaker', gallery: ['speaker', 'speaker'], is_new: true, in_stock: true,
                specs: { 'Каналы': '7.2', 'Мощность': '100 Вт на канал', 'Видео': '4K HDR' },
                features: ['Автокалибровка комнаты', 'Поддержка eARC', 'Беспроводная музыка']
            },
            {
                id: 1007, category_id: 1, subcategory_id: 11, title: 'LS Mini One', brand: 'LSYSTEM', model: 'Mini One',
                price: 5990, description: 'Небольшая колонка для повседневных поездок.', full_description: 'Лёгкая Bluetooth-колонка для прогулок, кухни и рабочего стола. Быстро подключается к смартфону и помещается в небольшой рюкзак.',
                image: 'speaker', gallery: ['speaker', 'speaker'], is_new: false, in_stock: true,
                specs: { 'Мощность': '15 Вт', 'Автономность': 'до 10 часов', 'Вес': '420 г' },
                features: ['Bluetooth 5.2', 'Компактный размер', 'Зарядка USB-C']
            },
            {
                id: 1008, category_id: 2, subcategory_id: 21, title: 'LS Monitor 8', brand: 'LSYSTEM', model: 'Monitor 8',
                price: 38990, description: 'Больше динамики для просторной студии.', full_description: 'Активный монитор с увеличенным низкочастотным динамиком. Подходит для контроля баса и работы в помещениях среднего размера.',
                image: 'speaker', gallery: ['speaker', 'speaker'], is_new: false, in_stock: true,
                specs: { 'Мощность': '120 Вт', 'Частотный диапазон': '38 Гц – 20 кГц', 'Входы': 'XLR, TRS' },
                features: ['Низкочастотный динамик 8 дюймов', 'Акустическая настройка', 'Балансные входы']
            },
            {
                id: 1009, category_id: 3, subcategory_id: 31, title: 'LS Cinema Compact', brand: 'LSYSTEM', model: 'Cinema Compact',
                price: 15990, description: 'Простое обновление звука телевизора.', full_description: 'Компактный саундбар для небольших комнат. Подключается по HDMI ARC или Bluetooth и занимает минимум места под телевизором.',
                image: 'speaker', gallery: ['speaker', 'speaker'], is_new: false, in_stock: true,
                specs: { 'Мощность': '100 Вт', 'Каналы': '2.0', 'Подключение': 'HDMI ARC, Bluetooth' },
                features: ['Режим диалога', 'Быстрое подключение', 'Настенный монтаж']
            }
        ],
        partners: [
            { id: 'demo-audio', name: 'Audio Market', icon: 'headphones', priority: 1 },
            { id: 'demo-sound', name: 'Sound Space', icon: 'speaker', priority: 2 },
            { id: 'demo-tech', name: 'Tech Store', icon: 'store', priority: 3 }
        ],
        faq: [
            { question: 'Как выбрать акустику?', answer: 'Учитывайте размер помещения, сценарий использования и нужные подключения.' },
            { question: 'Можно ли послушать товар?', answer: 'В демо-версии контакты и наличие приведены для примера.' }
        ]
    };
})();
