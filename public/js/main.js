// दैनिक आयाम (Dainik Aayam) — Minimal Client Interactivity
// Theme persistence via localStorage only (no tracking cookies).

(function () {
  const savedTheme = localStorage.getItem("da-theme");
  if (savedTheme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  }
})();

document.addEventListener("DOMContentLoaded", () => {
  // 1. Light / Dark Mode Toggle
  const themeBtn = document.getElementById("theme-toggle");
  const syncThemeLabel = () => {
    if (!themeBtn) return;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    themeBtn.textContent = isDark ? "☀ Light" : "☾ Dark";
    themeBtn.setAttribute("aria-pressed", String(isDark));
  };
  syncThemeLabel();

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      if (isDark) {
        document.documentElement.removeAttribute("data-theme");
        localStorage.setItem("da-theme", "light");
      } else {
        document.documentElement.setAttribute("data-theme", "dark");
        localStorage.setItem("da-theme", "dark");
      }
      syncThemeLabel();
    });
  }

  // 2. Mobile Navigation Drawer
  const menuBtn = document.getElementById("mobile-menu-btn");
  const navLinks = document.getElementById("primary-nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
      menuBtn.textContent = isOpen ? "बंद करें ✕" : "मेनू ☰";
    });
  }

  // 3. Category Filtering on Homepage
  const filterButtons = document.querySelectorAll("[data-filter]");
  const articleCards = document.querySelectorAll("[data-category]");
  if (filterButtons.length > 0 && articleCards.length > 0) {
    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-filter");
        filterButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        articleCards.forEach((card) => {
          const cat = card.getAttribute("data-category");
          card.style.display = target === "all" || cat === target ? "" : "none";
        });
      });
    });
  }

  // 4. Reading Progress Bar on Article Pages
  const progressBar = document.getElementById("reading-progress");
  if (progressBar) {
    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
      progressBar.style.width = pct.toFixed(1) + "%";
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
  }

  // 5. Auto-load Official Primary-Source News Feed (/data/news.json)
  const grid = document.querySelector("#news .articles-grid");
  if (grid) {
    fetch("/data/news.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.articles) || data.articles.length === 0) return;
        const frag = document.createDocumentFragment();
        const escapeHtml = (str) =>
          String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

        data.articles.slice(0, 60).forEach((item) => {
          const card = document.createElement("article");
          card.className = "article-card text-card";
          card.setAttribute("data-category", item.category || "governance");
          card.innerHTML =
            '<div class="card-body">' +
            '<span class="kicker">' + escapeHtml(item.category_label || "भारत") + "</span>" +
            '<h3 class="card-title"><a href="' + escapeHtml(item.source_url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(item.title) + "</a></h3>" +
            '<p class="card-excerpt">' + escapeHtml(item.excerpt) + "</p>" +
            '<div class="card-footer-row">' +
            '<a class="card-read-link" href="' + escapeHtml(item.source_url) + '" target="_blank" rel="noopener noreferrer">आधिकारिक स्रोत ↗</a>' +
            '<span class="meta-line">' + escapeHtml(item.date) + "</span>" +
            "</div></div>";
          frag.appendChild(card);
        });
        grid.prepend(frag);

        // Ensure active category filter applies to newly added cards
        const activeFilter = document.querySelector(".filter-btn.active");
        if (activeFilter) {
          const target = activeFilter.getAttribute("data-filter");
          if (target && target !== "all") {
            grid.querySelectorAll("[data-category]").forEach((c) => {
              c.style.display = c.getAttribute("data-category") === target ? "" : "none";
            });
          }
        }
      })
      .catch(() => {});
  }
});
