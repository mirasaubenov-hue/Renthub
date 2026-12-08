// Тілдерді ауыстыруға арналған объект (11-апта толықтырылған нұсқасы)
const i18n = {
    currentLang: localStorage.getItem('renthub_lang') || 'kk',
    
    translations: {
        kk: {
            pageTitle: "RentHub — Пәтер жалдау",
            propPageTitle: "Пәтерлер — RentHub",
            propDetailPageTitle: "Пәтер туралы — RentHub",
            navHome: "Басты бет",
            navProperties: "Пәтерлер",
            navMyProperties: "Менің пәтерлерім",
            navMessages: "💬 Хабарламалар",
            navAbout: "Біз туралы",
            navLogin: "Кіру",
            heroTitle: "Өзіңізге лайықты\nүйді оңай табыңыз",
            heroSubtitle: "Қазақстан бойынша пәтерлерді жалға алыңыз немесе өз үйіңізді жалға беріңіз.",
            
            // Фильтрлер мен properties.html бетіне арналған кілттер
            allPropsTitle: "Барлық пәтерлер",
            allPropsSubtitle: "Өзіңізге қолайлы пәтерді таңдаңыз",
            lblCity: "Қала",
            optAllCities: "Барлық қалалар",
            optAlmaty: "Алматы",
            optAstana: "Астана",
            optShymkent: "Шымкент",
            optKaraganda: "Қарағанды",
            filterMinPrice: "Баға минимум",
            filterMaxPrice: "Баға максимум",
            lblRooms: "Бөлме саны",
            optAllRooms: "Барлығы",
            opt1Room: "1 бөлме",
            opt2Rooms: "2 бөлме",
            opt3Rooms: "3 бөлме",
            opt4Rooms: "4 бөлме",
            filterMinArea: "Аудан мин.",
            filterMaxArea: "Аудан макс.",
            filterFurnished: "Жиһаз",
            filterPets: "Жануарлар",
            filterParking: "Паркинг",
            filterWifi: "Wi-Fi",
            filterBalcony: "Балкон",
            optAll: "Барлығы",
            optYes: "Бар",
            optNo: "Жоқ",
            optAllowed: "Болады",
            optNotAllowed: "Болмайды",
            btnSearch: "Іздеу",
            btnReset: "Тазалау",
            resultCountText: "Пәтерлер: 0",
            sortNewest: "Жаңалары",
            sortPriceLow: "Бағасы төменнен",
            sortPriceHigh: "Бағасы жоғарыдан",
            sortAreaHigh: "Ауданы үлкеннен",
            sortAreaLow: "Ауданы кішіден",

            recentTitle: "Соңғы пәтерлер",
            recentSubtitle: "Жаңа жарияланған ұсыныстар",
            viewAll: "Барлығын көру →",
            badgeNew: "Жаңа",
            perMonth: "/ ай",
            footerText: "Пәтерді оңай табыңыз. Үйіңізді оңай жалға беріңіз.",
            
            // 11-апта: Өтінім және статус атаулары
            applyModalTitle: "Пәтерге өтінім беру",
            lblEmployment: "Жұмыс орны / Қызметі:",
            lblIncome: "Айлық табысы ($ / ₸):",
            lblMoveInDate: "Көшіп кіру күні:",
            lblNumTenants: "Тұрушылар саны:",
            lblPets: "Жануарлар туралы:",
            lblMessage: "Үй иесіне хабарлама:",
            lblDocsUpload: "Құжаттарды жүктеу",
            lblDocId: "Жеке куәлік / Төлқұжат (ID):",
            lblDocIncome: "Табысты растау құжаты:",
            lblDocAgreement: "Жалға алу шарты (Міндетті емес):",
            lblDocOther: "Басқа құжаттар:",
            btnSubmitApp: "Өтінімді жіберу",
            btnApplyApartment: "Пәтерге өтінім беру",
            
            statusSubmitted: "Жіберілді",
            statusUnderReview: "Қаралуда",
            statusApproved: "Мақұлданды",
            statusRejected: "Қабылданбады",
            statusCancelled: "Бас тартылды"
        },
        ru: {
            pageTitle: "RentHub — Аренда квартир",
            propPageTitle: "Квартиры — RentHub",
            propDetailPageTitle: "О квартире — RentHub",
            navHome: "Главная",
            navProperties: "Квартиры",
            navMyProperties: "Мои квартиры",
            navMessages: "💬 Сообщения",
            navAbout: "О нас",
            navLogin: "Войти",
            heroTitle: "Найдите подходящий\nдом легко",
            heroSubtitle: "Арендуйте квартиры по всему Казахстану или сдавайте свое жилье.",
            
            // Фильтрлер мен properties.html бетіне арналған кілттер
            allPropsTitle: "Все квартиры",
            allPropsSubtitle: "Выберите подходящую квартиру",
            lblCity: "Город",
            optAllCities: "Все города",
            optAlmaty: "Алматы",
            optAstana: "Астана",
            optShymkent: "Шымкент",
            optKaraganda: "Караганда",
            filterMinPrice: "Цена минимум",
            filterMaxPrice: "Цена максимум",
            lblRooms: "Количество комнат",
            optAllRooms: "Все",
            opt1Room: "1 комната",
            opt2Rooms: "2 комнаты",
            opt3Rooms: "3 комнаты",
            opt4Rooms: "4 комнаты",
            filterMinArea: "Площадь мин.",
            filterMaxArea: "Площадь макс.",
            filterFurnished: "Мебель",
            filterPets: "Животные",
            filterParking: "Парковка",
            filterWifi: "Wi-Fi",
            filterBalcony: "Балкон",
            optAll: "Все",
            optYes: "Есть",
            optNo: "Нет",
            optAllowed: "Разрешено",
            optNotAllowed: "Запрещено",
            btnSearch: "Поиск",
            btnReset: "Сбросить",
            resultCountText: "Квартир: 0",
            sortNewest: "Новые",
            sortPriceLow: "Цена по возрастанию",
            sortPriceHigh: "Цена по убыванию",
            sortAreaHigh: "Площадь по убыванию",
            sortAreaLow: "Площадь по возрастанию",

            recentTitle: "Последние квартиры",
            recentSubtitle: "Недавно опубликованные предложения",
            viewAll: "Смотреть все →",
            badgeNew: "Новое",
            perMonth: "/ мес",
            footerText: "Легко находите квартиры. Легко сдавайте свое жилье.",
            
            // 11-апта: Өтінім және статус атаулары
            applyModalTitle: "Подать заявку на квартиру",
            lblEmployment: "Место работы / Должность:",
            lblIncome: "Месячный доход ($ / ₸):",
            lblMoveInDate: "Дата заезда:",
            lblNumTenants: "Количество жильцов:",
            lblPets: "Информация о домашних животных:",
            lblMessage: "Сообщение арендодателю:",
            lblDocsUpload: "Загрузка документов",
            lblDocId: "Удостоверение / Паспорт (ID):",
            lblDocIncome: "Подтверждение дохода:",
            lblDocAgreement: "Договор аренды (Необязательно):",
            lblDocOther: "Другие документы:",
            btnSubmitApp: "Отправить заявку",
            btnApplyApartment: "Подать заявку на квартиру",
            
            statusSubmitted: "Отправлено",
            statusUnderReview: "На рассмотрении",
            statusApproved: "Одобрено",
            statusRejected: "Отклонено",
            statusCancelled: "Отменено"
        },
        en: {
            pageTitle: "RentHub — Apartment Rental",
            propPageTitle: "Properties — RentHub",
            propDetailPageTitle: "Property Detail — RentHub",
            navHome: "Home",
            navProperties: "Properties",
            navMyProperties: "My Properties",
            navMessages: "💬 Messages",
            navAbout: "About Us",
            navLogin: "Sign In",
            heroTitle: "Find your perfect\nhome easily",
            heroSubtitle: "Rent apartments across Kazakhstan or list your own property.",
            
            // Filters and properties page keys
            allPropsTitle: "All Properties",
            allPropsSubtitle: "Choose a property that suits you",
            lblCity: "City",
            optAllCities: "All cities",
            optAlmaty: "Almaty",
            optAstana: "Astana",
            optShymkent: "Shymkent",
            optKaraganda: "Karaganda",
            filterMinPrice: "Min price",
            filterMaxPrice: "Max price",
            lblRooms: "Rooms",
            optAllRooms: "All",
            opt1Room: "1 room",
            opt2Rooms: "2 rooms",
            opt3Rooms: "3 rooms",
            opt4Rooms: "4 rooms",
            filterMinArea: "Min area",
            filterMaxArea: "Max area",
            filterFurnished: "Furnished",
            filterPets: "Pets",
            filterParking: "Parking",
            filterWifi: "Wi-Fi",
            filterBalcony: "Balcony",
            optAll: "All",
            optYes: "Yes",
            optNo: "No",
            optAllowed: "Allowed",
            optNotAllowed: "Not allowed",
            btnSearch: "Search",
            btnReset: "Reset",
            resultCountText: "Properties: 0",
            sortNewest: "Newest",
            sortPriceLow: "Price: Low to High",
            sortPriceHigh: "Price: High to Low",
            sortAreaHigh: "Area: High to Low",
            sortAreaLow: "Area: Low to High",

            recentTitle: "Recent Properties",
            recentSubtitle: "Newly published offers",
            viewAll: "View all →",
            badgeNew: "New",
            perMonth: "/ month",
            footerText: "Find apartments easily. Rent out your home effortlessly.",
            
            // 11-апта: Өтінім және статус атаулары
            applyModalTitle: "Apply for Apartment",
            lblEmployment: "Employment Status:",
            lblIncome: "Monthly Income ($ / ₸):",
            lblMoveInDate: "Move-in Date:",
            lblNumTenants: "Number of Tenants:",
            lblPets: "Pets Info:",
            lblMessage: "Message to Landlord:",
            lblDocsUpload: "Documents Upload",
            lblDocId: "ID / Passport:",
            lblDocIncome: "Income Proof:",
            lblDocAgreement: "Rental Agreement (Optional):",
            lblDocOther: "Other Documents:",
            btnSubmitApp: "Submit Application",
            btnApplyApartment: "Apply for Apartment",
            
            statusSubmitted: "Submitted",
            statusUnderReview: "Under review",
            statusApproved: "Approved",
            statusRejected: "Rejected",
            statusCancelled: "Cancelled"
        }
    },

    applyLanguage(lang) {
        this.currentLang = lang;
        localStorage.setItem('renthub_lang', lang);
        
        const elements = document.querySelectorAll('[data-i18n]');
        elements.forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (this.translations[lang] && this.translations[lang][key]) {
                if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                    el.placeholder = this.translations[lang][key];
                } else {
                    el.textContent = this.translations[lang][key];
                }
            }
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('rentkz-lang-select');
    if (select) {
        select.value = i18n.currentLang;
    }
    i18n.applyLanguage(i18n.currentLang);
});