document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector(".site-header");
  const main = document.querySelector("main");
  const brHero = document.querySelector(".br-hero");

  // Все блоки внутри <main>, кроме чёрного прямоугольника .br-hero
  const slideTargets = main
    ? Array.from(main.children).filter(
        (el) => !el.classList.contains("br-hero"),
      )
    : [];

  slideTargets.forEach((el) => el.classList.add("page-slide-target"));

  // Порядок вкладок слева направо
  const PAGE_ORDER = {
    home: 0,
    about: 1,
    projects: 2,
    contact: 3,
  };

  const getPageKeyFromPath = (pathname) => {
    const file = pathname.split("/").pop().toLowerCase();
    if (!file || file === "index.html") return "home";
    if (file.startsWith("about")) return "about";
    if (file.startsWith("projects")) return "projects";
    if (file.startsWith("contact")) return "contact";
    return document.body.dataset.page || "home";
  };

  const currentPageKey =
    document.body.dataset.page || getPageKeyFromPath(window.location.pathname);

  // 1. Плавный переход цвета верхней шапки между страницами
  if (header) {
    const prevBg = sessionStorage.getItem("nga_header_bg");
    const prevColor = sessionStorage.getItem("nga_header_color");
    const prevBorder = sessionStorage.getItem("nga_header_border");

    if (prevBg && prevColor) {
      const targetStyles = getComputedStyle(header);
      const targetBg = targetStyles.backgroundColor;
      const targetColor = targetStyles.color;
      const targetBorder = targetStyles.borderBottomColor;

      header.style.transition = "none";
      header.style.backgroundColor = prevBg;
      header.style.color = prevColor;
      if (prevBorder) header.style.borderBottomColor = prevBorder;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          header.style.transition = "";
          header.style.backgroundColor = targetBg;
          header.style.color = targetColor;
          header.style.borderBottomColor = targetBorder;

          setTimeout(() => {
            header.style.backgroundColor = "";
            header.style.color = "";
            header.style.borderBottomColor = "";
          }, 900);
        });
      });
    }
  }

  // 2. Анимация появления: чёрный блок выезжает сверху вниз, контент — сбоку
  const direction = sessionStorage.getItem("nga_nav_dir") || "right";
  sessionStorage.removeItem("nga_nav_dir");

  const enterClass =
    direction === "left" ? "page-enter-from-left" : "page-enter-from-right";

  if (brHero) {
    brHero.classList.add("hero-enter-from-top");
  }

  slideTargets.forEach((el) => el.classList.add(enterClass));

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (brHero) {
        brHero.classList.add("hero-enter-active");
        brHero.classList.remove("hero-enter-from-top");

        setTimeout(() => {
          brHero.classList.remove("hero-enter-active");
        }, 580);
      }

      slideTargets.forEach((el) => {
        el.classList.add("page-enter-active");
        el.classList.remove(enterClass);

        setTimeout(() => {
          el.classList.remove("page-enter-active");
        }, 500);
      });
    });
  });
  // 3. Блокировка перехода на текущую страницу + анимация ухода на другие вкладки
  document.querySelectorAll("a[href]").forEach((link) => {
    const href = link.getAttribute("href");
    if (
      !href ||
      href.startsWith("#") ||
      href.startsWith("http") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      link.target === "_blank"
    ) {
      return;
    }

    const targetUrl = new URL(href, window.location.href);
    const targetPageKey = getPageKeyFromPath(targetUrl.pathname);
    const isSamePage =
      targetPageKey === currentPageKey ||
      targetUrl.pathname === window.location.pathname;

    // Помечаем ссылку на текущую страницу (кроме логотипа, чтобы он не выглядел тусклым)
    if (isSamePage && !link.classList.contains("brand")) {
      link.classList.add("is-current-page");
      link.setAttribute("aria-current", "page");
    }

    link.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      // Если мы уже на этой странице — просто отменяем переход
      if (isSamePage) {
        e.preventDefault();
        return;
      }

      e.preventDefault();

      const fromIdx = PAGE_ORDER[currentPageKey] ?? 0;
      const toIdx = PAGE_ORDER[targetPageKey] ?? 0;

      const movingRight = toIdx >= fromIdx;
      sessionStorage.setItem("nga_nav_dir", movingRight ? "right" : "left");

      if (header) {
        const current = getComputedStyle(header);
        sessionStorage.setItem("nga_header_bg", current.backgroundColor);
        sessionStorage.setItem("nga_header_color", current.color);
        sessionStorage.setItem("nga_header_border", current.borderBottomColor);
      }

      if (brHero) {
        brHero.classList.remove("hero-enter-active", "hero-enter-from-top");
        brHero.classList.add("hero-leave-to-top");
      }

      slideTargets.forEach((el) => {
        el.classList.remove(
          "page-enter-active",
          "page-enter-from-left",
          "page-enter-from-right",
        );
        el.classList.add(
          movingRight ? "page-leave-to-left" : "page-leave-to-right",
        );
      });

      setTimeout(() => {
        window.location.href = href;
      }, 420);
    });
  });

  // 4. Мобильное меню
  const burgerBtn = document.getElementById("burgerBtn");
  const mobileMenu = document.getElementById("mobileMenu");

  if (burgerBtn && mobileMenu) {
    burgerBtn.addEventListener("click", () => {
      const isOpen = mobileMenu.classList.toggle("is-open");
      burgerBtn.classList.toggle("is-open", isOpen);
      burgerBtn.setAttribute("aria-expanded", String(isOpen));
    });

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileMenu.classList.remove("is-open");
        burgerBtn.classList.remove("is-open");
        burgerBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 5. Раскрытие участников на странице "О команде" (стиль BlackRock)
  const members = document.querySelectorAll("[data-member]");
  members.forEach((card) => {
    const trigger = card.querySelector(".br-member-trigger");
    if (!trigger) return;

    trigger.addEventListener("click", () => {
      const willOpen = !card.classList.contains("is-open");

      members.forEach((other) => {
        other.classList.remove("is-open");
        const otherBtn = other.querySelector(".br-member-trigger");
        if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
      });

      if (willOpen) {
        card.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
  });

  // 6. Кнопки копирования на странице контактов
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy");
      if (!text) return;

      try {
        await navigator.clipboard.writeText(text);
        const prev = btn.textContent;
        btn.textContent = "Скопировано ✓";
        setTimeout(() => {
          btn.textContent = prev;
        }, 1800);
      } catch {
        btn.textContent = text;
      }
    });
  });
});
