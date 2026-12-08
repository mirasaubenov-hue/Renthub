(function () {
    function applyLogoIcons() {
        // Стандартты логотиптер (мысалы: <a href="/" class="logo">Renthub</a>)
        const standardLogos = document.querySelectorAll(".logo, #site-logo");
        standardLogos.forEach((el) => {
            if (el.dataset.logoApplied === "true") return;
            const text = el.textContent.trim() || "Renthub";
            el.innerHTML = `<span class="renthub-logo-icon" style="font-size: 1.15em; margin-right: 6px; display: inline-block;">🏠</span><span class="renthub-logo-text">${text}</span>`;
            el.dataset.logoApplied = "true";
        });

        // Әкімшілік панельдегі логотип (#sidebarTitle)
        const sidebarTitle = document.getElementById("sidebarTitle");
        if (sidebarTitle && !sidebarTitle.textContent.trim().startsWith("🏠")) {
            sidebarTitle.innerHTML = `<span style="font-size: 1.15em; margin-right: 6px;">🏠</span>${sidebarTitle.textContent.trim()}`;
        }
    }

    document.addEventListener("DOMContentLoaded", () => {
        applyLogoIcons();

        // Егер бетте setAdminLanguage шақырылса, логотипті қайта қолдау
        if (typeof window.setAdminLanguage === "function") {
            const originalSetAdminLanguage = window.setAdminLanguage;
            window.setAdminLanguage = function (lang) {
                originalSetAdminLanguage(lang);
                applyLogoIcons();
            };
        }
    });
})();