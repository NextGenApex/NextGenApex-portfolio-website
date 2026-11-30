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

  // Обновляем активные классы в шапке и блокируем клик по текущей странице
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

  // Загрузка и кэширование HTML целевой страницы
  const fetchPageHTML = async (url) => {
    if (pageCache.has(url)) return pageCache.get(url);
    const res = await fetch(url, { credentials: "same-origin" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    pageCache.set(url, html);
    return html;
  };

  // Предзагрузка страницы при наведении мыши (чтобы переход был мгновенным)
  const prefetchUrl = (link) => {
    if (window.location.protocol === "file:" || !isInternalLink(link)) return;
    const url = new URL(link.getAttribute("href"), window.location.href);
    if (getPageKeyFromPath(url.pathname) === currentPageKey) return;
    if (!pageCache.has(url.href)) {
      fetchPageHTML(url.href).catch(() => {});
    }
  };

  // Закрытие мобильного меню
  const closeMobileMenu = () => {
    if (!mobileMenu || !burgerBtn) return;
    mobileMenu.classList.remove("is-open");
    burgerBtn.classList.remove("is-open");
    burgerBtn.setAttribute("aria-expanded", "false");
  };

  // Основная функция бесшовного SPA-перехода
  const navigateTo = async (targetHref, { pushHistory = true } = {}) => {
    if (isNavigating) return;

    const targetUrl = new URL(targetHref, window.location.href);
    const targetPageKey = getPageKeyFromPath(targetUrl.pathname);
    if (targetPageKey === currentPageKey) return;

    closeMobileMenu();

    // Откат на обычный переход, если открыто локально через file://
    if (window.location.protocol === "file:") {
      window.location.href = targetUrl.href;
      return;
    }

    isNavigating = true;

    const fromIdx = PAGE_ORDER[currentPageKey] ?? 0;
    const toIdx = PAGE_ORDER[targetPageKey] ?? 0;
    const movingRight = toIdx >= fromIdx;

    // 1. Параллельно начинаем загрузку новой страницы и анимацию ухода текущей
    const fetchPromise = fetchPageHTML(targetUrl.href);

    const currentHero = main?.querySelector(".br-hero");
    const currentSlides = main
      ? Array.from(main.children).filter(
          (el) => !el.classList.contains("br-hero"),
        )
      : [];

    if (currentHero) {
      currentHero.classList.remove("hero-enter-active", "hero-enter-from-top");
      currentHero.classList.add("hero-leave-to-top");
    }

    currentSlides.forEach((el) => {
      el.classList.add("page-slide-target");
      el.classList.remove(
        "page-enter-active",
        "page-enter-from-left",
        "page-enter-from-right",
      );
      el.classList.add(
        movingRight ? "page-leave-to-left" : "page-leave-to-right",
      );
    });

    const leaveDelay = new Promise((resolve) => setTimeout(resolve, 320));

    let html;
    try {
      [html] = await Promise.all([fetchPromise, leaveDelay]);
    } catch {
      window.location.href = targetUrl.href;
      return;
    }

    // 2. Парсим новую страницу в памяти (без мерцания в DOM)
    const doc = new DOMParser().parseFromString(html, "text/html");
    const newMain = doc.querySelector("main");
    const newHeader = doc.querySelector(".site-header");
    const newMobileMenu = doc.querySelector("#mobileMenu");

    if (!newMain || !main) {
      window.location.href = targetUrl.href;
      return;
    }

    // 3. Плавно меняем цвет шапки (она остаётся в DOM, поэтому переход 100% плавный)
    if (header && newHeader) {
      header.classList.toggle(
        "header-dark",
        newHeader.classList.contains("header-dark"),
      );
      header.classList.toggle(
        "header-slate",
        newHeader.classList.contains("header-slate"),
      );
    }

    if (mobileMenu && newMobileMenu) {
      mobileMenu.innerHTML = newMobileMenu.innerHTML;
    }

    // 4. Подготавливаем стартовые классы анимации ДО вставки в DOM
    const newMainClasses = newMain.getAttribute("class") || "";
    main.setAttribute("class", newMainClasses);

    const fragment = document.createDocumentFragment();
    const enterClass = movingRight
      ? "page-enter-from-right"
      : "page-enter-from-left";
    const incomingNodes = Array.from(newMain.children);

    incomingNodes.forEach((node) => {
      if (node.classList.contains("br-hero")) {
        node.classList.add("hero-enter-from-top");
      } else {
        node.classList.add("page-slide-target", enterClass);
      }
      fragment.appendChild(node);
    });

    // 5. Мгновенно подменяем содержимое <main> и обновляем URL
    main.replaceChildren(fragment);
    document.title = doc.title;
    document.body.dataset.page = targetPageKey;
    currentPageKey = targetPageKey;
    syncActiveLinks(currentPageKey);

    if (pushHistory) {
      history.pushState({ pageKey: targetPageKey }, "", targetUrl.href);
    }

    window.scrollTo({ top: 0, behavior: "instant" });

    // Принудительный reflow, чтобы браузер зафиксировал стартовую позицию без рывка
    void main.offsetWidth;

    // 6. Запускаем плавный выезд нового контента и шторки .br-hero
    const newHero = main.querySelector(".br-hero");
    const newSlides = Array.from(main.children).filter(
      (el) => !el.classList.contains("br-hero"),
    );

    if (newHero) {
      newHero.classList.add("hero-enter-active");
      newHero.classList.remove("hero-enter-from-top");
    }

    newSlides.forEach((el) => {
      el.classList.add("page-enter-active");
      el.classList.remove(enterClass);
    });

    setTimeout(() => {
      if (newHero) newHero.classList.remove("hero-enter-active");
      newSlides.forEach((el) => el.classList.remove("page-enter-active"));
      isNavigating = false;
    }, 600);
  };

  // Сохраняем текущую страницу в кэш и историю сразу при загрузке
  if (window.location.protocol !== "file:") {
    pageCache.set(window.location.href, document.documentElement.outerHTML);
    history.replaceState({ pageKey: currentPageKey }, "", window.location.href);
  }
  syncActiveLinks(currentPageKey);

  // Кнопки «Назад / Вперёд» в браузере
  window.addEventListener("popstate", () => {
    navigateTo(window.location.href, { pushHistory: false });
  });

  // Делегирование наведения для предзагрузки страниц
  document.addEventListener("mouseover", (e) => {
    const link = e.target.closest("a[href]");
    if (link) prefetchUrl(link);
  });

  document.addEventListener(
    "touchstart",
    (e) => {
      const link = e.target.closest("a[href]");
      if (link) prefetchUrl(link);
    },
    { passive: true },
  );

  // Единый обработчик кликов (ссылки, аккордеон команды, копирование контактов)
  document.addEventListener("click", async (e) => {
    // 1. Аккордеон на странице «О команде»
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

    // 2. Кнопки копирования на странице контактов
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

    // 3. Внутренние ссылки навигации
    const link = e.target.closest("a[href]");
    if (!link || !isInternalLink(link)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    e.preventDefault();
    navigateTo(link.getAttribute("href"));
  });

  // Бургер-меню для мобильных устройств
  if (burgerBtn && mobileMenu) {
    burgerBtn.addEventListener("click", () => {
      const isOpen = mobileMenu.classList.toggle("is-open");
      burgerBtn.classList.toggle("is-open", isOpen);
      burgerBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }
});
