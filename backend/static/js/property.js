document.addEventListener("DOMContentLoaded", async function () {

    const propertyDetail =
        document.getElementById("propertyDetail");

    const urlParams =
        new URLSearchParams(window.location.search);

    const propertyId =
        Number(urlParams.get("id"));

    if (!propertyId) {
        showNotFound();
        return;
    }

    try {

        const response =
            await fetch(
                "http://127.0.0.1:5000/api/properties"
            );

        if (!response.ok) {
            throw new Error(
                "API қатесі: " + response.status
            );
        }

        const properties =
            await response.json();

        const property =
            properties.find(function (item) {
                return Number(item.id) === propertyId;
            });

        if (!property) {
            showNotFound();
            return;
        }

        renderProperty(property);

    } catch (error) {

        console.error(
            "Пәтерді жүктеу кезінде қате:",
            error
        );

        propertyDetail.innerHTML = `
            <div class="empty-state">
                <h2>⚠️ Пәтерді жүктеу мүмкін болмады</h2>
                <p>Python Flask серверін тексеріңіз.</p>

                <a href="properties.html"
                   class="details-button">
                    Пәтерлерге қайту
                </a>
            </div>
        `;
    }


    function showNotFound() {

        propertyDetail.innerHTML = `
            <div class="empty-state">

                <h2>😔 Пәтер табылмады</h2>

                <p>
                    Мұндай пәтер жоқ немесе өшірілген.
                </p>

                <a href="properties.html"
                   class="details-button">
                    Пәтерлерге қайту
                </a>

            </div>
        `;
    }


    function renderProperty(property) {

        propertyDetail.innerHTML = `

            <div class="property-detail">

                <a href="properties.html"
                   class="back-button">
                    ← Пәтерлерге қайту
                </a>

                <div class="property-detail-card">

                    <div class="property-detail-image">

                        <img
                            src="${property.image}"
                            alt="${property.title}"
                        >

                    </div>


                    <div class="property-detail-info">

                        <h1>
                            ${property.title}
                        </h1>


                        <p class="property-location">
                            📍 ${property.city},
                            ${property.district}
                        </p>


                        <div class="detail-price">
                            ${Number(property.price)
                                .toLocaleString("ru-RU")}
                            ₸ / ай
                        </div>


                        <div class="detail-items">

                            <div>
                                🛏
                                <strong>
                                    ${property.rooms}
                                </strong>
                                бөлме
                            </div>

                            <div>
                                📐
                                <strong>
                                    ${property.area}
                                </strong>
                                м²
                            </div>

                        </div>


                        <h3>
                            Пәтер мүмкіндіктері
                        </h3>


                        <div class="property-features detail-features">

                            ${
                                Boolean(property.furnished)
                                ? "<span>🛋 Жиһаз</span>"
                                : ""
                            }

                            ${
                                Boolean(property.pets)
                                ? "<span>🐕 Жануарларға болады</span>"
                                : ""
                            }

                            ${
                                Boolean(property.parking)
                                ? "<span>🚗 Паркинг</span>"
                                : ""
                            }

                            ${
                                Boolean(property.wifi)
                                ? "<span>📶 Wi-Fi</span>"
                                : ""
                            }

                            ${
                                Boolean(property.balcony)
                                ? "<span>🌇 Балкон</span>"
                                : ""
                            }

                        </div>


                        <button
                            class="contact-owner-button">
                            Иесімен байланысу
                        </button>

                    </div>

                </div>

            </div>
        `;
    }

});
