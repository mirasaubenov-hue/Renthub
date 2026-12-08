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

// Бет жүктелгенде сақталған жүрекшелердің түсін тексеру
document.addEventListener('DOMContentLoaded', () => {
    let favs = JSON.parse(localStorage.getItem('renthub_favorites')) || [];
    document.querySelectorAll('.favorite').forEach((el, idx) => {
        const id = String(idx + 1);
        if (favs.includes(id)) {
            el.textContent = '❤️';
        }
    });
});