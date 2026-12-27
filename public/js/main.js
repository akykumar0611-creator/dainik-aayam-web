// दैनिक आयाम (Dainik Aayam) — Minimal Client Interactivity
// No tracking cookies, no third-party bloat.

document.addEventListener("DOMContentLoaded", () => {
  // 1. Mobile Navigation Drawer
  const menuBtn = document.getElementById("mobile-menu-btn");
  const navLinks = document.getElementById("primary-nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
      menuBtn.textContent = isOpen ? "बंद करें ✕" : "मेनू ☰";
    });
  }

  // 2. Category Filtering on Homepage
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
          if (target === "all" || cat === target) {
            card.style.display = "";
          } else {
            card.style.display = "none";
          }
        });
      });
    });
  }

  // 3. Reading Progress Bar on Article Pages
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
