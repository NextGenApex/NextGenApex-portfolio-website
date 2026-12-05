(() => {
  const TAPS_TO_START = 5;
  const CRYSTAL_MAX_HP = 4;
  const BLACKHOLE_DURATION = 60000; // 60 секунд
  const UNSTABLE_WINDOW = 10000; // последние 10 секунд — нестабильность
  const BLACKOUT_DURATION = 3000; // 3 секунды чёрного экрана после взрыва

  let tapCount = 0;
  let tapTimer = null;
  let rafId = null;

  const isHomePage = () => {
    const page = document.body.dataset.page;
    if (page) return page === "home";
    const file = window.location.pathname.split("/").pop().toLowerCase();
    return !file || file === "index.html";
  };

  document.addEventListener("click", (e) => {
    const brand = e.target.closest(".brand");
    if (!brand || !isHomePage() || window.__apexGameActive) return;

    tapCount += 1;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => {
      tapCount = 0;
    }, 1200);

    if (tapCount >= TAPS_TO_START) {
      tapCount = 0;
      clearTimeout(tapTimer);
      startApexArkanoid();
    }
  });

  // Синтезированный звуковой движок на Web Audio API (без внешних файлов)
  function createSoundEngine() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return {
        muted: false,
        toggleMute: () => true,
        playBounce: () => {},
        playPillBreak: () => {},
        playCrystalSpawn: () => {},
        playCrystalHit: () => {},
        playHeartShatter: () => {},
        startDrone: () => {},
        updateDrone: () => {},
        stopDrone: () => {},
        playExplosion: () => {},
        destroy: () => {},
      };
    }

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(ctx.destination);

    let muted = false;
    let drone = null;
    let lastPulseTime = 0;

    const ensureRunning = () => {
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    };
    ensureRunning();

    // Буфер белого шума для гула и взрыва
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) {
      noiseData[i] = Math.random() * 2 - 1;
    }

    const toggleMute = () => {
      muted = !muted;
      ensureRunning();
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(muted ? 0 : 0.85, now, 0.03);
      return muted;
    };

    // Короткий строгий отскок от платформы
    const playBounce = () => {
      if (muted) return;
      ensureRunning();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.065);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.075);
    };

    // Лёгкий стеклянный щелчок при разбитии плашки
    const playPillBreak = () => {
      if (muted) return;
      ensureRunning();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const base = 520 + Math.random() * 180;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.08);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.1);
    };

    // Рождение кристалла и чёрной дыры
    const playCrystalSpawn = () => {
      if (muted) return;
      ensureRunning();
      const now = ctx.currentTime;

      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(95, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.7);
      subGain.gain.setValueAtTime(0.32, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      sub.connect(subGain);
      subGain.connect(master);
      sub.start(now);
      sub.stop(now + 0.8);

      [523.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);
        g.gain.setValueAtTime(0.001, now + idx * 0.05);
        g.gain.linearRampToValueAtTime(0.09, now + idx * 0.05 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.65);
        osc.connect(g);
        g.connect(master);
        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.7);
      });
    };

    // Звонкий хрустальный удар по сердцу
    const playCrystalHit = (hitIndex) => {
      if (muted) return;
      ensureRunning();
      const now = ctx.currentTime;
      const shift = 1 + hitIndex * 0.11;
      const partials = [880, 1318.5, 2093, 3136];

      partials.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq * shift, now);
        osc.frequency.exponentialRampToValueAtTime(
          freq * shift * 0.985,
          now + 0.55,
        );

        const vol = 0.14 / (i + 1);
        g.gain.setValueAtTime(vol, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + (0.65 - i * 0.1));

        osc.connect(g);
        g.connect(master);
        osc.start(now);
        osc.stop(now + 0.7);
      });
    };

    // Нежный раскол хрустального сердца (победа)
    const playHeartShatter = () => {
      if (muted) return;
      ensureRunning();
      const now = ctx.currentTime;
      const notes = [1046.5, 1318.5, 1567.98, 2093, 2637];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        const t0 = now + idx * 0.045;
        osc.frequency.setValueAtTime(freq, t0);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.96, t0 + 1.1);
        g.gain.setValueAtTime(0.11, t0);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.15);
        osc.connect(g);
        g.connect(master);
        osc.start(t0);
        osc.stop(t0 + 1.2);
      });
    };

    // Низкий космический гул чёрной дыры + нарастающий саб-бас на последних 10с
    const startDrone = () => {
      if (drone) return;
      ensureRunning();
      const now = ctx.currentTime;

      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.001, now);
      droneGain.gain.linearRampToValueAtTime(0.14, now + 1.2);
      droneGain.connect(master);

      const subOsc = ctx.createOscillator();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(42, now);

      const sawOsc = ctx.createOscillator();
      sawOsc.type = "sawtooth";
      sawOsc.frequency.setValueAtTime(58, now);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(110, now);
      filter.Q.setValueAtTime(4.5, now);

      const sawGain = ctx.createGain();
      sawGain.gain.value = 0.28;

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.setValueAtTime(95, now);
      noiseFilter.Q.setValueAtTime(2.2, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.16;

      subOsc.connect(droneGain);
      sawOsc.connect(filter);
      filter.connect(sawGain);
      sawGain.connect(droneGain);
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(droneGain);

      subOsc.start(now);
      sawOsc.start(now);
      noise.start(now);

      drone = { subOsc, sawOsc, filter, noise, noiseFilter, droneGain };
    };

    const updateDrone = (progress, unstable) => {
      if (!drone) return;
      const now = ctx.currentTime;
      const targetVol = 0.14 + progress * 0.16 + unstable * 0.14;
      drone.droneGain.gain.setTargetAtTime(targetVol, now, 0.12);
      drone.subOsc.frequency.setTargetAtTime(
        42 - progress * 8 + unstable * 14,
        now,
        0.12,
      );
      drone.sawOsc.frequency.setTargetAtTime(
        58 + progress * 16 + unstable * 26,
        now,
        0.12,
      );
      drone.filter.frequency.setTargetAtTime(
        110 + progress * 140 + unstable * 280,
        now,
        0.12,
      );
      drone.noiseFilter.frequency.setTargetAtTime(
        95 + progress * 120 + unstable * 200,
        now,
        0.12,
      );

      // Нарастающий пульсирующий саб-бас на последних 10 секундах
      if (unstable > 0 && !muted) {
        const interval = 0.72 - unstable * 0.48; // Учащается от 0.72с до 0.24с
        if (now - lastPulseTime >= interval) {
          lastPulseTime = now;
          const pOsc = ctx.createOscillator();
          const pGain = ctx.createGain();
          pOsc.type = "sine";
          pOsc.frequency.setValueAtTime(72 + unstable * 28, now);
          pOsc.frequency.exponentialRampToValueAtTime(30, now + 0.18);
          pGain.gain.setValueAtTime(0.18 + unstable * 0.2, now);
          pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
          pOsc.connect(pGain);
          pGain.connect(master);
          pOsc.start(now);
          pOsc.stop(now + 0.22);
        }
      }
    };

    const stopDrone = (fadeSec = 0.45) => {
      if (!drone) return;
      const ref = drone;
      drone = null;
      const now = ctx.currentTime;
      ref.droneGain.gain.cancelScheduledValues(now);
      ref.droneGain.gain.setTargetAtTime(0.0001, now, fadeSec * 0.35);
      setTimeout(
        () => {
          try {
            ref.subOsc.stop();
            ref.sawOsc.stop();
            ref.noise.stop();
          } catch {
            // Уже остановлены
          }
        },
        fadeSec * 1000 + 120,
      );
    };

    // Глубокий кинематографичный взрыв чёрной дыры
    const playExplosion = () => {
      stopDrone(0.15);
      if (muted) return;
      ensureRunning();
      const now = ctx.currentTime;

      // Мощный саб-удар
      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.type = "sine";
      boom.frequency.setValueAtTime(120, now);
      boom.frequency.exponentialRampToValueAtTime(22, now + 1.65);
      boomGain.gain.setValueAtTime(0.68, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
      boom.connect(boomGain);
      boomGain.connect(master);
      boom.start(now);
      boom.stop(now + 1.9);

      // Раскат отфильтрованного шума
      const blast = ctx.createBufferSource();
      blast.buffer = noiseBuffer;
      const blastFilter = ctx.createBiquadFilter();
      blastFilter.type = "lowpass";
      blastFilter.frequency.setValueAtTime(1400, now);
      blastFilter.frequency.exponentialRampToValueAtTime(75, now + 1.75);

      const blastGain = ctx.createGain();
      blastGain.gain.setValueAtTime(0.58, now);
      blastGain.gain.exponentialRampToValueAtTime(0.001, now + 1.95);

      blast.connect(blastFilter);
      blastFilter.connect(blastGain);
      blastGain.connect(master);
      blast.start(now);
      blast.stop(now + 2.0);
    };

    const destroy = () => {
      stopDrone(0.15);
      setTimeout(() => {
        if (ctx.state !== "closed") {
          ctx.close().catch(() => {});
        }
      }, 260);
    };

    return {
      get muted() {
        return muted;
      },
      toggleMute,
      playBounce,
      playPillBreak,
      playCrystalSpawn,
      playCrystalHit,
      playHeartShatter,
      startDrone,
      updateDrone,
      stopDrone,
      playExplosion,
      destroy,
    };
  }

  function startApexArkanoid() {
    if (window.__apexGameActive) return;
    window.__apexGameActive = true;
    let ended = false;

    const header = document.querySelector(".site-header");
    const main = document.querySelector("main");
    const stackSection = document.querySelector(".stack-section");
    const pillEls = Array.from(document.querySelectorAll(".stack-pill"));

    if (!pillEls.length || !stackSection) {
      window.__apexGameActive = false;
      return;
    }

    const sound = createSoundEngine();
    const headerH = header ? header.getBoundingClientRect().height : 68;
    const startScrollY = window.scrollY;
    const targetScrollY = Math.max(
      0,
      stackSection.getBoundingClientRect().top + window.scrollY - headerH + 2,
    );

    document.body.classList.add("apex-game-active");

    const canvas = document.createElement("canvas");
    canvas.className = "apex-game-canvas";
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    // Кнопка звука слева вверху (для всех устройств)
    const soundBtn = document.createElement("button");
    soundBtn.type = "button";
    soundBtn.className = "apex-sound-btn";
    soundBtn.setAttribute("aria-label", "Выключить звук");
    const renderSoundIcon = (isMuted) => {
      soundBtn.classList.toggle("is-muted", isMuted);
      soundBtn.setAttribute(
        "aria-label",
        isMuted ? "Включить звук" : "Выключить звук",
      );
      soundBtn.innerHTML = isMuted
        ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
        : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
    };
    renderSoundIcon(false);
    document.body.appendChild(soundBtn);

    // Крестик выхода справа вверху — отображается ТОЛЬКО на телефонах (CSS)
    const mobileExitBtn = document.createElement("button");
    mobileExitBtn.type = "button";
    mobileExitBtn.className = "apex-mobile-exit";
    mobileExitBtn.setAttribute("aria-label", "Выйти из игры");
    mobileExitBtn.textContent = "✕";
    document.body.appendChild(mobileExitBtn);

    let W = window.innerWidth;
    let H = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const isMobile = () => W < 768;

    const lockCursor = () => {
      if (isMobile() || ended) return;
      try {
        if (
          document.pointerLockElement !== canvas &&
          canvas.requestPointerLock
        ) {
          const res = canvas.requestPointerLock();
          if (res && typeof res.catch === "function") res.catch(() => {});
        }
      } catch {
        // Игнорируем отказ браузера
      }
    };

    const unlockCursor = () => {
      try {
        if (document.pointerLockElement && document.exitPointerLock) {
          document.exitPointerLock();
        }
      } catch {
        // Игнорируем
      }
    };

    let bricks = [];
    const syncBricks = () => {
      bricks = pillEls.map((el, i) => {
        const r = el.getBoundingClientRect();
        const prev = bricks[i];
        return {
          el,
          x: r.left,
          y: r.top,
          w: r.width,
          h: r.height,
          alive: prev ? prev.alive : true,
        };
      });
    };

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      syncBricks();
    };
    resize();

    // Сохраняем оригинальный HTML элементов, чьи тексты разбили на слова и случайные буквы
    const modifiedHtmlEls = [];
    let textTargets = []; // Слова и отдельные случайные буквы (бордерные дивы НЕ трогаем!)
    let uiTargets = []; // Видимые кнопки и пункты верхнего навбара

    const isElementVisible = (el) => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden")
        return false;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return false;
      const inHeader = Boolean(el.closest(".site-header"));
      return inHeader
        ? r.top >= -4 && r.bottom <= headerH + 8 && r.right > 0 && r.left < W
        : r.top >= headerH - 4 &&
            r.top < H - 10 &&
            r.bottom > headerH + 8 &&
            r.right > 0 &&
            r.left < W;
    };

    // Разбиваем текст на слова и случайные отдельные буквы (25% слов — по буквам, остальные — целыми словами)
    const splitWordsAndLetters = (el) => {
      modifiedHtmlEls.push({ el, html: el.innerHTML });
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeValue && node.nodeValue.trim().length > 0) {
          textNodes.push(node);
        }
      }

      const pieces = [];
      textNodes.forEach((tn) => {
        const parts = tn.nodeValue.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
            return;
          }

          // Часть слов дробим на случайные отдельные буквы, остальные оставляем словами
          const splitByLetters =
            part.length >= 3 && part.length <= 10 && Math.random() < 0.28;
          if (splitByLetters) {
            const wordWrap = document.createElement("span");
            wordWrap.style.whiteSpace = "nowrap";
            for (const ch of part) {
              const sp = document.createElement("span");
              sp.className = "apex-word-piece";
              sp.textContent = ch;
              wordWrap.appendChild(sp);
              pieces.push({ el: sp, isLetter: true });
            }
            frag.appendChild(wordWrap);
          } else {
            const sp = document.createElement("span");
            sp.className = "apex-word-piece";
            sp.textContent = part;
            frag.appendChild(sp);
            pieces.push({ el: sp, isLetter: false });
          }
        });
        tn.parentNode.replaceChild(frag, tn);
      });
      return pieces;
    };

    // Дивы с бордерами (.feature-card, .code-card, .cta-banner и т.д.) НЕ забираем целиком —
    // забираем только слова/буквы внутри них + кнопки + пункты верхнего навбара
    const collectVisibleTargets = () => {
      const mobile = isMobile();

      const textSelectors = [
        ".stack-section .eyebrow",
        ".section-head .section-title",
        ".section-head .section-desc",
        ".feature-card h3",
        ".feature-card p",
        ".synergy-text .tag-badge",
        ".synergy-text .section-title",
        ".synergy-text p",
        ".code-card .code-filename",
        ".code-card .metric-val",
        ".code-card .metric-label",
        ".cta-banner h2",
        ".cta-banner p",
        ".site-footer p",
      ];

      const rawTextItems = [];
      const seenTextEls = new Set();

      textSelectors.forEach((sel) => {
        document.querySelectorAll(sel).forEach((el) => {
          if (seenTextEls.has(el) || !isElementVisible(el)) return;
          seenTextEls.add(el);
          const pieces = splitWordsAndLetters(el);
          pieces.forEach(({ el: sp, isLetter }) => {
            const r = sp.getBoundingClientRect();
            if (
              r.width > 1 &&
              r.height > 1 &&
              r.top >= headerH - 4 &&
              r.bottom <= H + 8
            ) {
              rawTextItems.push({
                el: sp,
                isLetter,
                origX: r.left + r.width / 2,
                origY: r.top + r.height / 2,
                firstSide: Math.random() < 0.5 ? "left" : "right",
                phase: "idle",
                tearT: 0,
                x: 0,
                y: 0,
                vx: 0,
                vy: 0,
                rot: 0,
                vrot: 0,
                scale: 1,
                opacity: 1,
              });
            }
          });
        });
      });

      // Перемешиваем слова и буквы, ограничиваем число для стабильных 60 FPS
      for (let i = rawTextItems.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rawTextItems[i], rawTextItems[j]] = [rawTextItems[j], rawTextItems[i]];
      }
      const maxTextCount = mobile ? 75 : 115;
      const trimmedText = rawTextItems.slice(0, maxTextCount);

      // Отдельные буквы начинают срываться первыми (0.04..0.45), слова — до 0.88
      textTargets = trimmedText.map((item, idx) => ({
        ...item,
        triggerAt: item.isLetter
          ? 0.04 + (idx / Math.max(1, trimmedText.length)) * 0.42
          : 0.14 + (idx / Math.max(1, trimmedText.length)) * 0.74,
      }));

      // Кнопки и элементы верхнего навбара (отдельно для ПК и телефонов)
      const uiSelectors = mobile
        ? [".burger-btn", ".cta-banner .btn", ".hero-buttons .btn"]
        : [
            ".desktop-nav .nav-link",
            ".btn-outline-header",
            ".cta-banner .btn",
            ".hero-buttons .btn",
          ];

      const seenUi = new Set();
      const visibleUi = [];

      uiSelectors.forEach((sel) => {
        document.querySelectorAll(sel).forEach((el) => {
          if (seenUi.has(el) || !isElementVisible(el)) return;
          seenUi.add(el);
          const r = el.getBoundingClientRect();
          visibleUi.push({
            el,
            origX: r.left + r.width / 2,
            origY: r.top + r.height / 2,
            firstSide: Math.random() < 0.5 ? "left" : "right",
            phase: "idle",
            tearT: 0,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            rot: 0,
            vrot: 0,
            scale: 1,
            opacity: 1,
          });
        });
      });

      // Кнопки и навбар начинают улетать, когда чёрная дыра становится крупной (с 35% до 88%)
      for (let i = visibleUi.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [visibleUi[i], visibleUi[j]] = [visibleUi[j], visibleUi[i]];
      }
      uiTargets = visibleUi.map((item, idx) => ({
        ...item,
        triggerAt: 0.35 + (idx / Math.max(1, visibleUi.length)) * 0.52,
      }));
    };

    // Строгая монохромная платформа
    const paddle = {
      w: isMobile() ? Math.min(118, W * 0.31) : 140,
      h: 7,
      x: W / 2,
      y: H + 28, // Плавно выезжает снизу во время движения камеры
      targetY: H - (isMobile() ? 50 : 38),
      targetX: W / 2,
      recoil: 0,
    };

    const baseSpeed = isMobile() ? 4.8 : 7.6;
    const ball = {
      x: paddle.x,
      y: paddle.y - paddle.h / 2 - 9,
      r: isMobile() ? 7.5 : 8.5,
      vx: 0,
      vy: 0,
      attached: true,
      trail: [],
    };

    // Фаза "camera_intro" -> "pills" -> "crystal_intro" -> "explode_birth" -> "blackhole" -> "victory_split" | "defeat_explode"
    let phase = "camera_intro";
    let phaseStart = performance.now();
    const cameraDuration =
      Math.abs(targetScrollY - startScrollY) < 8 ? 360 : 680;

    const crystalMaxHp = isMobile() ? 6 : CRYSTAL_MAX_HP;

    const crystal = {
      hp: crystalMaxHp,
      maxHp: crystalMaxHp,
      x: W / 2,
      y: headerH + (isMobile() ? 118 : 152),
      size: isMobile() ? 38 : 48,
      hitCooldown: 0,
      flash: 0,
      halves: [
        { x: 0, y: 0, vx: -0.68, vy: -0.9, rot: 0, vrot: -0.0075, alpha: 1 },
        { x: 0, y: 0, vx: 0.68, vy: -0.9, rot: 0, vrot: 0.0075, alpha: 1 },
      ],
    };

    const blackhole = {
      radius: 0,
      minRadius: isMobile() ? 16 : 22,
      maxRadius: isMobile() ? 72 : 110,
      spin: 0,
      unstable: 0,
    };

    const particles = [];
    const waves = [];
    const explosionRays = [];
    let explosionDetonated = false;

    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
    const easeInCubic = (t) => t * t * t;
    const easeInOutCubic = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const triggerScreenShake = (heavy = false) => {
      if (!main) return;
      main.classList.remove("apex-shake-light", "apex-shake-heavy");
      void main.offsetWidth;
      main.classList.add(heavy ? "apex-shake-heavy" : "apex-shake-light");
    };

    const spawnParticles = (
      x,
      y,
      color,
      count = 12,
      speedMul = 1,
      gravity = 0.04,
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.65;
        const speed = (1.5 + Math.random() * 4.6) * speedMul;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          g: gravity,
          size: 2 + Math.random() * 3.6,
          life: 1,
          decay: 0.018 + Math.random() * 0.016,
          color,
        });
      }
    };

    const launchBall = () => {
      if (!ball.attached || ended || phase === "camera_intro") return;
      ball.attached = false;
      const dir = Math.random() > 0.5 ? 1 : -1;
      ball.vx = dir * baseSpeed * 0.48;
      ball.vy = -baseSpeed * 0.88;
      paddle.recoil = 3.2;
      sound.playBounce();
    };

    const keys = { left: false, right: false };

    const onPointerMove = (e) => {
      if (ended) return;
      if (document.pointerLockElement === canvas) {
        paddle.targetX += e.movementX;
        paddle.targetX = Math.max(
          paddle.w / 2 + 12,
          Math.min(W - paddle.w / 2 - 12, paddle.targetX),
        );
      } else if (e.pointerType !== "touch") {
        paddle.targetX = e.clientX;
      }
    };

    const onPointerDown = (e) => {
      if (ended) return;
      if (
        e.target.closest(".apex-sound-btn") ||
        e.target.closest(".apex-mobile-exit")
      )
        return;
      lockCursor();
      if (ball.attached) launchBall();
    };

    const onTouchStart = (e) => {
      if (e.touches.length) {
        e.preventDefault();
        paddle.targetX = e.touches[0].clientX;
        if (ball.attached) launchBall();
      }
    };

    const onTouchMove = (e) => {
      if (e.touches.length) {
        e.preventDefault();
        paddle.targetX = e.touches[0].clientX;
      }
    };

    const onKeyDown = (e) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        keys.left = true;
      }
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        keys.right = true;
      }
      if (e.code === "Space" || e.key === "ArrowUp") {
        e.preventDefault();
        launchBall();
      }
      if (e.key === "m" || e.key === "M" || e.key === "ь" || e.key === "Ь") {
        renderSoundIcon(sound.toggleMute());
      }
      if (e.key === "Escape" && document.pointerLockElement !== canvas) {
        abortGame();
      }
    };

    const onKeyUp = (e) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A")
        keys.left = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D")
        keys.right = false;
    };

    soundBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      renderSoundIcon(sound.toggleMute());
    });

    mobileExitBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      abortGame();
    });

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    lockCursor();

    const detachListeners = () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };

    const removeControls = () => {
      soundBtn.remove();
      mobileExitBtn.remove();
    };

    const restoreSplitHtml = () => {
      modifiedHtmlEls.forEach(({ el, html }) => {
        el.innerHTML = html;
      });
      modifiedHtmlEls.length = 0;
    };

    const resetDomImmediately = () => {
      pillEls.forEach((el) => el.classList.remove("apex-pill-destroyed"));
      [...textTargets, ...uiTargets].forEach((t) => {
        t.el.classList.remove("apex-sucked-el", "apex-restore-el");
        t.el.style.transform = "";
        t.el.style.transformOrigin = "";
        t.el.style.opacity = "";
        t.el.style.willChange = "";
      });
      restoreSplitHtml();
      if (main) main.classList.remove("apex-shake-light", "apex-shake-heavy");
      document.documentElement.classList.remove("apex-game-lock");
      document.body.classList.remove("apex-game-active");
    };

    const abortGame = () => {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(rafId);
      unlockCursor();
      detachListeners();
      removeControls();
      sound.destroy();
      canvas.remove();
      resetDomImmediately();
      window.__apexGameActive = false;
    };

    const finishVictory = () => {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(rafId);
      unlockCursor();
      detachListeners();
      removeControls();
      sound.destroy();

      canvas.style.transition = "opacity 0.6s ease";
      canvas.style.opacity = "0";

      pillEls.forEach((el) => el.classList.remove("apex-pill-destroyed"));
      [...textTargets, ...uiTargets].forEach((t) => {
        t.el.classList.add("apex-restore-el");
        t.el.style.transform = "";
        t.el.style.opacity = "";
      });

      setTimeout(() => {
        canvas.remove();
        [...textTargets, ...uiTargets].forEach((t) => {
          t.el.classList.remove("apex-sucked-el", "apex-restore-el");
          t.el.style.transformOrigin = "";
          t.el.style.willChange = "";
        });
        restoreSplitHtml();
        if (main) main.classList.remove("apex-shake-light", "apex-shake-heavy");
        document.documentElement.classList.remove("apex-game-lock");
        document.body.classList.remove("apex-game-active");
        window.__apexGameActive = false;
      }, 950);
    };

    const triggerBlackoutReset = () => {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(rafId);
      unlockCursor();
      detachListeners();
      removeControls();
      sound.destroy();

      const blackout = document.createElement("div");
      blackout.className = "apex-blackout-screen is-black";
      blackout.style.transition = "none";
      document.body.appendChild(blackout);
      void blackout.offsetWidth;
      blackout.style.transition = "";

      setTimeout(() => {
        canvas.remove();
        resetDomImmediately();
      }, 120);

      setTimeout(() => {
        blackout.classList.add("is-fading");
        setTimeout(() => {
          blackout.remove();
          window.__apexGameActive = false;
        }, 1250);
      }, BLACKOUT_DURATION);
    };

    // Физика отрыва (сначала один край — слева/справа случайно, затем второй) и полёт в чёрную дыру
    const updateTargetsPhysics = (
      list,
      bhX,
      bhY,
      bhR,
      timeProgress,
      forceAll,
      dt,
      isText,
    ) => {
      for (const t of list) {
        if (t.phase === "absorbed") continue;

        if (t.phase === "idle") {
          if (forceAll || timeProgress >= t.triggerAt) {
            t.phase = "tearing";
            t.tearT = 0;
            t.el.style.transformOrigin =
              t.firstSide === "left" ? "right center" : "left center";
            t.el.classList.add("apex-sucked-el");
            t.el.style.willChange = "transform, opacity";
          } else {
            continue;
          }
        }

        if (t.phase === "tearing") {
          const tearSpeed = forceAll ? 0.085 : isText ? 0.055 : 0.024;
          t.tearT = Math.min(1, t.tearT + tearSpeed * dt);

          const dx = bhX - t.origX;
          const dy = bhY - t.origY;
          const dist = Math.hypot(dx, dy) || 1;
          const dirSign = t.firstSide === "left" ? 1 : -1;

          const tilt = dirSign * (isText ? 24 : 16) * easeOutCubic(t.tearT);
          const jitter = (Math.random() - 0.5) * 2.4 * t.tearT;
          const pullDist = (isText ? 10 : 18) * easeInCubic(t.tearT);

          t.x = (dx / dist) * pullDist + jitter;
          t.y = (dy / dist) * pullDist + jitter;
          t.rot = tilt;

          t.el.style.transform = `translate3d(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px, 0) rotate(${t.rot.toFixed(1)}deg)`;

          if (t.tearT >= 1) {
            t.phase = "flying";
            t.el.style.transformOrigin = "center center";
            const kick = isText ? 2.5 : 1.7;
            t.vx = (dx / dist) * kick;
            t.vy = (dy / dist) * kick;
            t.vrot = dirSign * (isText ? 2.1 : 0.9);
          }
          continue;
        }

        if (t.phase === "flying") {
          const curX = t.origX + t.x;
          const curY = t.origY + t.y;
          const dx = bhX - curX;
          const dy = bhY - curY;
          const dist = Math.hypot(dx, dy) || 1;

          const accel =
            (forceAll ? 1.85 : isText ? 0.85 : 0.55) *
            (1 + (bhR / blackhole.maxRadius) * 0.9);
          t.vx += (dx / dist) * accel * dt;
          t.vy += (dy / dist) * accel * dt;

          const maxV = forceAll ? 28 : isText ? 19 : 14.5;
          const sp = Math.hypot(t.vx, t.vy);
          if (sp > maxV) {
            t.vx = (t.vx / sp) * maxV;
            t.vy = (t.vy / sp) * maxV;
          }

          t.x += t.vx * dt;
          t.y += t.vy * dt;
          t.rot += t.vrot * dt;

          const horizonZone = bhR * 1.45;
          if (dist < horizonZone) {
            const ratio = Math.max(0.05, dist / horizonZone);
            t.scale = ratio;
            t.opacity = Math.min(1, ratio * 1.2);
          } else {
            t.scale = 1;
            t.opacity = 1;
          }

          t.el.style.transform = `translate3d(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px, 0) rotate(${t.rot.toFixed(1)}deg) scale(${t.scale.toFixed(3)})`;
          t.el.style.opacity = `${t.opacity.toFixed(3)}`;

          if (dist < Math.max(14, bhR * 0.42)) {
            t.phase = "absorbed";
            t.el.style.opacity = "0";
            spawnParticles(bhX, bhY, "#93C5FD", isText ? 2 : 6, 0.85, 0);
          }
        }
      }
    };

    const drawBlackHole = (cx, cy, r, now, intensity = 1, unstable = 0) => {
      if (r <= 1) return;

      const jitterX = unstable > 0 ? (Math.random() - 0.5) * unstable * 12 : 0;
      const jitterY = unstable > 0 ? (Math.random() - 0.5) * unstable * 12 : 0;
      const pulseScale =
        unstable > 0 ? 1 + Math.sin(now * 0.036) * 0.065 * unstable : 1;
      const R = r * pulseScale;

      ctx.save();
      ctx.translate(cx + jitterX, cy + jitterY);
      ctx.rotate(-0.18);

      const haloR = R * 3.7;
      const halo = ctx.createRadialGradient(0, 0, R * 0.9, 0, 0, haloR);
      if (unstable > 0.35) {
        halo.addColorStop(
          0,
          `rgba(239, 68, 68, ${(0.3 * unstable + 0.25) * intensity})`,
        );
        halo.addColorStop(0.28, `rgba(99, 102, 241, ${0.35 * intensity})`);
        halo.addColorStop(0.58, `rgba(29, 99, 255, ${0.15 * intensity})`);
      } else {
        halo.addColorStop(0, `rgba(59, 130, 246, ${0.44 * intensity})`);
        halo.addColorStop(0.32, `rgba(29, 99, 255, ${0.22 * intensity})`);
        halo.addColorStop(0.65, `rgba(15, 23, 42, ${0.09 * intensity})`);
      }
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const drawLensedHalo = (dirY, outerMul, alphaMul) => {
        const g = ctx.createRadialGradient(
          0,
          dirY * R * 0.14,
          R * 0.94,
          0,
          dirY * R * 0.14,
          R * outerMul,
        );
        g.addColorStop(0, "rgba(255, 255, 255, 0)");
        g.addColorStop(
          0.08,
          `rgba(255, 255, 255, ${0.92 * alphaMul * intensity})`,
        );
        g.addColorStop(
          0.24,
          unstable > 0.45
            ? `rgba(248, 113, 113, ${0.68 * alphaMul * intensity})`
            : `rgba(147, 197, 253, ${0.74 * alphaMul * intensity})`,
        );
        g.addColorStop(
          0.55,
          `rgba(29, 99, 255, ${0.36 * alphaMul * intensity})`,
        );
        g.addColorStop(1, "rgba(29, 99, 255, 0)");

        ctx.beginPath();
        if (dirY < 0) {
          ctx.arc(0, -R * 0.08, R * outerMul, Math.PI * 1.04, Math.PI * 1.96);
          ctx.arc(0, -R * 0.02, R * 1.0, Math.PI * 1.96, Math.PI * 1.04, true);
        } else {
          ctx.arc(0, R * 0.08, R * outerMul, Math.PI * 0.04, Math.PI * 0.96);
          ctx.arc(0, R * 0.02, R * 1.0, Math.PI * 0.96, Math.PI * 0.04, true);
        }
        ctx.closePath();
        ctx.fillStyle = g;
        ctx.fill();
      };
      drawLensedHalo(-1, 1.76, 0.95);
      drawLensedHalo(1, 1.54, 0.7);
      ctx.restore();

      const drawAccretionHalf = (front) => {
        ctx.save();
        ctx.scale(1, 0.27);
        ctx.globalCompositeOperation = "lighter";

        const diskOuter = R * 3.15;
        const diskGrad = ctx.createRadialGradient(
          -R * 0.35,
          0,
          R * 1.02,
          0,
          0,
          diskOuter,
        );
        diskGrad.addColorStop(0, `rgba(255, 255, 255, ${0.8 * intensity})`);
        diskGrad.addColorStop(
          0.22,
          unstable > 0.45
            ? `rgba(251, 146, 60, ${0.55 * intensity})`
            : `rgba(147, 197, 253, ${0.6 * intensity})`,
        );
        diskGrad.addColorStop(0.55, `rgba(29, 99, 255, ${0.34 * intensity})`);
        diskGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.beginPath();
        if (front) {
          ctx.arc(0, 0, diskOuter, 0, Math.PI);
          ctx.arc(0, 0, R * 1.02, Math.PI, 0, true);
        } else {
          ctx.arc(0, 0, diskOuter, Math.PI, Math.PI * 2);
          ctx.arc(0, 0, R * 1.02, Math.PI * 2, Math.PI, true);
        }
        ctx.closePath();
        ctx.fillStyle = diskGrad;
        ctx.fill();

        const streamCount = 14;
        for (let i = 0; i < streamCount; i++) {
          const frac = i / (streamCount - 1);
          const rr = R * (1.14 + frac * 1.95);
          const rot = blackhole.spin * (1.85 - frac * 1.05) + i * 1.7;

          const startA = front ? 0.02 : Math.PI + 0.02;
          const endA = front ? Math.PI - 0.02 : Math.PI * 2 - 0.02;

          const grad = ctx.createLinearGradient(-rr, 0, rr, 0);
          const bright = (0.94 - frac * 0.58) * intensity;
          grad.addColorStop(0, `rgba(240, 249, 255, ${bright})`);
          grad.addColorStop(
            0.35,
            unstable > 0.5 && i % 3 === 0
              ? `rgba(248, 113, 113, ${bright * 0.85})`
              : `rgba(96, 165, 250, ${bright * 0.82})`,
          );
          grad.addColorStop(0.72, `rgba(29, 99, 255, ${bright * 0.45})`);
          grad.addColorStop(1, `rgba(30, 58, 138, ${bright * 0.18})`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(1.1, (4.8 - frac * 3.1) * (R / 68 + 0.45));
          ctx.setLineDash([
            rr * (0.36 + (i % 4) * 0.16),
            rr * (0.18 + (i % 2) * 0.12),
          ]);
          ctx.lineDashOffset = -rot * rr * 0.42;

          ctx.beginPath();
          ctx.arc(0, 0, rr, startA, endA);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();
      };

      drawAccretionHalf(false);

      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = "#000000";
      ctx.fill();

      ctx.save();
      ctx.shadowColor = unstable > 0.4 ? "#F87171" : "#93C5FD";
      ctx.shadowBlur = 18 + unstable * 20;
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.025, 0, Math.PI * 2);
      ctx.strokeStyle =
        unstable > 0.55 && Math.random() < 0.35
          ? `rgba(254, 202, 202, ${0.95 * intensity})`
          : `rgba(224, 242, 254, ${0.96 * intensity})`;
      ctx.lineWidth = Math.max(1.8, R * 0.036);
      ctx.stroke();
      ctx.restore();

      drawAccretionHalf(true);

      if (unstable > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const arcCount = Math.ceil(unstable * 6);
        for (let i = 0; i < arcCount; i++) {
          if (Math.random() > 0.65) continue;
          const a = Math.random() * Math.PI * 2;
          const len = R * (0.55 + Math.random() * 0.95 * unstable);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98);
          ctx.lineTo(
            Math.cos(a + 0.14) * (R + len * 0.5),
            Math.sin(a + 0.14) * (R + len * 0.5),
          );
          ctx.lineTo(
            Math.cos(a - 0.08) * (R + len),
            Math.sin(a - 0.08) * (R + len),
          );
          ctx.strokeStyle =
            i % 2 === 0
              ? `rgba(191, 219, 254, ${0.88 * unstable})`
              : `rgba(248, 113, 113, ${0.85 * unstable})`;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
    };

    const drawHeartCrystal = (cx, cy, s, now, alpha = 1) => {
      if (alpha <= 0) return;
      const pulse = 1 + Math.sin(now * 0.0055) * 0.035;
      const r = s * pulse;
      const hitsTaken = crystal.maxHp - crystal.hp;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.shadowColor = "#1D63FF";
      ctx.shadowBlur = crystal.flash > 0 ? 36 : 20;

      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.lineTo(-r * 0.46, -r * 0.96);
      ctx.lineTo(-r * 0.98, -r * 0.42);
      ctx.lineTo(-r * 0.82, r * 0.18);
      ctx.lineTo(0, r * 1.06);
      ctx.closePath();
      ctx.fillStyle =
        crystal.flash > 0
          ? "rgba(255, 255, 255, 0.95)"
          : "rgba(29, 99, 255, 0.88)";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.lineTo(r * 0.46, -r * 0.96);
      ctx.lineTo(r * 0.98, -r * 0.42);
      ctx.lineTo(r * 0.82, r * 0.18);
      ctx.lineTo(0, r * 1.06);
      ctx.closePath();
      ctx.fillStyle =
        crystal.flash > 0
          ? "rgba(224, 242, 254, 0.95)"
          : "rgba(96, 165, 250, 0.62)";
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle =
        crystal.flash > 0 ? "#FFFFFF" : "rgba(219, 234, 254, 0.94)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.lineTo(-r * 0.46, -r * 0.96);
      ctx.lineTo(-r * 0.98, -r * 0.42);
      ctx.lineTo(-r * 0.82, r * 0.18);
      ctx.lineTo(0, r * 1.06);
      ctx.lineTo(r * 0.82, r * 0.18);
      ctx.lineTo(r * 0.98, -r * 0.42);
      ctx.lineTo(r * 0.46, -r * 0.96);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.lineTo(0, r * 1.06);
      ctx.moveTo(-r * 0.46, -r * 0.96);
      ctx.lineTo(0, r * 0.12);
      ctx.lineTo(r * 0.46, -r * 0.96);
      ctx.stroke();

      if (hitsTaken > 0) {
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.8;
        ctx.shadowColor = "#93C5FD";
        ctx.shadowBlur = 10;

        for (let i = 0; i < hitsTaken; i++) {
          ctx.beginPath();
          if (i === 0) {
            ctx.moveTo(0, -r * 0.42);
            ctx.lineTo(-r * 0.12, -r * 0.02);
            ctx.lineTo(r * 0.1, r * 0.25);
          } else if (i === 1) {
            ctx.moveTo(r * 0.1, r * 0.25);
            ctx.lineTo(-r * 0.1, r * 0.62);
            ctx.lineTo(0, r * 1.06);
          } else if (i === 2) {
            ctx.moveTo(-r * 0.12, -r * 0.02);
            ctx.lineTo(-r * 0.65, -r * 0.2);
            ctx.moveTo(r * 0.1, r * 0.25);
            ctx.lineTo(r * 0.62, r * 0.1);
          } else if (i === 3) {
            ctx.moveTo(-r * 0.12, -r * 0.02);
            ctx.lineTo(-r * 0.44, -r * 0.72);
            ctx.moveTo(0, -r * 0.42);
            ctx.lineTo(r * 0.38, -r * 0.76);
          } else if (i === 4) {
            ctx.moveTo(-r * 0.1, r * 0.62);
            ctx.lineTo(-r * 0.56, r * 0.34);
            ctx.moveTo(r * 0.1, r * 0.25);
            ctx.lineTo(r * 0.48, r * 0.54);
          }
          ctx.stroke();
        }
      }

      ctx.restore();
    };

    const drawBrokenHeartHalves = (r) => {
      crystal.halves.forEach((half, idx) => {
        const sign = idx === 0 ? -1 : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, half.alpha);
        ctx.translate(half.x, half.y);
        ctx.rotate(half.rot);
        ctx.shadowColor = "#1D63FF";
        ctx.shadowBlur = 18;

        ctx.beginPath();
        ctx.moveTo(0, -r * 0.42);
        ctx.lineTo(sign * r * 0.46, -r * 0.96);
        ctx.lineTo(sign * r * 0.98, -r * 0.42);
        ctx.lineTo(sign * r * 0.82, r * 0.18);
        ctx.lineTo(0, r * 1.06);
        ctx.lineTo(-sign * r * 0.1, r * 0.62);
        ctx.lineTo(sign * r * 0.1, r * 0.25);
        ctx.lineTo(-sign * r * 0.12, -r * 0.02);
        ctx.closePath();

        ctx.fillStyle =
          idx === 0 ? "rgba(29, 99, 255, 0.92)" : "rgba(96, 165, 250, 0.72)";
        ctx.fill();
        ctx.strokeStyle = "rgba(224, 242, 254, 0.96)";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.restore();
      });
    };

    let lastTime = performance.now();

    const loop = (now) => {
      if (ended) return;
      const dt = Math.min(2, (now - lastTime) / 16.667);
      lastTime = now;

      ctx.clearRect(0, 0, W, H);

      const mobile = isMobile();
      crystal.x = W / 2;
      const targetCrystalY = headerH + (mobile ? 118 : 152);
      crystal.size = mobile ? 36 : 46;
      blackhole.minRadius = mobile ? 16 : 22;
      blackhole.maxRadius = mobile ? 72 : 110;
      blackhole.spin += (0.032 + blackhole.unstable * 0.085) * dt;

      paddle.w = mobile ? Math.min(118, W * 0.31) : 140;
      paddle.targetY = H - (mobile ? 50 : 38);

      // 0. Плавный наезд камеры к позиции платформы и блока плашек
      if (phase === "camera_intro") {
        const t = Math.min(1, (now - phaseStart) / cameraDuration);
        const p = easeInOutCubic(t);

        window.scrollTo({
          top: startScrollY + (targetScrollY - startScrollY) * p,
          behavior: "instant",
        });

        // Платформа плавно выезжает снизу к своей рабочей высоте
        paddle.y = H + 28 + (paddle.targetY - (H + 28)) * easeOutCubic(t);
        paddle.x = W / 2;
        paddle.targetX = W / 2;
        ball.x = paddle.x;
        ball.y = paddle.y - paddle.h / 2 - ball.r - 3;

        if (t >= 1) {
          window.scrollTo({ top: targetScrollY, behavior: "instant" });
          document.documentElement.classList.add("apex-game-lock");
          syncBricks();
          phase = "pills";
          phaseStart = now;
        }
      } else {
        paddle.y = paddle.targetY;
        const keySpeed = mobile ? 9.5 : 12.5;
        if (keys.left) paddle.targetX -= keySpeed * dt;
        if (keys.right) paddle.targetX += keySpeed * dt;

        paddle.targetX = Math.max(
          paddle.w / 2 + 12,
          Math.min(W - paddle.w / 2 - 12, paddle.targetX),
        );
        paddle.x += (paddle.targetX - paddle.x) * Math.min(1, 0.38 * dt);
        if (paddle.recoil > 0) paddle.recoil *= Math.pow(0.74, dt);
      }

      // 2. Шарик
      const ballActivePhase =
        phase === "camera_intro" ||
        phase === "pills" ||
        phase === "crystal_intro" ||
        phase === "explode_birth" ||
        phase === "blackhole";

      if (ballActivePhase && phase !== "camera_intro") {
        if (ball.attached) {
          ball.x = paddle.x;
          ball.y = paddle.y - paddle.h / 2 - ball.r - 3;
        } else {
          if (phase === "blackhole" && blackhole.radius > 10) {
            const gdx = crystal.x - ball.x;
            const gdy = crystal.y - ball.y;
            const gdist = Math.hypot(gdx, gdy);
            const pullRange = mobile ? 185 : 380;

            if (gdist > crystal.size + 14 && gdist < pullRange) {
              const pullStrength = mobile
                ? 0.03 + blackhole.unstable * 0.04
                : 0.14 + blackhole.unstable * 0.16;
              const pull =
                pullStrength *
                (blackhole.radius / blackhole.maxRadius) *
                (1 - gdist / pullRange);

              ball.vx += (gdx / gdist) * pull * dt;
              ball.vy += (gdy / gdist) * pull * dt;

              const sp = Math.hypot(ball.vx, ball.vy);
              const maxSp = baseSpeed * 1.48;
              if (sp > maxSp) {
                ball.vx = (ball.vx / sp) * maxSp;
                ball.vy = (ball.vy / sp) * maxSp;
              }
            }
          }

          ball.trail.push({ x: ball.x, y: ball.y });
          if (ball.trail.length > 9) ball.trail.shift();

          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;

          if (ball.x - ball.r < 0) {
            ball.x = ball.r;
            ball.vx = Math.abs(ball.vx);
          } else if (ball.x + ball.r > W) {
            ball.x = W - ball.r;
            ball.vx = -Math.abs(ball.vx);
          }

          if (ball.y - ball.r < headerH) {
            ball.y = headerH + ball.r;
            ball.vy = Math.abs(ball.vy);
          }

          if (ball.y - ball.r > H + 10) {
            ball.trail = [];
            ball.attached = true;
            ball.vx = 0;
            ball.vy = 0;
          }

          const pLeft = paddle.x - paddle.w / 2;
          const pRight = paddle.x + paddle.w / 2;
          const pTop = paddle.y - paddle.h / 2;

          if (
            ball.vy > 0 &&
            ball.y + ball.r >= pTop &&
            ball.y - ball.r <= paddle.y + paddle.h / 2 + 5 &&
            ball.x + ball.r >= pLeft &&
            ball.x - ball.r <= pRight
          ) {
            const hitPos = (ball.x - paddle.x) / (paddle.w / 2);
            const speed = Math.min(
              Math.hypot(ball.vx, ball.vy) * 1.01,
              baseSpeed * 1.44,
            );
            const angle = hitPos * (Math.PI / 3);
            ball.vx = Math.sin(angle) * speed;
            ball.vy = -Math.cos(angle) * speed;
            ball.y = pTop - ball.r - 1;
            paddle.recoil = 3.2;
            sound.playBounce();
          }
        }
      }

      // 3. Фаза 1: Разбиваем плашки на мелкие синие точки-осколки
      if (phase === "pills" && !ball.attached) {
        for (const b of bricks) {
          if (!b.alive) continue;
          if (
            ball.x + ball.r > b.x &&
            ball.x - ball.r < b.x + b.w &&
            ball.y + ball.r > b.y &&
            ball.y - ball.r < b.y + b.h
          ) {
            b.alive = false;
            b.el.classList.add("apex-pill-destroyed");

            const ox = Math.min(
              ball.x + ball.r - b.x,
              b.x + b.w - (ball.x - ball.r),
            );
            const oy = Math.min(
              ball.y + ball.r - b.y,
              b.y + b.h - (ball.y - ball.r),
            );
            if (ox < oy) ball.vx *= -1;
            else ball.vy *= -1;

            const cx = b.x + b.w / 2;
            const cy = b.y + b.h / 2;
            spawnParticles(cx, cy, "#1D63FF", 12, 0.95, 0.04);
            spawnParticles(cx, cy, "#60A5FA", 6, 0.75, 0.04);
            spawnParticles(cx, cy, "#0A0A0A", 5, 0.8, 0.04);

            sound.playPillBreak();
            if (navigator.vibrate) navigator.vibrate(10);
            break;
          }
        }

        if (bricks.every((b) => !b.alive)) {
          collectVisibleTargets();
          phase = "crystal_intro";
          phaseStart = now;
          crystal.y = headerH - 80;
        }
      }

      // 4. Фаза 2a: Плавное появление сердца-кристалла сверху
      if (phase === "crystal_intro") {
        const t = Math.min(1, (now - phaseStart) / 1450);
        const p = easeOutCubic(t);
        crystal.y = headerH - 80 + (targetCrystalY - (headerH - 80)) * p;
        drawHeartCrystal(crystal.x, crystal.y, crystal.size, now, p);

        if (t >= 1) {
          phase = "explode_birth";
          phaseStart = now;
          crystal.flash = 16;
          triggerScreenShake(true);
          sound.playCrystalSpawn();
          sound.startDrone();
          waves.push({
            x: crystal.x,
            y: crystal.y,
            r: 14,
            maxR: Math.max(W, H) * 0.55,
            life: 1,
            color: "rgba(147, 197, 253,",
          });
          spawnParticles(crystal.x, crystal.y, "#60A5FA", 22, 1.35, 0.03);
          if (navigator.vibrate) navigator.vibrate([20, 30, 40]);
        }
      }

      // 5. Фаза 2b: Взрыв и рождение чёрной дыры внутри сердца
      if (phase === "explode_birth") {
        const t = Math.min(1, (now - phaseStart) / 560);
        crystal.y = targetCrystalY;
        blackhole.radius = blackhole.minRadius * easeOutCubic(t);

        drawBlackHole(crystal.x, crystal.y, blackhole.radius, now, t, 0);
        drawHeartCrystal(crystal.x, crystal.y, crystal.size, now, 1);

        if (crystal.flash > 0) crystal.flash = Math.max(0, crystal.flash - dt);

        if (t >= 1) {
          phase = "blackhole";
          phaseStart = now;
        }
      }

      // 6. Фаза 3: Чёрная дыра растёт 60с (слова/буквы -> кнопки/навбар, бордерные дивы целы)
      if (phase === "blackhole") {
        const elapsed = now - phaseStart;
        const progress = Math.min(1, elapsed / BLACKHOLE_DURATION);
        const remaining = Math.max(0, BLACKHOLE_DURATION - elapsed);

        blackhole.unstable =
          remaining <= UNSTABLE_WINDOW
            ? Math.min(1, 1 - remaining / UNSTABLE_WINDOW)
            : 0;

        sound.updateDrone(progress, blackhole.unstable);

        crystal.y = targetCrystalY;
        blackhole.radius =
          blackhole.minRadius +
          (blackhole.maxRadius - blackhole.minRadius) *
            Math.pow(progress, 0.85);

        if (crystal.hitCooldown > 0)
          crystal.hitCooldown = Math.max(0, crystal.hitCooldown - dt);
        if (crystal.flash > 0) crystal.flash = Math.max(0, crystal.flash - dt);

        if (blackhole.unstable > 0) {
          if (Math.random() < 0.05 + blackhole.unstable * 0.09) {
            waves.push({
              x: crystal.x,
              y: crystal.y,
              r: blackhole.radius * 0.9,
              maxR: blackhole.radius * (2.6 + blackhole.unstable * 1.5),
              life: 0.88,
              color:
                blackhole.unstable > 0.5
                  ? "rgba(248, 113, 113,"
                  : "rgba(147, 197, 253,",
            });
            triggerScreenShake(blackhole.unstable > 0.6);
          }
          if (Math.random() < 0.3 * blackhole.unstable) {
            spawnParticles(
              crystal.x + (Math.random() - 0.5) * blackhole.radius,
              crystal.y + (Math.random() - 0.5) * blackhole.radius,
              blackhole.unstable > 0.5 ? "#F87171" : "#93C5FD",
              3,
              1.2,
              0.01,
            );
          }
        }

        // Сначала улетают случайные буквы и слова, затем — кнопки и верхний навбар
        updateTargetsPhysics(
          textTargets,
          crystal.x,
          crystal.y,
          blackhole.radius,
          progress,
          false,
          dt,
          true,
        );
        updateTargetsPhysics(
          uiTargets,
          crystal.x,
          crystal.y,
          blackhole.radius,
          progress,
          false,
          dt,
          false,
        );

        if (!ball.attached && crystal.hitCooldown === 0) {
          const dist = Math.hypot(ball.x - crystal.x, ball.y - crystal.y);
          if (dist < ball.r + crystal.size * 0.98) {
            crystal.hp -= 1;
            crystal.hitCooldown = 22;
            crystal.flash = 14;

            const nx = (ball.x - crystal.x) / (dist || 1);
            const ny = (ball.y - crystal.y) / (dist || 1);
            const sp = Math.hypot(ball.vx, ball.vy);
            ball.vx = nx * sp;
            ball.vy = ny * sp;
            if (Math.abs(ball.vy) < 2.2) ball.vy = ball.vy >= 0 ? 3 : -3;

            spawnParticles(crystal.x, crystal.y, "#60A5FA", 16, 1.15, 0.03);
            spawnParticles(crystal.x, crystal.y, "#FFFFFF", 8, 0.9, 0.03);
            waves.push({
              x: crystal.x,
              y: crystal.y,
              r: crystal.size * 0.5,
              maxR: crystal.size * 3.8,
              life: 1,
              color: "rgba(147, 197, 253,",
            });
            if (navigator.vibrate) navigator.vibrate([14, 22, 18]);

            if (crystal.hp <= 0) {
              // Мгновенный срез гула в полную тишину (30 мс без щелчка)
              sound.stopDrone(0.03);
              phase = "victory_split";
              phaseStart = now;
              crystal.halves[0] = {
                x: crystal.x - 4,
                y: crystal.y,
                vx: -0.68,
                vy: -0.9,
                rot: -0.04,
                vrot: -0.0075,
                alpha: 1,
              };
              crystal.halves[1] = {
                x: crystal.x + 4,
                y: crystal.y,
                vx: 0.68,
                vy: -0.9,
                rot: 0.04,
                vrot: 0.0075,
                alpha: 1,
              };
              spawnParticles(crystal.x, crystal.y, "#1D63FF", 26, 1.15, 0.025);
              spawnParticles(crystal.x, crystal.y, "#93C5FD", 16, 0.9, 0.02);
              waves.push({
                x: crystal.x,
                y: crystal.y,
                r: 18,
                maxR: Math.max(W, H) * 0.55,
                life: 1,
                color: "rgba(147, 197, 253,",
              });
            } else {
              sound.playCrystalHit(crystal.maxHp - crystal.hp);
              if (navigator.vibrate) navigator.vibrate([14, 22, 18]);
            }
          }
        }

        drawBlackHole(
          crystal.x,
          crystal.y,
          blackhole.radius,
          now,
          1,
          blackhole.unstable,
        );
        drawHeartCrystal(crystal.x, crystal.y, crystal.size, now, 1);

        if (progress >= 1 && phase === "blackhole") {
          phase = "defeat_explode";
          phaseStart = now;
          explosionDetonated = false;
          explosionRays.length = 0;
          for (let i = 0; i < 36; i++) {
            explosionRays.push({
              angle: (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.12,
              width: 0.016 + Math.random() * 0.036,
              speed: 0.72 + Math.random() * 0.65,
            });
          }
          triggerScreenShake(true);
        }
      }

      // 7. Победа: схлопывание дыры + долгое падение двух половинок сердца до самого низа
      // 7. Победа: тихое схлопывание дыры + медленное падение и постепенное исчезновение половинок сердца
      if (phase === "victory_split") {
        const elapsed = now - phaseStart;
        const bhCollapse = Math.max(0, 1 - elapsed / 1100);

        if (bhCollapse > 0) {
          blackhole.spin += 0.15 * dt;
          drawBlackHole(
            crystal.x,
            crystal.y,
            blackhole.radius * easeInCubic(bhCollapse),
            now,
            bhCollapse,
            0,
          );
        }

        const startY = crystal.y;
        const endY = H - crystal.size * 0.3;
        const totalDist = Math.max(1, endY - startY);

        crystal.halves.forEach((h) => {
          h.vy += 0.0155 * dt;
          h.vx *= Math.pow(0.996, dt);
          h.x += h.vx * dt;
          h.y += h.vy * dt;
          h.rot += h.vrot * dt;

          // Постоянное плавное затухание по мере приближения к нижнему краю
          const fallProgress = Math.max(
            0,
            Math.min(1, (h.y - startY) / totalDist),
          );
          h.alpha = Math.max(0, 1 - Math.pow(fallProgress, 1.1));
        });
        drawBrokenHeartHalves(crystal.size);

        const bothFaded = crystal.halves.every(
          (h) => h.alpha <= 0.01 || h.y > H + crystal.size,
        );
        if (bothFaded && bhCollapse <= 0) {
          finishVictory();
          return;
        }
      }

      // 8. Поражение: сжатие -> мощнейший взрыв со звуком -> 3с чёрного экрана
      // 8. Поражение: сжатие -> беззвучный сверхмощный взрыв -> мгновенный чёрный экран на 3с
      if (phase === "defeat_explode") {
        const elapsed = now - phaseStart;
        const pinchEnd = 680;
        const blastEnd = pinchEnd + 240; // ~0.24 сек ослепительной вспышки и сразу темнота

        updateTargetsPhysics(
          textTargets,
          crystal.x,
          crystal.y,
          blackhole.maxRadius,
          1,
          true,
          dt * 1.4,
          true,
        );
        updateTargetsPhysics(
          uiTargets,
          crystal.x,
          crystal.y,
          blackhole.maxRadius,
          1,
          true,
          dt * 1.4,
          false,
        );

        if (elapsed < pinchEnd) {
          const pt = elapsed / pinchEnd;
          sound.updateDrone(1, 1);
          blackhole.spin += 0.32 * dt;
          const pinchR = blackhole.maxRadius * (1 - easeInCubic(pt) * 0.85);
          drawBlackHole(crystal.x, crystal.y, pinchR, now, 1 + pt * 0.9, 1);

          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const coreG = ctx.createRadialGradient(
            crystal.x,
            crystal.y,
            0,
            crystal.x,
            crystal.y,
            pinchR * 2.4,
          );
          coreG.addColorStop(0, `rgba(255, 255, 255, ${pt})`);
          coreG.addColorStop(0.45, `rgba(147, 197, 253, ${pt * 0.75})`);
          coreG.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = coreG;
          ctx.beginPath();
          ctx.arc(crystal.x, crystal.y, pinchR * 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          if (!explosionDetonated) {
            explosionDetonated = true;
            // Полный срез звука в тишину прямо в момент взрыва
            sound.stopDrone(0.015);
            triggerScreenShake(true);
            spawnParticles(crystal.x, crystal.y, "#FFFFFF", 75, 5.2, 0.01);
            spawnParticles(crystal.x, crystal.y, "#60A5FA", 60, 4.4, 0.01);
            waves.push({
              x: crystal.x,
              y: crystal.y,
              r: 24,
              maxR: Math.hypot(W, H) * 1.4,
              life: 1,
              color: "rgba(255, 255, 255,",
            });
            waves.push({
              x: crystal.x,
              y: crystal.y,
              r: 14,
              maxR: Math.hypot(W, H) * 1.15,
              life: 1,
              color: "rgba(96, 165, 250,",
            });
            if (navigator.vibrate) navigator.vibrate(140);
          }

          const bt = Math.min(1, (elapsed - pinchEnd) / (blastEnd - pinchEnd));
          const blastR = Math.hypot(W, H) * 1.5 * easeOutCubic(bt);

          ctx.save();
          ctx.translate(crystal.x, crystal.y);
          ctx.globalCompositeOperation = "lighter";

          explosionRays.forEach((ray) => {
            const len = blastR * ray.speed;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, len, ray.angle - ray.width, ray.angle + ray.width);
            ctx.closePath();
            ctx.fillStyle = "rgba(224, 242, 254, 0.75)";
            ctx.fill();
          });

          const fireball = ctx.createRadialGradient(0, 0, 0, 0, 0, blastR);
          fireball.addColorStop(0, "rgba(255, 255, 255, 1)");
          fireball.addColorStop(0.35, "rgba(191, 219, 254, 0.95)");
          fireball.addColorStop(0.7, "rgba(59, 130, 246, 0.75)");
          fireball.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = fireball;
          ctx.beginPath();
          ctx.arc(0, 0, blastR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Ослепляющая вспышка прямо перед отключением экрана
          ctx.save();
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, bt * 1.35)})`;
          ctx.fillRect(0, 0, W, H);
          ctx.restore();

          if (bt >= 1) {
            triggerBlackoutReset();
            return;
          }
        }
      }

      // 9. Ударные волны
      for (let i = waves.length - 1; i >= 0; i--) {
        const sw = waves[i];
        sw.r += (sw.maxR - sw.r) * 0.12 * dt;
        sw.life -= 0.028 * dt;
        if (sw.life <= 0) {
          waves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.strokeStyle = `${sw.color || "rgba(147, 197, 253,"} ${sw.life * 0.9})`;
        ctx.lineWidth = 3.2 * sw.life;
        ctx.stroke();
        ctx.restore();
      }

      // 10. Точки-осколки
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.g * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 11. Строгая платформа и шарик
      if (phase !== "defeat_explode") {
        const px = paddle.x - paddle.w / 2;
        const py = paddle.y - paddle.h / 2 + paddle.recoil;
        ctx.save();
        ctx.fillStyle = "#0A0A0A";
        ctx.fillRect(px, py, paddle.w, paddle.h);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, paddle.w - 1, paddle.h - 1);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(paddle.x - 1, py + 1.5, 2, paddle.h - 3);
        ctx.restore();
      }

      if (ballActivePhase) {
        for (let i = 0; i < ball.trail.length; i++) {
          const pt = ball.trail[i];
          const ratio = (i + 1) / ball.trail.length;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ball.r * ratio * 0.7, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(29, 99, 255, ${ratio * 0.3})`;
          ctx.fill();
        }

        ctx.save();
        ctx.shadowColor = "#1D63FF";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fillStyle = "#1D63FF";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ball.x - 2, ball.y - 2, ball.r * 0.34, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
  }
})();
