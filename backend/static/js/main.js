// Іздеуді properties.html бетіне бағыттау
function handleHomeSearch() {
    const city = document.getElementById('homeCity').value;
    const minPrice = document.getElementById('homeMinPrice').value;
    const maxPrice = document.getElementById('homeMaxPrice').value;
    const rooms = document.getElementById('homeRooms').value;

    window.location.href = `properties.html?city=${encodeURIComponent(city)}&minPrice=${minPrice}&maxPrice=${maxPrice}&rooms=${rooms}`;
}

// Таңдаулыға (Favorites) сақтау батырмасы
function toggleFavCard(id, el) {
    let favs = JSON.parse(localStorage.getItem('renthub_favorites')) || [];
    const index = favs.indexOf(id);

    if (index > -1) {
        favs.splice(index, 1);
        el.textContent = '♡';
        el.style.color = '';
    } else {
        favs.push(id);
        el.textContent = '❤️';
    }
    localStorage.setItem('renthub_favorites', JSON.stringify(favs));
}

// Барлық беттегі .logo және #site-logo элементтеріне 🏠 логотипін қосу
function applyRenthubLogo() {
    const logoElements = document.querySelectorAll('.logo, #site-logo');
    logoElements.forEach((el) => {
        if (el.dataset.logoApplied === 'true') return;
        const text = el.textContent.trim() || 'Renthub';
        el.innerHTML = `<span class="renthub-logo-icon" style="font-size: 1.15em; margin-right: 6px; display: inline-block;">🏠</span><span class="renthub-logo-text">${text}</span>`;
        el.dataset.logoApplied = 'true';
    });
}

// Бет жүктелгенде логотипті, таңдаулыларды және хабарландыру скриптін қосу
document.addEventListener('DOMContentLoaded', () => {
    applyRenthubLogo();

    let favs = JSON.parse(localStorage.getItem('renthub_favorites')) || [];
    document.querySelectorAll('.favorite').forEach((el, idx) => {
        const id = String(idx + 1);
        if (favs.includes(id)) {
            el.textContent = '❤️';
        }
    });

    if (!document.querySelector('script[src="/static/js/notifications.js"]')) {
        const s = document.createElement('script');
        s.src = '/static/js/notifications.js';
        document.head.appendChild(s);
    }
});