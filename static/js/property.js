document.addEventListener("DOMContentLoaded", async function () {
    const propertyDetail = document.getElementById("propertyDetail");
    const urlParams = new URLSearchParams(window.location.search);
    const propertyId = Number(urlParams.get("id"));

    if (!propertyId) {
        showNotFound();
        return;
    }

    try {
        const response = await fetch("http://127.0.0.1:5000/api/properties");
        if (!response.ok) throw new Error("API қатесі: " + response.status);

        const properties = await response.json();
        const property = properties.find(item => Number(item.id) === propertyId);

        if (!property) {
            showNotFound();
            return;
        }

        renderProperty(property);
    } catch (error) {
        console.error("Пәтерді жүктеу кезінде қате:", error);
        propertyDetail.innerHTML = `
            <div class="empty-state">
                <h2>⚠️ Пәтерді жүктеу мүмкін болмады</h2>
                <p>Python Flask серверін тексеріңіз.</p>
                <a href="properties.html" class="details-button">Пәтерлерге қайту</a>
            </div>
        `;
    }

    function showNotFound() {
        propertyDetail.innerHTML = `
            <div class="empty-state">
                <h2>😔 Пәтер табылмады</h2>
                <p>Мұндай пәтер жоқ немесе өшірілген.</p>
                <a href="properties.html" class="details-button">Пәтерлерге қайту</a>
            </div>
        `;
    }

    function renderProperty(property) {
        propertyDetail.innerHTML = `
            <div class="property-detail">
                <a href="properties.html" class="back-button">← Пәтерлерге қайту</a>
                <div class="property-detail-card">
                    <div class="property-detail-image">
                        <img src="${property.image}" alt="${property.title}">
                    </div>
                    <div class="property-detail-info">
                        <h1>${property.title}</h1>
                        <p class="property-location">📍 ${property.city}, ${property.district}</p>
                        <div class="detail-price">
                            ${Number(property.price).toLocaleString("ru-RU")} ₸ / ай
                        </div>
                        <div class="detail-items">
                            <div>🛏 <strong>${property.rooms}</strong> бөлме</div>
                            <div>📐 <strong>${property.area}</strong> м²</div>
                        </div>
                        <h3>Пәтер мүмкіндіктері</h3>
                        <div class="property-features detail-features">
                            ${Boolean(property.furnished) ? "<span>🛋 Жиһаз</span>" : ""}
                            ${Boolean(property.pets) ? "<span>🐕 Жануарларға болады</span>" : ""}
                            ${Boolean(property.parking) ? "<span>🚗 Паркинг</span>" : ""}
                            ${Boolean(property.wifi) ? "<span>📶 Wi-Fi</span>" : ""}
                            ${Boolean(property.balcony) ? "<span>🌇 Балкон</span>" : ""}
                        </div>
                        <button class="contact-owner-button">
                            Иесімен байланысу
                        </button>
                        <button class="contact-owner-button" id="applyForRentBtn" data-id="${property.id}" style="margin-top: 15px; background: #28a745; color: white; width: 100%; padding: 12px; border: none; border-radius: 6px; cursor: pointer; font-size: 16px;">
                            🏠 Жалға алуға өтінім беру (Apply)
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    // Event Delegation: Батырма қашан шықса да, оны басқан кезде модальды терезе ашылады
    document.addEventListener("click", function (event) {
        if (event.target && event.target.id === "applyForRentBtn") {
            const propId = event.target.getAttribute("data-id");
            openApplicationModal(propId);
        }
    });

    function openApplicationModal(propertyId) {
        let modal = document.getElementById("appModal");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "appModal";
            modal.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); display:flex; justify-content:center; align-items:center; z-index:1000;";
            modal.innerHTML = `
                <div style="background:white; padding:25px; border-radius:10px; width:400px; max-width:90%;">
                    <h3>Rental Application</h3>
                    <form id="rentalAppForm">
                        <input type="hidden" name="property_id" value="${propertyId}">
                        <div style="margin-bottom: 10px;">
                            <label>Жұмыс орны (Employment):</label><br>
                            <input type="text" name="employment" required style="width:100%; padding:8px; margin-top:5px;">
                        </div>
                        <div style="margin-bottom: 10px;">
                            <label>Айлық табысы (Income, ₸):</label><br>
                            <input type="number" name="income" required style="width:100%; padding:8px; margin-top:5px;">
                        </div>
                        <div style="margin-bottom: 10px;">
                            <label>Көшіп кіру күні (Move-in date):</label><br>
                            <input type="date" name="move_in_date" required style="width:100%; padding:8px; margin-top:5px;">
                        </div>
                        <div style="margin-bottom: 15px;">
                            <label>Қосымша хабарлама:</label><br>
                            <textarea name="message" style="width:100%; padding:8px; margin-top:5px;"></textarea>
                        </div>
                        <button type="submit" style="background:#28a745; color:white; padding:10px 15px; border:none; border-radius:5px; cursor:pointer;">Жіберу</button>
                        <button type="button" id="closeAppModal" style="background:#6c757d; color:white; padding:10px 15px; border:none; border-radius:5px; cursor:pointer; margin-left:10px;">Жабу</button>
                    </form>
                </div>
            `;
            document.body.appendChild(modal);

            document.addEventListener("click", function (e) {
                if (e.target && e.target.id === "closeAppModal") {
                    modal.style.display = "none";
                }
            });

            document.addEventListener("submit", async function (e) {
                if (e.target && e.target.id === "rentalAppForm") {
                    e.preventDefault();
                    const formData = new FormData(e.target);

                    try {
                        const res = await fetch("http://127.0.0.1:5000/api/applications", {
                            method: "POST",
                            body: formData
                        });
                        const data = await res.json();
                        
                        if (res.ok && data.success) {
                            alert("✅ Өтінім сәтті жіберілді! Төлем бетіне өтудеміз...");
                            modal.style.display = "none";
                            // Төлем жүйесі бетіне бағыттау
                            window.location.href = data.redirect_url || '/payments';
                        } else {
                            alert("❌ Қате: " + (data.message || "Белгісіз қате"));
                        }
                    } catch (err) {
                        console.error(err);
                        alert("Серверге қосылу мүмкін болмады.");
                    }
                }
            });
        } else {
            modal.style.display = "flex";
        }
    }
});