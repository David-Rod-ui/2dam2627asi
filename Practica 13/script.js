document.addEventListener("DOMContentLoaded", () => {
  // 1. Tema claro / oscuro
  const themeToggle = document.getElementById("themeToggle");
  const root = document.documentElement;
  const savedTheme = localStorage.getItem("p13-theme");

  if (savedTheme === "dark" || (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
    root.setAttribute("data-theme", "dark");
  }

  themeToggle?.addEventListener("click", () => {
    const isDark = root.getAttribute("data-theme") === "dark";
    const next = isDark ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("p13-theme", next);
  });

  // 2. Barra de progreso de lectura
  const progressBar = document.getElementById("readingProgress");
  const updateProgress = () => {
    if (!progressBar) return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    progressBar.style.width = `${pct}%`;
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  // 3. Menú lateral móvil (índice)
  const tocToggle = document.getElementById("tocToggle");
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");

  const setSidebarOpen = (open) => {
    sidebar?.classList.toggle("open", open);
    overlay?.classList.toggle("open", open);
    tocToggle?.setAttribute("aria-expanded", String(open));
  };

  tocToggle?.addEventListener("click", () => {
    const isOpen = sidebar?.classList.contains("open");
    setSidebarOpen(!isOpen);
  });

  overlay?.addEventListener("click", () => setSidebarOpen(false));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setSidebarOpen(false);
  });

  // 4. Resaltado activo en el índice según scroll
  const tocLinks = Array.from(document.querySelectorAll(".toc-link"));
  const sections = tocLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  tocLinks.forEach((link) => {
    link.addEventListener("click", () => setSidebarOpen(false));
  });

  if ("IntersectionObserver" in window && sections.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            tocLinks.forEach((link) => {
              link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
            });
          }
        });
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0 }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  // 5. Copiar prompts al portapapeles
  const toast = document.getElementById("toast");
  let toastTimer = null;

  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  };

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy") || "";
      try {
        await navigator.clipboard.writeText(text);
        showToast("Prompt copiado al portapapeles");
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        showToast("Prompt copiado al portapapeles");
      }
    });
  });

  // 6. Filtro interactivo de la rúbrica y el gráfico
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));
  const tableRows = Array.from(document.querySelectorAll("#rubricTable tbody tr"));
  const barRows = Array.from(document.querySelectorAll("#barChart .bar-row"));

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.getAttribute("data-filter");
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));

      const applyFilter = (rows) => {
        rows.forEach((row) => {
          const model = row.getAttribute("data-model");
          const hide = filter !== "all" && model !== filter;
          row.classList.toggle("is-hidden", hide);
        });
      };

      applyFilter(tableRows);
      applyFilter(barRows);
    });
  });
});
