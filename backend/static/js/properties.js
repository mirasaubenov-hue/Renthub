"use strict";

// ============================================
// RentHub — Пәтерлер беті
// Сүзгі, сұрыптау, таңдаулылар, карта, Flask API & Saved Searches
// ============================================

// 1. Аудандардың координаталары
const districtCoordinates = {
    "Бостандық": [43.2220, 76.9000],
    "Медеу": [43.2500, 76.9600],
    "Алмалы": [43.2550, 76.8950],
    "Самал": [43.2350, 76.9450],

    "Есіл": [51.1280, 71.4300],
    "Сарыарқа": [51.1700, 71.4100],
    "Нұра": [51.1050, 71.4700],
    "Алматы ауданы": [51.1450, 71.4750],

    "Қаратау": [42.3600, 69.6000],
    "Әл-Фараби": [42.3150, 69.5900],

    "Қазыбек би": [49.8050, 73.0850],
    "Майқұдық": [49.8350, 73.1150]
};

// 2. Қалалардың координаталары
const cityCoordinates = {
    "Алматы": [43.2380, 76.9450],
    "Астана": [51.1694, 71.4491],
    "Шымкент": [42.3417, 69.5901],
    "Қарағанды": [49.8060, 73.0850]
};

document.addEventListener("DOMContentLoaded", async function () {

    // ============================================
    // 3. HTML элементтері
    // ============================================

    const propertyList = document.getElementById("propertyList");
    const resultCount = document.getElementById("resultCount");
    const pagination = document.getElementById("pagination");

    const cityFilter = document.getElementById("cityFilter");
    const minPrice = document.getElementById("minPrice");
    const maxPrice = document.getElementById("maxPrice");
    const roomsFilter = document.getElementById("roomsFilter");
    const minArea = document.getElementById("minArea");
    const maxArea = document.getElementById("maxArea");

    const furnishedFilter = document.getElementById("furnishedFilter");
    const petsFilter = document.getElementById("petsFilter");
    const parkingFilter = document.getElementById("parkingFilter");
    const wifiFilter = document.getElementById("wifiFilter");
    const balconyFilter = document.getElementById("balconyFilter");

    const searchButton = document.getElementById("searchButton");
    const saveSearchButton = document.getElementById("saveSearchButton"); // Іздеуді сақтау батырмасы
    const resetButton = document.getElementById("resetButton");
    const sortSelect = document.getElementById("sortSelect");

    // ============================================
    // 4. Бастапқы айнымалылар
    // ============================================

    let allProperties = [];
    let filteredProperties = [];
    let currentPage = 1;

    const propertiesPerPage = 6;

    let map = null;
    let markerLayer = null;

    // ============================================
    // 5. Көмекші функциялар
    // ============================================

    function getNumber(value) {
        const number = Number(value);
        return Number.isFinite(number) ? number : 0;
    }

    function normalizeBoolean(value) {
        return (
            value === true ||
            value === 1 ||
            value === "1" ||
            value === "true" ||
            value === "yes"
        );
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (char) {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[char];
        });
    }

    function formatPrice(price) {
        return getNumber(price).toLocaleString("ru-RU") + " ₸";
    }

    function getFavoriteKey(id) {
        return "favoriteProperty_" + id;
    }

    function isFavorite(id) {
        try {
            return localStorage.getItem(getFavoriteKey(id)) === "true";
        } catch (error) {
            return false;
        }
    }

    function setFavorite(id, value) {
        try {
            localStorage.setItem(
                getFavoriteKey(id),
                String(value)
            );
        } catch (error) {
            console.warn("Таңдаулыларды сақтау мүмкін болмады:", error);
        }
    }

    function getPropertyImage(property) {
        const image = String(property.image || "").trim();

        if (!image) {
            return "";
        }

        if (/^https?:\/\//i.test(image)) {
            return image;
        }

        if (
            /^(javascript|data|vbscript):/i.test(image) ||
            image.startsWith("//")
        ) {
            return "";
        }

        return image;
    }

    function propertyImageHTML(property) {
        const image = getPropertyImage(property);

        if (!image) {
            return `
                <div class="property-image-placeholder">
                    🏠 Пәтер суреті
                </div>
            `;
        }

        return `
            <img
                class="property-image"
                src="${escapeHTML(image)}"
                alt="${escapeHTML(property.title || "Пәтер")}"
                loading="lazy"
            >
        `;
    }

    // ============================================
    // 6. Картаны іске қосу
    // ============================================

    function initializeMap() {
        const mapElement = document.getElementById("map");

        if (!mapElement) {
            console.warn("HTML ішінде id='map' картасы жоқ.");
            return;
        }

        if (typeof L === "undefined") {
            console.error("Leaflet кітапханасы жүктелмеді.");
            return;
        }

        try {
            map = L.map(mapElement).setView([48.0, 67.0], 5);

            L.tileLayer(
                "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
                {
                    attribution: "Tiles © Esri",
                    maxZoom: 19
                }
            ).addTo(map);

            markerLayer = L.layerGroup().addTo(map);

            setTimeout(function () {
                if (map) {
                    map.invalidateSize();
                }
            }, 200);

        } catch (error) {
            console.error("Картаны іске қосу қатесі:", error);
        }
    }

    // ============================================
    // 7. Картаға пәтер маркерлерін қосу
    // ============================================

    function updateMapMarkers(properties) {
        if (!map || !markerLayer || typeof L === "undefined") {
            return;
        }

        markerLayer.clearLayers();

        properties.forEach(function (property) {
            const district = String(property.district || "").trim();
            const city = String(property.city || "").trim();

            let coordinates = districtCoordinates[district];

            if (!coordinates) {
                coordinates = cityCoordinates[city];
            }

            if (!coordinates) {
                return;
            }

            const marker = L.marker(coordinates);

            const popupContent = `
                <div>
                    <strong>${escapeHTML(property.title || "Пәтер")}</strong>
                    <br>
                    ${escapeHTML(city)}
                    ${district ? ", " + escapeHTML(district) : ""}
                    <br>
                    <strong>${formatPrice(property.price)} / ай</strong>
                    <br>
                    <a href="property.html?id=${encodeURIComponent(property.id)}">
                        Пәтерді көру
                    </a>
                </div>
            `;

            marker.bindPopup(popupContent);
            marker.addTo(markerLayer);
        });
    }

    // ============================================
    // 8. Flask API-ден пәтерлерді жүктеу
    // ============================================

    async function loadProperties() {
        if (propertyList) {
            propertyList.innerHTML = "<p>Пәтерлер жүктелуде...</p>";
        }

        try {
            const response = await fetch(
                "http://127.0.0.1:5000/api/properties"
            );

            if (!response.ok) {
                throw new Error("Сервер қатесі: HTTP " + response.status);
            }

            const data = await response.json();

            if (!Array.isArray(data)) {
                throw new Error("API пәтерлер тізімін қайтармады.");
            }

            allProperties = data.map(function (item) {
                return {
                    id: item.id,
                    title: item.title || "Пәтер жалға беріледі",
                    city: item.city || "",
                    district: item.district || "",
                    price: getNumber(item.price),
                    rooms: getNumber(item.rooms),
                    area: getNumber(item.area),
                    image: item.image || "",
                    furnished: normalizeBoolean(item.furnished),
                    pets: normalizeBoolean(item.pets),
                    parking: normalizeBoolean(item.parking),
                    wifi: normalizeBoolean(item.wifi),
                    balcony: normalizeBoolean(item.balcony)
                };
            });

            applyURLParameters();
            applyFilters();

        } catch (error) {
            console.error("Пәтерлерді жүктеу қатесі:", error);

            if (propertyList) {
                propertyList.innerHTML = `
                    <div class="error-message">
                        <h3>Пәтерлерді жүктеу мүмкін болмады</h3>
                        <p>Flask серверінің жұмыс істеп тұрғанын тексер.</p>
                        <button type="button" id="retryButton">Қайта жүктеу</button>
                    </div>
                `;

                const retryButton = document.getElementById("retryButton");
                if (retryButton) {
                    retryButton.addEventListener("click", loadProperties);
                }
            }
        }
    }

    // ============================================
    // 9. URL арқылы сүзгілерді қабылдау
    // ============================================

    function applyURLParameters() {
        const params = new URLSearchParams(window.location.search);

        const fields = [
            ["city", cityFilter],
            ["minPrice", minPrice],
            ["maxPrice", maxPrice],
            ["rooms", roomsFilter],
            ["minArea", minArea],
            ["maxArea", maxArea],
            ["furnished", furnishedFilter],
            ["pets", petsFilter],
            ["parking", parkingFilter],
            ["wifi", wifiFilter],
            ["balcony", balconyFilter]
        ];

        fields.forEach(function (entry) {
            const parameterName = entry[0];
            const element = entry[1];
            const value = params.get(parameterName);

            if (element && value !== null) {
                element.value = value;
            }
        });
    }

    // ============================================
    // 10. Пәтерлерді сүзгілеу
    // ============================================

    function applyFilters() {
        filteredProperties = allProperties.filter(
            function (property) {

                if (
                    cityFilter &&
                    cityFilter.value &&
                    property.city !== cityFilter.value
                ) {
                    return false;
                }

                if (
                    minPrice &&
                    minPrice.value !== "" &&
                    property.price < getNumber(minPrice.value)
                ) {
                    return false;
                }

                if (
                    maxPrice &&
                    maxPrice.value !== "" &&
                    property.price > getNumber(maxPrice.value)
                ) {
                    return false;
                }

                if (
                    roomsFilter &&
                    roomsFilter.value !== "" &&
                    property.rooms !== getNumber(roomsFilter.value)
                ) {
                    return false;
                }

                if (
                    minArea &&
                    minArea.value !== "" &&
                    property.area < getNumber(minArea.value)
                ) {
                    return false;
                }

                if (
                    maxArea &&
                    maxArea.value !== "" &&
                    property.area > getNumber(maxArea.value)
                ) {
                    return false;
                }

                const booleanFilters = [
                    [furnishedFilter, "furnished"],
                    [petsFilter, "pets"],
                    [parkingFilter, "parking"],
                    [wifiFilter, "wifi"],
                    [balconyFilter, "balcony"]
                ];

                for (const entry of booleanFilters) {
                    const element = entry[0];
                    const key = entry[1];

                    if (
                        element &&
                        element.value !== "" &&
                        normalizeBoolean(element.value) !== property[key]
                    ) {
                        return false;
                    }
                }

                return true;
            }
        );

        applySorting();
        currentPage = 1;
        renderProperties();
    }

    // ============================================
    // 11. Сұрыптау
    // ============================================

    function applySorting() {
        const sortValue = sortSelect ? sortSelect.value : "";

        switch (sortValue) {
            case "price-low":
                filteredProperties.sort((a, b) => a.price - b.price);
                break;
            case "price-high":
                filteredProperties.sort((a, b) => b.price - a.price);
                break;
            case "area-high":
                filteredProperties.sort((a, b) => b.area - a.area);
                break;
            case "area-low":
                filteredProperties.sort((a, b) => a.area - b.area);
                break;
            default:
                filteredProperties.sort((a, b) => getNumber(b.id) - getNumber(a.id));
        }
    }

    // ============================================
    // 12. Пәтер карточкасын жасау
    // ============================================

    function createPropertyCard(property) {
        const favorite = isFavorite(property.id);

        return `
            <article class="property-card">
                ${propertyImageHTML(property)}

                <div class="property-card-content">
                    <h3>${escapeHTML(property.title)}</h3>

                    <p class="property-location">
                        📍 ${escapeHTML(property.city)}
                        ${property.district ? ", " + escapeHTML(property.district) : ""}
                    </p>

                    <p class="property-price">
                        ${formatPrice(property.price)} / ай
                    </p>

                    <div class="property-features">
                        <span>🛏️ ${property.rooms} бөлме</span>
                        <span>📐 ${property.area} м²</span>
                    </div>

                    <div class="property-amenities">
                        ${property.furnished ? "<span>Жиһаз</span>" : ""}
                        ${property.pets ? "<span>Жануарларға болады</span>" : ""}
                        ${property.parking ? "<span>Тұрақ</span>" : ""}
                        ${property.wifi ? "<span>Wi-Fi</span>" : ""}
                        ${property.balcony ? "<span>Балкон</span>" : ""}
                    </div>

                    <div class="property-actions">
                        <a
                            class="details-button"
                            href="property.html?id=${encodeURIComponent(property.id)}"
                        >
                            Толығырақ
                        </a>

                        <button
                            type="button"
                            class="favorite-button"
                            data-favorite-id="${escapeHTML(property.id)}"
                            aria-label="Таңдаулыларға қосу"
                            aria-pressed="${favorite}"
                        >
                            ${favorite ? "♥" : "♡"}
                        </button>
                    </div>
                </div>
            </article>
        `;
    }

    // ============================================
    // 13. Пәтерлерді экранға шығару
    // ============================================

    function renderProperties() {
        if (!propertyList) return;

        const totalProperties = filteredProperties.length;
        const totalPages = Math.ceil(totalProperties / propertiesPerPage);

        if (totalPages === 0) {
            currentPage = 1;
        } else if (currentPage > totalPages) {
            currentPage = totalPages;
        }

        const startIndex = (currentPage - 1) * propertiesPerPage;
        const currentProperties = filteredProperties.slice(startIndex, startIndex + propertiesPerPage);

        if (totalProperties === 0) {
            propertyList.innerHTML = `
                <div class="empty-state">
                    <h3>Пәтерлер табылмады</h3>
                    <p>Сүзгілерді өзгертіп немесе тазалап көр.</p>
                </div>
            `;
        } else {
            propertyList.innerHTML = currentProperties.map(createPropertyCard).join("");
        }

        if (resultCount) {
            resultCount.textContent = "Табылған пәтерлер саны: " + totalProperties;
        }

        renderPagination(totalPages);
        updateMapMarkers(filteredProperties);
    }

    // ============================================
    // 14. Беттерге бөлу
    // ============================================

    function renderPagination(totalPages) {
        if (!pagination) return;

        if (totalPages <= 1) {
            pagination.innerHTML = "";
            return;
        }

        let html = `
            <button type="button" data-page="${currentPage - 1}" ${currentPage === 1 ? "disabled" : ""}>
                Алдыңғы
            </button>
        `;

        for (let page = 1; page <= totalPages; page++) {
            html += `
                <button type="button" data-page="${page}" ${page === currentPage ? 'aria-current="page"' : ""}>
                    ${page}
                </button>
            `;
        }

        html += `
            <button type="button" data-page="${currentPage + 1}" ${currentPage === totalPages ? "disabled" : ""}>
                Келесі
            </button>
        `;

        pagination.innerHTML = html;
    }

    // ============================================
    // 15. Іздеу және Іздеуді сақтау (Saved Searches) функциялары
    // ============================================

    if (searchButton) {
        searchButton.addEventListener("click", function () {
            applyFilters();
        });
    }

    // 💾 Saved Searches: Ағымдағы таңдалған фильтрлерді сақтау
    window.saveCurrentSearch = function() {
        const city = cityFilter ? cityFilter.value : "";
        const minP = minPrice ? minPrice.value : "";
        const maxP = maxPrice ? maxPrice.value : "";
        const rooms = roomsFilter ? roomsFilter.value : "";

        let savedSearches = JSON.parse(localStorage.getItem("renthub_saved_searches")) || [];

        const searchTitle = `${city || "Барлық қалалар"}, ${rooms ? rooms + " бөлме" : "Барлық бөлмелер"} (${minP || 0} - ${maxP || "∞"} ₸)`;

        const newSearch = {
            id: Date.now(),
            title: searchTitle,
            city: city,
            minPrice: minP,
            maxPrice: maxP,
            rooms: rooms
        };

        savedSearches.push(newSearch);
        localStorage.setItem("renthub_saved_searches", JSON.stringify(savedSearches));
        alert("Іздеу баптаулары сәтті сақталды! Оны 'Менің пәтерлерім' бетінен көре аласыз.");
    };

    // ============================================
    // 16. Сүзгілерді тазарту
    // ============================================

    if (resetButton) {
        resetButton.addEventListener("click", function () {
            const filters = [
                cityFilter, minPrice, maxPrice, roomsFilter,
                minArea, maxArea, furnishedFilter, petsFilter,
                parkingFilter, wifiFilter, balconyFilter
            ];

            filters.forEach(function (element) {
                if (element) element.value = "";
            });

            if (sortSelect) sortSelect.value = "";

            currentPage = 1;
            applyFilters();
        });
    }

    // ============================================
    // 17. Сұрыптау өзгергенде
    // ============================================

    if (sortSelect) {
        sortSelect.addEventListener("change", function () {
            applySorting();
            currentPage = 1;
            renderProperties();
        });
    }

    // ============================================
    // 18. Беттер арасында ауысу
    // ============================================

    if (pagination) {
        pagination.addEventListener("click", function (event) {
            const button = event.target.closest("[data-page]");
            if (!button || button.disabled) return;

            const nextPage = Number(button.dataset.page);
            const totalPages = Math.ceil(filteredProperties.length / propertiesPerPage);

            if (nextPage >= 1 && nextPage <= totalPages) {
                currentPage = nextPage;
                renderProperties();
                if (propertyList) {
                    propertyList.scrollIntoView({ behavior: "smooth", block: "start" });
                }
            }
        });
    }

    // ============================================
    // 19. Таңдаулылар батырмасы
    // ============================================

    if (propertyList) {
        propertyList.addEventListener("click", function (event) {
            const button = event.target.closest("[data-favorite-id]");
            if (!button) return;

            const id = button.dataset.favoriteId;
            const nextValue = !isFavorite(id);

            setFavorite(id, nextValue);

            button.textContent = nextValue ? "♥" : "♡";
            button.setAttribute("aria-pressed", String(nextValue));
        });
    }

    // ============================================
    // 20. Жобаны іске қосу
    // ============================================

    initializeMap();
    await loadProperties();

});