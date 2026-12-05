document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector(".site-header");
  const main = document.querySelector("main");
  const burgerBtn = document.getElementById("burgerBtn");
  const mobileMenu = document.getElementById("mobileMenu");

  const PAGE_ORDER = {
    home: 0,
    about: 1,
    projects: 2,
    contact: 3,
  };

  const PAGE_FILES = [
    "index.html",
    "about.html",
    "projects.html",
    "contact.html",
  ];
  const pageCache = new Map();
  let isNavigating = false;

  const getPageKeyFromPath = (pathname) => {
    const file = pathname.split("/").pop().toLowerCase();
    if (!file || file === "index.html") return "home";
    if (file.startsWith("about")) return "about";
    if (file.startsWith("projects")) return "projects";
    if (file.startsWith("contact")) return "contact";
    return document.body.dataset.page || "home";
  };

  let currentPageKey =
    document.body.dataset.page || getPageKeyFromPath(window.location.pathname);

  const isInternalLink = (link) => {
    const href = link.getAttribute("href");
    if (
      !href ||
      href.startsWith("#") ||
      href.startsWith("http") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      link.target === "_blank"
    ) {
      return false;
    }
    return true;
  };

  const syncActiveLinks = (pageKey) => {
    document.querySelectorAll("a[href]").forEach((link) => {
      if (!isInternalLink(link)) return;
      const url = new URL(link.getAttribute("href"), window.location.href);
      const linkKey = getPageKeyFromPath(url.pathname);
      const isSame = linkKey === pageKey;

      if (
        link.classList.contains("nav-link") ||
        link.classList.contains("mobile-link")
      ) {
        link.classList.toggle("active", isSame);
      }
      if (link.classList.contains("btn-outline-header")) {
        link.classList.toggle("active-btn", isSame);
      }

      if (!link.classList.contains("brand")) {
        link.classList.toggle("is-current-page", isSame);
        if (isSame) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      }
    });
  };

  const fetchPageHTML = async (url) => {
    const cleanUrl = url.split("#")[0];
    if (pageCache.has(cleanUrl)) return pageCache.get(cleanUrl);
    const res = await fetch(cleanUrl, { credentials: "same-origin" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    pageCache.set(cleanUrl, html);
    return html;
  };

  // Фоновая предзагрузка всех страниц сайта, чтобы на GitHub Pages не было задержек
  const warmUpCache = () => {
    if (window.location.protocol === "file:") return;
    PAGE_FILES.forEach((file) => {
      const url = new URL(file, window.location.href).href;
      if (!pageCache.has(url)) {
        fetchPageHTML(url).catch(() => {});
      }
    });
  };

  const closeMobileMenu = () => {
    if (!mobileMenu || !burgerBtn) return;
    mobileMenu.classList.remove("is-open");
    burgerBtn.classList.remove("is-open");
    burgerBtn.setAttribute("aria-expanded", "false");
  };

  // Анимация ухода текущих элементов (фиксируется в конечной точке без отскока)
  const animateOutElements = (hero, slides, movingRight) => {
    const animations = [];
    const exitX = movingRight ? "-48px" : "48px";

    if (hero) {
      const anim = hero.animate(
        [
          { transform: "translate3d(0, 0, 0)" },
          { transform: "translate3d(0, -100%, 0)" },
        ],
        {
          duration: 320,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          fill: "forwards",
        },
      );
      animations.push(anim.finished);
    }

    slides.forEach((el) => {
      const anim = el.animate(
        [
          { opacity: 1, transform: "translate3d(0, 0, 0)" },
          { opacity: 0, transform: `translate3d(${exitX}, 0, 0)` },
        ],
        {
          duration: 280,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          fill: "forwards",
        },
      );
      animations.push(anim.finished);
    });

    return Promise.all(animations);
  };

  // Анимация появления новых элементов (заблокирована в стартовой точке до первого кадра)
  const animateInElements = (hero, slides, movingRight) => {
    const enterX = movingRight ? "48px" : "-48px";

    if (hero) {
      const anim = hero.animate(
        [
          { transform: "translate3d(0, -100%, 0)" },
          { transform: "translate3d(0, 0, 0)" },
        ],
        {
          duration: 600,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both",
        },
      );
      anim.onfinish = () => {
        hero.style.transform = "";
        anim.cancel();
      };
    }

    slides.forEach((el) => {
      const anim = el.animate(
        [
          { opacity: 0, transform: `translate3d(${enterX}, 0, 0)` },
          { opacity: 1, transform: "translate3d(0, 0, 0)" },
        ],
        {
          duration: 520,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both",
        },
      );
      anim.onfinish = () => {
        el.style.opacity = "";
        el.style.transform = "";
        anim.cancel();
      };
    });
  };

  const navigateTo = async (targetHref, { pushHistory = true } = {}) => {
    if (isNavigating || window.__apexGameActive) return;

    const targetUrl = new URL(targetHref, window.location.href);
    const targetPageKey = getPageKeyFromPath(targetUrl.pathname);
    if (targetPageKey === currentPageKey) return;

    closeMobileMenu();

    if (window.location.protocol === "file:") {
      window.location.href = targetUrl.href;
      return;
    }

    isNavigating = true;

    const fromIdx = PAGE_ORDER[currentPageKey] ?? 0;
    const toIdx = PAGE_ORDER[targetPageKey] ?? 0;
    const movingRight = toIdx >= fromIdx;

    const fetchPromise = fetchPageHTML(targetUrl.href);

    const currentHero = main?.querySelector(".br-hero");
    const currentSlides = main
      ? Array.from(main.children).filter(
          (el) => !el.classList.contains("br-hero"),
        )
      : [];

    const leavePromise = animateOutElements(
      currentHero,
      currentSlides,
      movingRight,
    );

    let html;
    try {
      [html] = await Promise.all([fetchPromise, leavePromise]);
    } catch {
      window.location.href = targetUrl.href;
      return;
    }

    const doc = new DOMParser().parseFromString(html, "text/html");
    const newMain = doc.querySelector("main");
    const newHeader = doc.querySelector(".site-header");
    const newMobileMenu = doc.querySelector("#mobileMenu");

    if (!newMain || !main) {
      window.location.href = targetUrl.href;
      return;
    }

    // Плавная смена цвета верхней шапки
    if (header && newHeader) {
      header.classList.toggle(
        "header-dark",
        newHeader.classList.contains("header-dark"),
      );
    }

    if (mobileMenu && newMobileMenu) {
      mobileMenu.innerHTML = newMobileMenu.innerHTML;
    }

    // Ставим жёсткие стартовые стили ДО вставки в DOM, чтобы исключить любой кадр мерцания
    const enterX = movingRight ? "48px" : "-48px";
    const fragment = document.createDocumentFragment();
    const incomingNodes = Array.from(newMain.children);

    incomingNodes.forEach((node) => {
      if (node.classList.contains("br-hero")) {
        node.style.transform = "translate3d(0, -100%, 0)";
      } else {
        node.style.opacity = "0";
        node.style.transform = `translate3d(${enterX}, 0, 0)`;
      }
      fragment.appendChild(node);
    });

    main.setAttribute("class", newMain.getAttribute("class") || "");
    main.replaceChildren(fragment);

    document.title = doc.title;
    document.body.dataset.page = targetPageKey;
    currentPageKey = targetPageKey;
    syncActiveLinks(currentPageKey);

    if (pushHistory) {
      history.pushState({ pageKey: targetPageKey }, "", targetUrl.href);
    }

    window.scrollTo({ top: 0, behavior: "instant" });

    const newHero = main.querySelector(".br-hero");
    const newSlides = Array.from(main.children).filter(
      (el) => !el.classList.contains("br-hero"),
    );

    requestAnimationFrame(() => {
      animateInElements(newHero, newSlides, movingRight);
      setTimeout(() => {
        isNavigating = false;
      }, 610);
    });
  };

  if (window.location.protocol !== "file:") {
    pageCache.set(
      window.location.href.split("#")[0],
      document.documentElement.outerHTML,
    );
    history.replaceState({ pageKey: currentPageKey }, "", window.location.href);
    setTimeout(warmUpCache, 250);
  }
  syncActiveLinks(currentPageKey);

  window.addEventListener("popstate", () => {
    if (window.__apexGameActive) {
      history.pushState({ pageKey: currentPageKey }, "", window.location.href);
      return;
    }
    navigateTo(window.location.href, { pushHistory: false });
  });

  document.addEventListener("click", async (e) => {
    // Аккордеон участников
    const trigger = e.target.closest(".br-member-trigger");
    if (trigger) {
      const card = trigger.closest("[data-member]");
      if (!card) return;
      const willOpen = !card.classList.contains("is-open");

      document.querySelectorAll("[data-member]").forEach((other) => {
        other.classList.remove("is-open");
        const otherBtn = other.querySelector(".br-member-trigger");
        if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
      });

      if (willOpen) {
        card.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
      }
      return;
    }

    // Копирование контактов
    const copyBtn = e.target.closest(".copy-btn");
    if (copyBtn) {
      const text = copyBtn.getAttribute("data-copy");
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        const prev = copyBtn.textContent;
        copyBtn.textContent = "Скопировано ✓";
        setTimeout(() => {
          copyBtn.textContent = prev;
        }, 1800);
      } catch {
        copyBtn.textContent = text;
      }
      return;
    }

    // Переходы между страницами
    const link = e.target.closest("a[href]");
    if (!link || !isInternalLink(link)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    e.preventDefault();
    navigateTo(link.getAttribute("href"));
  });

  if (burgerBtn && mobileMenu) {
    burgerBtn.addEventListener("click", () => {
      const isOpen = mobileMenu.classList.toggle("is-open");
      burgerBtn.classList.toggle("is-open", isOpen);
      burgerBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }
});
