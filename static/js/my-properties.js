"use strict";

const API_URL = "http://127.0.0.1:5000/api/properties";

const propertyList = document.getElementById("propertyList");
const propertyForm = document.getElementById("propertyForm");
const formSection = document.getElementById("propertyFormSection");
const formTitle = document.getElementById("formTitle");
const message = document.getElementById("managementMessage");

let allProperties = [];

const statusNames = {
    Draft: "Жоба",
    Pending: "Тексерілуде",
    Active: "Белсенді",
    Paused: "Уақытша тоқтатылған",
    Rented: "Жалға берілген",
    Rejected: "Кабылданбаған",
    Archived: "Мұрағатталған"
};

function showMessage(text, isError = false) {
    if (!message) return;
    message.textContent = text;
    message.style.color = isError ? "#dc2626" : "#15803d";
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || `Сервер қатесі: ${response.status}`);
    }

    return data;
}

function formatPrice(price) {
    return Number(price).toLocaleString("kk-KZ", {
        maximumFractionDigits: 0
    }) + " ₸/ай";
}

function updateStatistics(properties) {
    const totalPropEl = document.getElementById("totalProperties");
    const activePropEl = document.getElementById("activeProperties");
    const totalViewsEl = document.getElementById("totalViews");

    if (totalPropEl) totalPropEl.textContent = properties.length;
    
    // Белсенді пәтерлерді дұрыс есептеу (Active немесе 2)
    if (activePropEl) {
        activePropEl.textContent = properties.filter(property => 
            property.status === "Active" || property.status === 2 || property.status === "2"
        ).length;
    }

    if (totalViewsEl) {
        totalViewsEl.textContent = properties.reduce(
            (total, property) => total + Number(property.views || 0),
            0
        );
    }
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

function renderProperties(properties) {
    if (!propertyList) return;
    propertyList.replaceChildren();

    if (properties.length === 0) {
        propertyList.appendChild(
            createElement(
                "div",
                "management-empty",
                "Пәтер табылмады. «Пәтер қосу» батырмасын басып көріңіз."
            )
        );
        return;
    }

    properties.forEach(property => {
        const card = createElement("article", "management-card");

        const image = document.createElement("img");
        image.src = property.image || "https://placehold.co/600x400?text=RentHub";
        image.alt = property.title || "Пәтер";
        image.loading = "lazy";

        image.addEventListener("error", () => {
            image.removeAttribute("src");
            image.alt = "Пәтер суреті қолжетімсіз";
        }, { once: true });

        const body = createElement("div", "management-card-body");
        const title = createElement("h3", "", property.title);
        const location = createElement(
            "p",
            "management-meta",
            `${property.city || ""}${property.district ? ", " + property.district : ""}`
        );

        const price = createElement(
            "p",
            "management-price",
            formatPrice(property.price)
        );

        const details = createElement(
            "p",
            "management-meta",
            `${property.rooms} бөлме · ${property.area} м²`
        );

        const status = createElement(
            "span",
            "status-badge",
            statusNames[property.status] || property.status || "Белгісіз"
        );

        const stats = createElement(
            "p",
            "management-meta",
            `Қаралымдар: ${Number(property.views || 0)}`
        );

        const actions = createElement("div", "management-actions");

        const editButton = createElement("button", "", "Өңдеу");
        editButton.type = "button";
        editButton.addEventListener("click", () => {
            openEditForm(property);
        });

        const statusButton = createElement(
            "button",
            "",
            property.status === "Active" ? "Тоқтату" : "Белсенді ету"
        );
        statusButton.type = "button";
        statusButton.addEventListener("click", () => {
            togglePropertyStatus(property);
        });

        const deleteButton = createElement(
            "button",
            "delete-button",
            "Өшіру"
        );
        deleteButton.type = "button";
        deleteButton.addEventListener("click", () => {
            deleteProperty(property);
        });

        actions.append(editButton, statusButton, deleteButton);
        body.append(title, location, price, details, status, stats, actions);
        card.append(image, body);

        propertyList.appendChild(card);
    });
}

function applyFilters() {
    const searchInput = document.getElementById("propertySearch");
    const statusSelect = document.getElementById("statusFilter");

    const search = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const status = statusSelect ? statusSelect.value : "";

    const filtered = allProperties.filter(property => {
        const matchesSearch =
            String(property.title || "").toLowerCase().includes(search) ||
            String(property.city || "").toLowerCase().includes(search) ||
            String(property.district || "").toLowerCase().includes(search);

        const matchesStatus = !status || property.status === status;

        return matchesSearch && matchesStatus;
    });

    renderProperties(filtered);
}

async function loadProperties() {
    if (!propertyList) return;
    propertyList.replaceChildren(
        createElement("div", "management-empty", "Пәтерлер жүктелуде...")
    );

    try {
        allProperties = await apiRequest(API_URL);

        if (!Array.isArray(allProperties)) {
            throw new Error("Серверден пәтерлер тізімі дұрыс келмеді.");
        }

        updateStatistics(allProperties);
        applyFilters();
        showMessage(`Пәтер саны: ${allProperties.length}`);
        
        // Бет жүктелгенде таңдаулылар мен іздеулерді де жаңарту
        renderFavorites();
        renderSavedSearches();
    } catch (error) {
        propertyList.replaceChildren(
            createElement(
                "div",
                "management-empty",
                "Пәтерлерді жүктеу мүмкін болмады. Flask серверін тексеріңіз."
            )
        );

        showMessage(error.message, true);
    }
}

function openNewForm() {
    if (!propertyForm || !formSection) return;
    propertyForm.reset();
    document.getElementById("propertyId").value = "";
    document.getElementById("status").value = "Draft";

    if (formTitle) formTitle.textContent = "Жаңа пәтер қосу";
    formSection.hidden = false;

    formSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function openEditForm(property) {
    if (!propertyForm || !formSection) return;
    propertyForm.reset();

    document.getElementById("propertyId").value = property.id;
    document.getElementById("title").value = property.title || "";
    document.getElementById("city").value = property.city || "";
    document.getElementById("district").value = property.district || "";
    document.getElementById("price").value = property.price;
    document.getElementById("rooms").value = property.rooms;
    document.getElementById("area").value = property.area;
    document.getElementById("image").value = property.image || "";
    document.getElementById("status").value = property.status || "Draft";

    document.getElementById("furnished").checked = Boolean(property.furnished);
    document.getElementById("pets").checked = Boolean(property.pets);
    document.getElementById("parking").checked = Boolean(property.parking);
    document.getElementById("wifi").checked = Boolean(property.wifi);
    document.getElementById("balcony").checked = Boolean(property.balcony);

    if (formTitle) formTitle.textContent = `Пәтерді өңдеу №${property.id}`;
    formSection.hidden = false;

    formSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function getFormData() {
    return {
        title: document.getElementById("title").value.trim(),
        city: document.getElementById("city").value.trim(),
        district: document.getElementById("district").value.trim() || null,
        price: Number(document.getElementById("price").value),
        rooms: Number(document.getElementById("rooms").value),
        area: Number(document.getElementById("area").value),
        image: document.getElementById("image").value.trim() || null,
        status: document.getElementById("status").value,
        furnished: document.getElementById("furnished").checked,
        pets: document.getElementById("pets").checked,
        parking: document.getElementById("parking").checked,
        wifi: document.getElementById("wifi").checked,
        balcony: document.getElementById("balcony").checked
    };
}

if (propertyForm) {
    propertyForm.addEventListener("submit", async event => {
        event.preventDefault();

        const propertyId = document.getElementById("propertyId").value;
        const propertyData = getFormData();

        if (
            !propertyData.title ||
            !propertyData.city ||
            propertyData.price <= 0 ||
            propertyData.rooms < 1 ||
            propertyData.area <= 0
        ) {
            showMessage("Барлық міндетті өрістерді дұрыс толтырыңыз.", true);
            return;
        }

        try {
            if (propertyId) {
                await apiRequest(`${API_URL}/${propertyId}`, {
                    method: "PUT",
                    body: JSON.stringify(propertyData)
                });

                showMessage("Пәтер ақпараты жаңартылды.");
            } else {
                await apiRequest(API_URL, {
                    method: "POST",
                    body: JSON.stringify(propertyData)
                });

                showMessage("Жаңа пәтер қосылды.");
            }

            if (formSection) formSection.hidden = true;
            propertyForm.reset();

            await loadProperties();
        } catch (error) {
            showMessage(error.message, true);
        }
    });
}

async function togglePropertyStatus(property) {
    const newStatus =
        property.status === "Active" ? "Paused" : "Active";

    try {
        await apiRequest(`${API_URL}/${property.id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status: newStatus })
        });

        showMessage("Пәтер күйі өзгертілді.");
        await loadProperties();
    } catch (error) {
        showMessage(error.message, true);
    }
}

async function deleteProperty(property) {
    const confirmed = confirm(
        `"${property.title}" пәтерін өшіргің келе ме?`
    );

    if (!confirmed) {
        return;
    }

    try {
        await apiRequest(`${API_URL}/${property.id}`, {
            method: "DELETE"
        });

        showMessage("Пәтер өшірілді.");
        await loadProperties();
    } catch (error) {
        showMessage(error.message, true);
    }
}

// ============================================
// FAVORITES ЖӘНЕ SAVED SEARCHES ЛОГИКАСЫ
// ============================================

function renderFavorites() {
    const container = document.getElementById('favoritesList');
    if (!container) return;

    let favoriteIds = [];

    // 1. LocalStorage ішіндегі "favoriteProperty_" кілттерін қарау
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("favoriteProperty_")) {
            const value = localStorage.getItem(key);
            if (value === "true" || value === true || value === "1") {
                const id = key.replace("favoriteProperty_", "");
                if (id && !favoriteIds.includes(id)) {
                    favoriteIds.push(id);
                }
            }
        }
    }

    // 2. Массив түріндегі "renthub_favorites" кілтін тексеру
    try {
        const arrayFavs = JSON.parse(localStorage.getItem("renthub_favorites"));
        if (Array.isArray(arrayFavs)) {
            arrayFavs.forEach(id => {
                if (id && !favoriteIds.includes(String(id))) {
                    favoriteIds.push(String(id));
                }
            });
        }
    } catch (e) {}

    if (favoriteIds.length === 0) {
        container.innerHTML = `<div class="management-empty">Таңдаулылар тізімі бос. Пәтерлер бетінде жүрекшені басып көріңіз.</div>`;
        return;
    }

    const favoriteProps = allProperties.filter(p => favoriteIds.includes(String(p.id)));

    if (favoriteProps.length === 0) {
        container.innerHTML = `<div class="management-empty">Таңдаулы пәтерлер табылмады.</div>`;
        return;
    }

    container.innerHTML = favoriteProps.map(p => `
        <article class="management-card">
            <img src="${p.image || 'https://placehold.co/600x400?text=RentHub'}" alt="${p.title || 'Пәтер'}" style="width:100%; height:190px; object-fit:cover;">
            <div class="management-card-body">
                <h3>${p.title || 'Пәтер'}</h3>
                <p class="management-meta">📍 ${p.city || ''}${p.district ? ", " + p.district : ""}</p>
                <p class="management-price">${formatPrice(p.price)}</p>
                <div class="management-actions">
                    <a href="property.html?id=${p.id}" class="details-button" style="padding: 8px 12px; background: #2563eb; color: white; text-decoration: none; border-radius: 7px;">Толығырақ</a>
                    <button type="button" onclick="removeFavoriteItem('${p.id}')" class="delete-button">Өшіру</button>
                </div>
            </div>
        </article>
    `).join('');
}

window.removeFavoriteItem = function(id) {
    localStorage.removeItem("favoriteProperty_" + id);
    
    try {
        let favs = JSON.parse(localStorage.getItem("renthub_favorites")) || [];
        favs = favs.filter(favId => String(favId) !== String(id));
        localStorage.setItem("renthub_favorites", JSON.stringify(favs));
    } catch (e) {}

    renderFavorites();
};

function renderSavedSearches() {
    const container = document.getElementById('savedSearchesContainer');
    if (!container) return;

    let searches = JSON.parse(localStorage.getItem('renthub_saved_searches')) || [];

    if (searches.length === 0) {
        container.innerHTML = `<div class="management-empty">Әзірге сақталған іздеулер жоқ.</div>`;
        return;
    }

    container.innerHTML = searches.map(s => `
        <div class="saved-search-card">
            <div>
                <strong>${s.title || 'Іздеу шарттары'}</strong>
                <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Фильтрлер: Қала: ${s.city || 'Барлығы'}, Баға: ${s.minPrice || 0} - ${s.maxPrice || '∞'} ₸</div>
            </div>
            <div style="display: flex; gap: 8px;">
                <button onclick="runSmartMatch(${s.minPrice || 0}, ${s.maxPrice || 999999999}, '${s.city || ''}', ${s.rooms || 1}, event)" class="primary-button" style="padding: 6px 12px; font-size: 13px;">Smart Match есептеу</button>
                <button onclick="deleteSearch(${s.id})" class="primary-button" style="background: #dc2626; padding: 6px 12px; font-size: 13px;">Өшіру</button>
            </div>
        </div>
        <div id="match-results-${s.id}"></div>
    `).join('');
}

window.deleteSearch = function(id) {
    let searches = JSON.parse(localStorage.getItem('renthub_saved_searches')) || [];
    searches = searches.filter(s => s.id !== id);
    localStorage.setItem('renthub_saved_searches', JSON.stringify(searches));
    renderSavedSearches();
};

window.runSmartMatch = function(minP, maxP, city, rooms, event) {
    if (!allProperties || allProperties.length === 0) {
        alert("Пәтерлер дерегі әлі жүктелген жоқ.");
        return;
    }

    let resultsHTML = allProperties.map(p => {
        let score = 0;
        let priceNum = Number(p.price) || 0;
        let roomsNum = Number(p.rooms) || 1;
        let pCity = String(p.city || "").toLowerCase();
        let targetCity = String(city || "").toLowerCase();

        if (priceNum >= minP && priceNum <= maxP) score += 40; else score += 20;
        if (!targetCity || pCity.includes(targetCity)) score += 30;
        if (roomsNum === Number(rooms)) score += 30; else score += 10;

        return `
            <div class="match-score-box">
                <strong>🏠 ${p.title} (${formatPrice(p.price)})</strong>
                <div style="float: right; font-weight: bold; color: #16a34a;">Your match: ${score}%</div>
                <div class="match-bar-container">
                    <span style="width: 80px;">Price:</span>
                    <div class="match-bar"><div class="match-fill" style="width: ${priceNum >= minP && priceNum <= maxP ? 100 : 50}%;"></div></div>
                    <span>${priceNum >= minP && priceNum <= maxP ? '100%' : '50%'}</span>
                </div>
                <div class="match-bar-container">
                    <span style="width: 80px;">Location:</span>
                    <div class="match-bar"><div class="match-fill" style="width: ${!targetCity || pCity.includes(targetCity) ? 100 : 0}%;"></div></div>
                    <span>${!targetCity || pCity.includes(targetCity) ? '100%' : '0%'}</span>
                </div>
                <div class="match-bar-container">
                    <span style="width: 80px;">Rooms:</span>
                    <div class="match-bar"><div class="match-fill" style="width: ${roomsNum === Number(rooms) ? 100 : 40}%;"></div></div>
                    <span>${roomsNum === Number(rooms) ? '100%' : '40%'}</span>
                </div>
            </div>
        `;
    }).join('');

    const cardContainer = event.target.closest('.saved-search-card');
    if (cardContainer && cardContainer.nextElementSibling) {
        cardContainer.nextElementSibling.innerHTML = resultsHTML;
    }
};

// ============================================
// ТЫҢДАУШЫЛАР (EventListeners)
// ============================================

const addPropBtn = document.getElementById("addPropertyButton");
if (addPropBtn) {
    addPropBtn.addEventListener("click", openNewForm);
}

const cancelFormBtn = document.getElementById("cancelFormButton");
if (cancelFormBtn) {
    cancelFormBtn.addEventListener("click", () => {
        if (formSection) formSection.hidden = true;
        if (propertyForm) propertyForm.reset();
    });
}

const propertySearchInput = document.getElementById("propertySearch");
if (propertySearchInput) {
    propertySearchInput.addEventListener("input", applyFilters);
}

const statusFilterSelect = document.getElementById("statusFilter");
if (statusFilterSelect) {
    statusFilterSelect.addEventListener("change", applyFilters);
}

loadProperties();