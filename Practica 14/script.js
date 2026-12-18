/* ==========================================================================
   Práctica 14 — Gráficas interactivas (SVG sin dependencias) e interactividad
   Autor: David Rodríguez · 2º DAM · ASI
   ========================================================================== */

(() => {
  const COLOR_M1 = "#3b82f6"; // Qwen3 4B Q4_K_M
  const COLOR_M2 = "#a855f7"; // Qwen3 4B Q8_0

  const tooltip = document.getElementById("chartTooltip");

  function showTooltip(e, html) {
    tooltip.innerHTML = html;
    tooltip.style.left = `${e.clientX}px`;
    tooltip.style.top = `${e.clientY}px`;
    tooltip.classList.add("visible");
  }

  function hideTooltip() {
    tooltip.classList.remove("visible");
  }

  /**
   * Renderiza una gráfica de barras agrupadas en SVG puro (responsiva y 100 % offline).
   */
  function renderGroupedBarChart(containerId, config) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const {
      labels,
      series, // [{ name, color, values }]
      unit = "",
      maxVal,
      decimals = 2,
      yTicks = 4,
      highlightLast = false
    } = config;

    const width = 560;
    const height = 285;
    const pad = { top: 26, right: 18, bottom: 52, left: 52 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const computedMax =
      maxVal ||
      Math.ceil(
        Math.max(...series.flatMap((s) => s.values)) * 1.18 * 10
      ) / 10;

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("role", "img");

    const textColor = getComputedStyle(document.documentElement)
      .getPropertyValue("--text-muted")
      .trim() || "#9aa7bd";
    const gridColor = getComputedStyle(document.documentElement)
      .getPropertyValue("--border")
      .trim() || "#263248";

    // Rejilla horizontal y etiquetas Y
    for (let i = 0; i <= yTicks; i++) {
      const ratio = i / yTicks;
      const val = computedMax * ratio;
      const y = pad.top + plotH - ratio * plotH;

      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", pad.left);
      line.setAttribute("x2", pad.left + plotW);
      line.setAttribute("y1", y);
      line.setAttribute("y2", y);
      line.setAttribute("stroke", gridColor);
      line.setAttribute("stroke-dasharray", i === 0 ? "0" : "4 4");
      line.setAttribute("stroke-width", "1");
      svg.appendChild(line);

      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("x", pad.left - 8);
      label.setAttribute("y", y + 4);
      label.setAttribute("text-anchor", "end");
      label.setAttribute("fill", textColor);
      label.setAttribute("font-size", "11");
      label.setAttribute("font-family", "JetBrains Mono, monospace");
      label.textContent = val.toFixed(decimals === 0 ? 0 : Math.min(decimals, 2)).replace(".", ",");
      svg.appendChild(label);
    }

    // Grupos de barras
    const groupW = plotW / labels.length;
    const innerPad = Math.min(18, groupW * 0.16);
    const barGap = 5;
    const barW = Math.min(
      36,
      (groupW - innerPad * 2 - barGap * (series.length - 1)) / series.length
    );

    labels.forEach((lbl, gIdx) => {
      const groupCenter = pad.left + gIdx * groupW + groupW / 2;
      const totalBarsW = barW * series.length + barGap * (series.length - 1);
      const startX = groupCenter - totalBarsW / 2;

      // Fondo sutil para la columna de Media si procede
      if (highlightLast && gIdx === labels.length - 1) {
        const bg = document.createElementNS(svgNS, "rect");
        bg.setAttribute("x", pad.left + gIdx * groupW + 4);
        bg.setAttribute("y", pad.top);
        bg.setAttribute("width", groupW - 8);
        bg.setAttribute("height", plotH);
        bg.setAttribute("rx", "6");
        bg.setAttribute("fill", gridColor);
        bg.setAttribute("fill-opacity", "0.28");
        svg.appendChild(bg);
      }

      series.forEach((s, sIdx) => {
        const val = s.values[gIdx];
        const barH = Math.max(2, (val / computedMax) * plotH);
        const x = startX + sIdx * (barW + barGap);
        const y = pad.top + plotH - barH;

        const rect = document.createElementNS(svgNS, "rect");
        rect.setAttribute("x", x);
        rect.setAttribute("y", y);
        rect.setAttribute("width", barW);
        rect.setAttribute("height", barH);
        rect.setAttribute("rx", "4");
        rect.setAttribute("fill", s.color);
        rect.style.cursor = "pointer";
        rect.style.transition = "opacity 0.15s ease";

        const formattedVal = val.toFixed(decimals).replace(".", ",");
        rect.addEventListener("mousemove", (e) => {
          rect.setAttribute("opacity", "0.82");
          showTooltip(
            e,
            `<strong>${lbl}</strong><br>${s.name}: <strong>${formattedVal} ${unit}</strong>`
          );
        });
        rect.addEventListener("mouseleave", () => {
          rect.setAttribute("opacity", "1");
          hideTooltip();
        });
        svg.appendChild(rect);

        // Etiqueta de valor encima de cada barra
        const vText = document.createElementNS(svgNS, "text");
        vText.setAttribute("x", x + barW / 2);
        vText.setAttribute("y", y - 5);
        vText.setAttribute("text-anchor", "middle");
        vText.setAttribute("fill", textColor);
        vText.setAttribute("font-size", "10");
        vText.setAttribute("font-family", "JetBrains Mono, monospace");
        vText.textContent = formattedVal;
        svg.appendChild(vText);
      });

      // Etiqueta X (admite salto de línea con \n)
      const lines = lbl.split("\n");
      lines.forEach((lineTxt, lIdx) => {
        const xLbl = document.createElementNS(svgNS, "text");
        xLbl.setAttribute("x", groupCenter);
        xLbl.setAttribute("y", pad.top + plotH + 18 + lIdx * 13);
        xLbl.setAttribute("text-anchor", "middle");
        xLbl.setAttribute("fill", textColor);
        xLbl.setAttribute("font-size", highlightLast && gIdx === labels.length - 1 ? "11.5" : "11");
        if (highlightLast && gIdx === labels.length - 1) {
          xLbl.setAttribute("font-weight", "700");
        }
        xLbl.textContent = lineTxt;
        svg.appendChild(xLbl);
      });
    });

    container.innerHTML = "";
    container.appendChild(svg);
  }

  function drawAllCharts() {
    // 1. Memoria estimada al cargar (GB)
    renderGroupedBarChart("chartMemory", {
      labels: ["Contexto 4 096\ntokens", "Contexto 32 768\ntokens"],
      series: [
        { name: "Qwen3 4B Q4_K_M", color: COLOR_M1, values: [2.62, 3.84] },
        { name: "Qwen3 4B Q8_0", color: COLOR_M2, values: [4.37, 5.59] }
      ],
      unit: "GB",
      maxVal: 6.5,
      decimals: 2,
      yTicks: 5
    });

    // 2. Benchmark: Velocidad (tok/s)
    renderGroupedBarChart("chartBenchSpeed", {
      labels: ["1. Foto-\nsíntesis", "2. Cinco\nconsejos", "3. Traduc-\nción", "4. Tren", "5. Poema", "Media"],
      series: [
        { name: "Qwen3 4B Q4_K_M", color: COLOR_M1, values: [35.03, 34.58, 34.75, 33.95, 33.86, 34.43] },
        { name: "Qwen3 4B Q8_0", color: COLOR_M2, values: [22.36, 22.06, 22.64, 22.89, 22.86, 22.56] }
      ],
      unit: "tok/s",
      maxVal: 40,
      decimals: 1,
      yTicks: 4,
      highlightLast: true
    });

    // 3. Benchmark: Tiempo hasta el 1.er token (s)
    renderGroupedBarChart("chartBenchTTFT", {
      labels: ["1. Foto-\nsíntesis", "2. Cinco\nconsejos", "3. Traduc-\nción", "4. Tren", "5. Poema", "Media"],
      series: [
        { name: "Qwen3 4B Q4_K_M", color: COLOR_M1, values: [0.15, 0.10, 0.47, 0.18, 0.40, 0.26] },
        { name: "Qwen3 4B Q8_0", color: COLOR_M2, values: [0.05, 0.17, 0.11, 0.17, 0.26, 0.15] }
      ],
      unit: "s",
      maxVal: 0.55,
      decimals: 2,
      yTicks: 5,
      highlightLast: true
    });

    // 4. Experimento Grupo 2: Latencia 1.er token
    renderGroupedBarChart("chartExperiment", {
      labels: ["Pregunta corta\n(mismo chat)", "Media Benchmark\n(preguntas cortas)", "Reglamento pegado\nentero (Experimento)"],
      series: [
        { name: "Qwen3 4B Q4_K_M", color: COLOR_M1, values: [0.11, 0.26, 1.77] },
        { name: "Qwen3 4B Q8_0", color: COLOR_M2, values: [0.12, 0.15, 1.71] }
      ],
      unit: "s",
      maxVal: 2.0,
      decimals: 2,
      yTicks: 4
    });
  }

  // ========================================================================
  // Pestañas (Tabs)
  // ========================================================================
  document.querySelectorAll(".tabs").forEach((tabBar) => {
    const buttons = tabBar.querySelectorAll(".tab-btn");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.target;
        buttons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        // Ocultar paneles hermanos correspondientes a este grupo
        buttons.forEach((b) => {
          const panel = document.getElementById(b.dataset.target);
          if (panel) panel.classList.toggle("active", b.dataset.target === targetId);
        });
      });
    });
  });

  // ========================================================================
  // Lightbox para todas las capturas
  // ========================================================================
  const shots = Array.from(document.querySelectorAll("figure.shot"));
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  let currentShotIdx = 0;

  function openLightbox(idx) {
    currentShotIdx = (idx + shots.length) % shots.length;
    const fig = shots[currentShotIdx];
    const img = fig.querySelector("img");
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = fig.dataset.caption || img.alt;
    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    document.body.style.overflow = "";
  }

  shots.forEach((fig, idx) => {
    fig.addEventListener("click", () => openLightbox(idx));
  });

  document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
  document.getElementById("lightboxPrev").addEventListener("click", () => openLightbox(currentShotIdx - 1));
  document.getElementById("lightboxNext").addEventListener("click", () => openLightbox(currentShotIdx + 1));

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") openLightbox(currentShotIdx - 1);
    if (e.key === "ArrowRight") openLightbox(currentShotIdx + 1);
  });

  // ========================================================================
  // Tema claro / oscuro
  // ========================================================================
  const themeToggle = document.getElementById("themeToggle");
  const themeToggleMobile = document.getElementById("themeToggleMobile");

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("p14-theme", theme);
    const isLight = theme === "light";
    themeToggle.textContent = isLight ? "🌙 Cambiar a tema oscuro" : "☀️ Cambiar a tema claro";
    themeToggleMobile.textContent = isLight ? "🌙" : "☀️";
    drawAllCharts();
  }

  const savedTheme = localStorage.getItem("p14-theme") || "dark";
  applyTheme(savedTheme);

  const toggleTheme = () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  };

  themeToggle.addEventListener("click", toggleTheme);
  themeToggleMobile.addEventListener("click", toggleTheme);

  // ========================================================================
  // Menú móvil e impresión
  // ========================================================================
  const sidebar = document.getElementById("sidebar");
  document.getElementById("menuToggle").addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });

  sidebar.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => sidebar.classList.remove("open"));
  });

  document.getElementById("printBtn").addEventListener("click", () => window.print());

  // ========================================================================
  // Barra de progreso y resaltado de sección activa
  // ========================================================================
  const progressEl = document.getElementById("readingProgress");
  window.addEventListener("scroll", () => {
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? (window.scrollY / docH) * 100 : 0;
    progressEl.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  });

  const navLinks = Array.from(document.querySelectorAll(".nav-list a"));
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navLinks.forEach((a) =>
            a.classList.toggle("active", a.getAttribute("href") === `#${entry.target.id}`)
          );
        }
      });
    },
    { rootMargin: "-20% 0px -65% 0px" }
  );

  sections.forEach((sec) => observer.observe(sec));

  // ========================================================================
  // Contador automático de palabras de la conclusión (máx. 250)
  // ========================================================================
  const conclusionBox = document.getElementById("conclusionBox");
  const wordCountEl = document.getElementById("wordCount");
  if (conclusionBox && wordCountEl) {
    const paragraphs = Array.from(conclusionBox.querySelectorAll("p"))
      .map((p) => p.textContent.trim())
      .join(" ");
    const words = paragraphs.split(/\s+/).filter(Boolean).length;
    wordCountEl.textContent = `Extensión del análisis: ${words} / 250 palabras`;
  }
})();
