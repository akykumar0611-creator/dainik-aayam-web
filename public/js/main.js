// दैनिक आयाम (Dainik Aayam) — Minimal Client Interactivity
// Manual daily publishing mode. Theme persistence via localStorage only.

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
});
