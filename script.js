
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const CONFIG = {
    startingBalance: 10000,
    maxBalance: 1000000,
    bonusAmount: 500,
    balanceKey: "vortex_demo_balance",
    inventoryKey: "vortex_inventory",
    bestKey: "vortex_gift_best",
    bonusKey: "vortex_bonus_date",
    seasonKey: "vortex_season",
    taskKey: "vortex_merge_task_claimed",
    taskProgressKey: "vortex_merge_task_progress",
    taskStatsKey: "vortex_tasks_v2"
  };

  const GIFT_LEVELS = [
    { name: "Подарок", icon: "🎁", score: 2 },
    { name: "Бант", icon: "🎀", score: 4 },
    { name: "Коробка", icon: "🎁", score: 8 },
    { name: "Подарок", icon: "🎀", score: 16 },
    { name: "Сундук", icon: "🧰", score: 32 },
    { name: "Корона", icon: "👑", score: 64 },
    { name: "Алмаз", icon: "💎", score: 128 },
    { name: "Кристалл", icon: "🔮", score: 256 }
  ];

  const GAMES = [
    ["gift-merge", "🎁", "Gift Merge", "Объединяй подарки", "gift", "gift-merge.webp"],
    ["upgrade", "💎", "Upgrade", "Улучшай предметы", "upgrade", "upgrade.webp"],
    ["road", "🏁", "Road Challenge", "Проверь реакцию", "road", "road-challenge.webp"],
    ["ocean", "🌊", "Ocean Quest", "Морское приключение", "ocean", "ocean-quest.webp"],
    ["plinko", "🔵", "Plinko Puzzle", "Головоломка", "plinko", "plinko-puzzle.webp"],
    ["minefield", "🧩", "Minefield", "Найди безопасный путь", "mine", "minefield.webp"],
    ["cards", "🃏", "Card Master", "Карточная стратегия", "cards", "card-master.webp"],
    ["snowball", "❄️", "Snowball", "Зимнее испытание", "snow", "snowball.webp"],
    ["tower", "🏗️", "Tower Build", "Построй башню", "tower", "tower-build.webp"]
  ];

  const TASKS = [
    {
      id: "merge_1",
      title: "Первое объединение",
      description: "Объедини два одинаковых подарка",
      icon: "🎁",
      stat: "merges",
      target: 1,
      reward: 10
    },
    {
      id: "merge_5",
      title: "Начало коллекции",
      description: "Выполни 5 объединений",
      icon: "🎀",
      stat: "merges",
      target: 5,
      reward: 25
    },
    {
      id: "merge_15",
      title: "Мастер объединений",
      description: "Выполни 15 объединений",
      icon: "💎",
      stat: "merges",
      target: 15,
      reward: 60
    },
    {
      id: "level_3",
      title: "Новый уровень",
      description: "Создай подарок третьего уровня",
      icon: "🎁",
      stat: "maxLevel",
      target: 3,
      reward: 15
    },
    {
      id: "level_5",
      title: "Редкая находка",
      description: "Открой предмет пятого уровня",
      icon: "🧰",
      stat: "maxLevel",
      target: 5,
      reward: 35,
      itemReward: {
        name: "Серебряный сундук",
        icon: "🧰",
        level: 5,
        rarity: "rare"
      }
    },
    {
      id: "moves_30",
      title: "Не останавливайся",
      description: "Сделай 30 игровых ходов",
      icon: "⚡",
      stat: "moves",
      target: 30,
      reward: 75
    },
    {
      id: "rare_3",
      title: "Охотник за редкостями",
      description: "Открой 3 редких предмета",
      icon: "👑",
      stat: "rareItems",
      target: 3,
      reward: 100
    },
    {
      id: "collection_5",
      title: "Коллекционер",
      description: "Добавь 5 предметов в коллекцию",
      icon: "💠",
      stat: "collectedItems",
      target: 5,
      reward: 100,
      itemReward: {
        name: "Кристалл коллекционера",
        icon: "🔮",
        level: 8,
        rarity: "epic"
      }
    }
  ];

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  const elements = {
    app: $("#app"),
    toast: $("#toast"),
    season: $("#seasonButton"),
    profile: $("#profileButton")
  };

  let mode = "demo";
  let activeTab = "games";
  let balance = loadNumber(
    CONFIG.balanceKey,
    CONFIG.startingBalance
  );

  let inventory = loadArray(CONFIG.inventoryKey);
  let bestScore = loadNumber(CONFIG.bestKey, 0);
  let toastTimer = 0;
  let gameSession = null;

  function safeGet(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeSet(key, value) {
    try {
      localStorage.setItem(key, String(value));
      return true;
    } catch {
      showToast("Не удалось сохранить данные");
      return false;
    }
  }

  function loadNumber(key, fallback) {
    const raw = safeGet(key);

    if (raw === null || raw.trim() === "") {
      return fallback;
    }

    const value = Number(raw);

    return Number.isFinite(value) && value >= 0
      ? value
      : fallback;
  }

  function loadArray(key) {
    try {
      const parsed = JSON.parse(safeGet(key) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function loadBoolean(key, fallback = false) {
    const value = safeGet(key);

    return value === null
      ? fallback
      : value === "true";
  }

  function loadTaskStats() {
    const defaults = {
      merges: 0,
      moves: 0,
      maxLevel: 0,
      rareItems: 0,
      collectedItems: 0,
      claimed: []
    };

    try {
      const saved = JSON.parse(
        safeGet(CONFIG.taskStatsKey) || "null"
      );

      if (!saved || typeof saved !== "object") {
        return defaults;
      }

      return {
        ...defaults,
        ...saved,
        claimed: Array.isArray(saved.claimed)
          ? saved.claimed
          : []
      };
    } catch {
      return defaults;
    }
  }

  const taskStats = loadTaskStats();

  if (loadBoolean(CONFIG.taskKey, false)) {
    if (!taskStats.claimed.includes("merge_1")) {
      taskStats.claimed.push("merge_1");
    }
  }

  if (
    loadNumber(CONFIG.taskProgressKey, 0) >= 1 &&
    taskStats.merges < 1
  ) {
    taskStats.merges = 1;
    taskStats.maxLevel = Math.max(taskStats.maxLevel, 3);
  }

  function saveTaskStats() {
    safeSet(
      CONFIG.taskStatsKey,
      JSON.stringify(taskStats)
    );
  }

  function saveInventory() {
    safeSet(
      CONFIG.inventoryKey,
      JSON.stringify(inventory)
    );
  }

  function formatNumber(value) {
    return Math.floor(value).toLocaleString("ru-RU");
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function showToast(message) {
    if (!elements.toast) return;

    elements.toast.textContent = message;
    elements.toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      elements.toast.classList.remove("show");
    }, 2400);
  }

  // Стили анимации награды добавляются автоматически.
  function installRewardAnimation() {
    if ($("#vortexRewardAnimationStyles")) return;

    const style = document.createElement("style");

    style.id = "vortexRewardAnimationStyles";

    style.textContent = `
      .vortex-reward-float {
        position: fixed;
        z-index: 99999;
        pointer-events: none;
        color: #ffe58a;
        font-size: 25px;
        font-weight: 900;
        white-space: nowrap;
        text-shadow:
          0 0 8px rgba(255, 207, 74, .8),
          0 0 22px rgba(255, 174, 40, .55);
        animation: vortexRewardFloat 1.35s ease-out forwards;
      }

      .vortex-reward-particle {
        position: fixed;
        z-index: 99998;
        pointer-events: none;
        font-size: 17px;
        filter: drop-shadow(0 0 7px rgba(255, 210, 80, .8));
        animation: vortexRewardParticle .95s ease-out forwards;
      }

      .vortex-balance-pop {
        animation: vortexBalancePop .55s cubic-bezier(.2, 1.5, .4, 1);
        transform-origin: center;
      }

      @keyframes vortexRewardFloat {
        0% {
          opacity: 0;
          transform: translate(-50%, 12px) scale(.65);
        }
        18% {
          opacity: 1;
          transform: translate(-50%, 0) scale(1.12);
        }
        72% {
          opacity: 1;
          transform: translate(-50%, -42px) scale(1);
        }
        100% {
          opacity: 0;
          transform: translate(-50%, -66px) scale(.9);
        }
      }

      @keyframes vortexRewardParticle {
        0% {
          opacity: 0;
          transform: translate(0, 0) scale(.4) rotate(0deg);
        }
        15% {
          opacity: 1;
          transform: translate(0, 0) scale(1.15);
        }
        100% {
          opacity: 0;
          transform: translate(var(--vortex-dx), var(--vortex-dy))
            scale(.25) rotate(150deg);
        }
      }

      @keyframes vortexBalancePop {
        0% { transform: scale(1); }
        35% { transform: scale(1.16); }
        65% { transform: scale(.96); }
        100% { transform: scale(1); }
      }

      @media (prefers-reduced-motion: reduce) {
        .vortex-reward-float,
        .vortex-reward-particle,
        .vortex-balance-pop {
          animation-duration: .01ms !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function animateStarReward(amount) {
    if (!amount || amount <= 0) return;

    const anchor = $("#balanceValue");

    let centerX = window.innerWidth / 2;
    let centerY = window.innerHeight * 0.35;

    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      centerX = rect.left + rect.width / 2;
      centerY = rect.top + rect.height / 2;
    }

    const reward = document.createElement("div");

    reward.className = "vortex-reward-float";
    reward.textContent = `+${formatNumber(amount)} ⭐`;
    reward.style.left = `${centerX}px`;
    reward.style.top = `${centerY - 12}px`;

    document.body.appendChild(reward);

    setTimeout(() => reward.remove(), 1500);

    const particleCount = 9;

    for (let i = 0; i < particleCount; i++) {
      const particle = document.createElement("span");

      const angle = (Math.PI * 2 * i) / particleCount;
      const distance = 42 + Math.random() * 32;

      particle.className = "vortex-reward-particle";
      particle.textContent = "⭐";

      particle.style.left = `${centerX}px`;
      particle.style.top = `${centerY}px`;
      particle.style.setProperty(
        "--vortex-dx",
        `${Math.cos(angle) * distance}px`
      );
      particle.style.setProperty(
        "--vortex-dy",
        `${Math.sin(angle) * distance}px`
      );

      document.body.appendChild(particle);

      setTimeout(() => particle.remove(), 1100);
    }

    if (anchor) {
      anchor.classList.remove("vortex-balance-pop");

      void anchor.offsetWidth;

      anchor.classList.add("vortex-balance-pop");

      setTimeout(() => {
        anchor.classList.remove("vortex-balance-pop");
      }, 650);
    }
  }

  function updateBalance() {
    const value = $("#balanceValue");
    const caption = $("#balanceCaption");

    if (value) {
      value.textContent = formatNumber(balance);
    }

    if (caption) {
      caption.textContent = mode === "demo"
        ? "Виртуальные DEMO-очки"
        : "REAL-режим пока не подключён";
    }

    safeSet(CONFIG.balanceKey, balance);
  }

  function addDemoStars(amount, message = "") {
    const before = balance;

    balance = Math.min(
      CONFIG.maxBalance,
      balance + Math.max(0, Math.floor(amount))
    );

    const gained = balance - before;

    updateBalance();

    if (gained > 0) {
      animateStarReward(gained);
    }

    showToast(
      message ||
      (
        gained > 0
          ? `Начислено +${formatNumber(gained)} ⭐`
          : "Достигнут максимальный баланс"
      )
    );

    return gained;
  }

  function setMode(nextMode) {
    if (nextMode !== "demo") {
      showToast(
        "REAL-режим пока недоступен. Здесь используются только демо-очки."
      );
      return;
    }

    mode = "demo";

    $$(".mode-button").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.mode === mode
      );
    });

    updateBalance();
  }

  function claimBonus() {
    const today = new Date().toDateString();

    if (safeGet(CONFIG.bonusKey) === today) {
      showToast("Ты уже забрал сегодняшний бонус");
      return;
    }

    if (balance >= CONFIG.maxBalance) {
      showToast("Достигнут максимальный баланс");
      return;
    }

    safeSet(CONFIG.bonusKey, today);

    addDemoStars(
      CONFIG.bonusAmount,
      `Ежедневный бонус: +${CONFIG.bonusAmount} ⭐`
    );
  }

  function restoreSeason() {
    const stored = safeGet(CONFIG.seasonKey);
    const season = stored === "summer"
      ? "summer"
      : "winter";

    document.documentElement.dataset.season = season;

    updateSeasonButton();
  }

  function setSeason() {
    const next =
      document.documentElement.dataset.season === "winter"
        ? "summer"
        : "winter";

    document.documentElement.dataset.season = next;

    safeSet(CONFIG.seasonKey, next);

    updateSeasonButton();

    showToast(
      next === "winter"
        ? "❄ Зимняя тема включена"
        : "☀ Летняя тема включена"
    );
  }

  function updateSeasonButton() {
    if (!elements.season) return;

    const summer =
      document.documentElement.dataset.season === "summer";

    elements.season.innerHTML = summer
      ? "☀ <span>ЛЕТО</span>"
      : "❄ <span>ЗИМА</span>";

    elements.season.setAttribute(
      "aria-label",
      summer
        ? "Переключить на зимнюю тему"
        : "Переключить на летнюю тему"
    );
  }

  function animateScreen() {
    if (!elements.app) return;

    elements.app.classList.remove("screen-enter");

    void elements.app.offsetWidth;

    elements.app.classList.add("screen-enter");
  }

  function setActiveTab(tab) {
    activeTab = tab;

    $$(".nav-button").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.tab === tab
      );
    });

    closeGameSession();
    renderTab();
  }

  function renderTab() {
    if (!elements.app) return;

    if (activeTab === "games") {
      renderGames();
    } else if (activeTab === "cases") {
      renderCollection();
    } else if (activeTab === "tasks") {
      renderTasks();
    } else if (activeTab === "bonuses") {
      renderBonuses();
    }
  }

  function gameCard(game) {
    const [id, icon, name, description, theme, image] = game;
    const imageThemeClass = `game-${escapeHTML(theme || id)}`;
    const imageName = escapeHTML(image || "");

    return `
      <button
        class="game-card game-style ${imageThemeClass}"
        data-game="${escapeHTML(id)}"
        type="button"
        aria-label="${escapeHTML(name)} — ${escapeHTML(description)}"
      >
        <span class="game-art game-card-art" aria-hidden="true">
          <img src="assets/games/${imageName}" alt="" loading="lazy" decoding="async">
        </span>
        <span class="game-info">
          <strong>${escapeHTML(name)}</strong>
          <small>${escapeHTML(description)}</small>
        </span>
        <span class="game-arrow" aria-hidden="true">↗</span>
      </button>
    `;
  }

  function renderGames() {
    elements.app.innerHTML = `
      <section class="welcome-section">
        <div class="welcome-copy">
          <span class="eyebrow">WELCOME TO VORTEX</span>
          <h1>Твоя игровая<br><span>вселенная.</span></h1>
          <p>
            Играй, собирай коллекции и открывай новые возможности.
          </p>
        </div>

        <div class="hero-orb" aria-hidden="true">
          <span class="hero-ring hero-ring-one"></span>
          <span class="hero-ring hero-ring-two"></span>
          <span class="hero-v">V</span>
        </div>
      </section>

      <section class="balance-card">
        <div>
          <span class="muted-label">ТВОЙ БАЛАНС</span>
          <div class="balance-value">
            <span id="balanceValue">${formatNumber(balance)}</span>
            <small>⭐</small>
          </div>
          <span class="balance-caption" id="balanceCaption">
            Виртуальные DEMO-очки
          </span>
        </div>

        <button
          class="bonus-button"
          id="getBonusButton"
          type="button"
        >
          Забрать бонус <span>＋</span>
        </button>
      </section>

      <section class="section-heading">
        <div>
          <span class="eyebrow">CHOOSE YOUR GAME</span>
          <h2>Игры</h2>
        </div>
        <span class="game-count">${GAMES.length} ИГР</span>
      </section>

      <section class="games-grid" id="gamesGrid">
        ${GAMES.map(gameCard).join("")}
      </section>
    `;

    $("#getBonusButton")?.addEventListener(
      "click",
      claimBonus
    );

    $("#gamesGrid")?.addEventListener("click", event => {
      const card = event.target.closest("[data-game]");

      if (card) {
        openGame(card.dataset.game);
      }
    });

    animateScreen();
  }

  function renderCollection() {
    const content = inventory.length
      ? inventory.map(item => `
          <div class="game-card">
            <span class="game-art">
              ${escapeHTML(item.icon || "🎁")}
            </span>

            <span class="game-info">
              <strong>
                ${escapeHTML(item.name || "Подарок")}
              </strong>
              <small>
                Уровень ${Number(item.level) || 1}
                ${item.rarity ? " · Редкий предмет" : ""}
              </small>
            </span>
          </div>
        `).join("")
      : `
          <p class="empty-message">
            Коллекция пока пуста. Объединяй подарки в Gift Merge
            и открывай редкие предметы!
          </p>
        `;

    elements.app.innerHTML = `
      <section class="section-heading">
        <div>
          <span class="eyebrow">YOUR COLLECTION</span>
          <h2>Коллекция</h2>
        </div>
        <span class="game-count">
          ${inventory.length} ПРЕДМ.
        </span>
      </section>

      <section class="games-grid">
        ${content}
      </section>
    `;

    animateScreen();
  }

  function getTaskProgress(task) {
    const value = Number(taskStats[task.stat]) || 0;

    return Math.min(task.target, value);
  }

  function renderTasks() {
    const completedCount = TASKS.filter(task =>
      getTaskProgress(task) >= task.target
    ).length;

    const claimedCount = TASKS.filter(task =>
      taskStats.claimed.includes(task.id)
    ).length;

    const taskCards = TASKS.map(task => {
      const progress = getTaskProgress(task);
      const completed = progress >= task.target;
      const claimed = taskStats.claimed.includes(task.id);

      const percent = Math.min(
        100,
        Math.floor(progress / task.target * 100)
      );

      let buttonText = "Забрать";
      let disabled = "";

      if (claimed) {
        buttonText = "Получено";
        disabled = "disabled";
      } else if (!completed) {
        buttonText = "В процессе";
        disabled = "disabled";
      }

      const rewardText = task.itemReward
        ? `${task.reward} ⭐ + предмет`
        : `${task.reward} ⭐`;

      return `
        <div class="game-card task-card" data-task-state="${claimed ? "claimed" : completed ? "completed" : "progress"}">
          <span class="game-art">${task.icon}</span>

          <span class="game-info">
            <strong>${escapeHTML(task.title)}</strong>
            <small>${escapeHTML(task.description)}</small>
            <small>${progress} / ${task.target}</small>

            <span class="task-progress">
              <span style="width:${percent}%"></span>
            </span>

            <small>Награда: ${rewardText}</small>
          </span>

          <div class="task-action-wrap">
            <button
              class="task-claim"
              type="button"
              data-claim-task="${task.id}"
              ${disabled}
            >
              ${buttonText}
            </button>
          </div>
        </div>
      `;
    }).join("");

    elements.app.innerHTML = `
      <section class="section-heading">
        <div>
          <span class="eyebrow">YOUR PROGRESS</span>
          <h2>Задания</h2>
        </div>
        <span class="game-count">DEMO</span>
      </section>

      <section class="balance-card">
        <div>
          <span class="muted-label">ТВОЙ БАЛАНС</span>
          <div class="balance-value">
            <span id="balanceValue">${formatNumber(balance)}</span>
            <small>⭐</small>
          </div>
          <span class="balance-caption">
            Выполнено: ${completedCount} / ${TASKS.length}
            · Получено наград: ${claimedCount}
          </span>
        </div>
      </section>

      <section class="games-grid">
        ${taskCards}
      </section>
    `;

    animateScreen();
  }

  function claimTask(taskId) {
    const task = TASKS.find(item => item.id === taskId);

    if (!task) return;

    if (taskStats.claimed.includes(task.id)) {
      showToast("Эта награда уже получена");
      return;
    }

    if (getTaskProgress(task) < task.target) {
      showToast("Сначала выполни задание");
      return;
    }

    if (balance >= CONFIG.maxBalance) {
      showToast("Достигнут максимальный баланс");
      return;
    }

    // Защита от повторного получения награды.
    taskStats.claimed.push(task.id);
    saveTaskStats();

    if (task.id === "merge_1") {
      safeSet(CONFIG.taskKey, true);
    }

    const gained = addDemoStars(task.reward);

    if (task.itemReward) {
      addInventoryItem({
        ...task.itemReward,
        date: Date.now()
      });
    }

    renderTasks();

    if (task.itemReward) {
      showToast(
        `Получено: +${formatNumber(gained)} ⭐ и ${task.itemReward.name}`
      );
    } else {
      showToast(
        `Задание выполнено! +${formatNumber(gained)} ⭐`
      );
    }
  }

  function addInventoryItem(item) {
    inventory.push(item);

    saveInventory();

    taskStats.collectedItems++;
    saveTaskStats();
  }

  function updateTaskStat(stat, amount = 1) {
    if (!(stat in taskStats)) return;

    taskStats[stat] += amount;

    saveTaskStats();
  }

  function updateMaxLevel(level) {
    if (level > taskStats.maxLevel) {
      taskStats.maxLevel = level;
      saveTaskStats();
    }
  }

  function renderBonuses() {
    elements.app.innerHTML = `
      <section class="section-heading">
        <div>
          <span class="eyebrow">DAILY REWARDS</span>
          <h2>Бонусы</h2>
        </div>
      </section>

      <section class="balance-card">
        <div>
          <span class="muted-label">ЕЖЕДНЕВНЫЙ БОНУС</span>
          <div class="balance-value">
            <span>+${CONFIG.bonusAmount}</span>
            <small>⭐</small>
          </div>
          <span class="balance-caption">
            Забирай один раз в день
          </span>
        </div>

        <button
          class="bonus-button"
          id="bonusPageButton"
          type="button"
        >
          Забрать <span>＋</span>
        </button>
      </section>
    `;

    $("#bonusPageButton")?.addEventListener(
      "click",
      claimBonus
    );

    animateScreen();
  }

  function openGame(game) {
    if (game === "gift-merge") {
      openGiftMerge();
    } else {
      showPlaceholder(game);
    }
  }

  function showPlaceholder(game) {
    const gameData = GAMES.find(item => item[0] === game);
    const name = gameData ? gameData[2] : "Игра";

    elements.app.innerHTML = `
      <section class="section-heading">
        <div>
          <span class="eyebrow">VORTEX GAME</span>
          <h2>${escapeHTML(name)}</h2>
        </div>
      </section>

      <section class="balance-card">
        <div>
          <span class="muted-label">СТАТУС</span>
          <div class="balance-value">
            <span>В разработке</span>
          </div>
          <span class="balance-caption">
            Эта игра появится в следующих обновлениях VORTEX
          </span>
        </div>
      </section>

      <button
        class="bonus-button back-button"
        id="backButton"
        type="button"
      >
        ← Назад к играм
      </button>
    `;

    $("#backButton")?.addEventListener("click", () => {
      setActiveTab("games");
    });

    animateScreen();
  }

  function closeGameSession() {
    if (gameSession?.abortController) {
      gameSession.abortController.abort();
    }

    gameSession = null;
  }

  function openGiftMerge() {
    closeGameSession();

    const session = {
      board: Array(16).fill(0),
      score: 0,
      selectedIndex: -1,
      moves: 0,
      pointerStart: -1,
      pointerId: null,
      pointerMoved: false,
      pointerStartX: 0,
      pointerStartY: 0,
      abortController: new AbortController(),
      pendingRare: null
    };

    gameSession = session;

    bindGiftMergePointerEvents(session);

    for (let i = 0; i < 6; i++) {
      spawnGift(session.board);
    }

    drawGiftMerge();
    animateScreen();
    showInstruction();
  }

  function bindGiftMergePointerEvents(s) {
    const signal = s.abortController.signal;
    let dragGhost = null;

    function clearDragState() {
      if (dragGhost) {
        dragGhost.remove();
        dragGhost = null;
      }

      $("#gmBoard")?.classList.remove("gm-is-dragging");

      $$(".gm-cell.drag-origin").forEach(cell => {
        cell.classList.remove("drag-origin");
      });

      s.pointerStart = -1;
      s.pointerId = null;
      s.pointerMoved = false;
    }

    function getCellAtPoint(x, y) {
      const board = $("#gmBoard");

      if (!board) return null;

      for (const cell of $$(".gm-cell", board)) {
        const rect = cell.getBoundingClientRect();

        if (
          x >= rect.left &&
          x <= rect.right &&
          y >= rect.top &&
          y <= rect.bottom
        ) {
          return cell;
        }
      }

      return null;
    }

    elements.app.addEventListener("pointerdown", event => {
      if (event.isPrimary === false) return;

      const cell = event.target.closest(".gm-cell");

      if (!cell || !elements.app.contains(cell)) return;

      if (event.button !== undefined && event.button > 0) {
        return;
      }

      const index = Number(cell.dataset.index);

      if (!Number.isInteger(index) || s.board[index] <= 0) {
        return;
      }

      s.pointerStart = index;
      s.pointerId = event.pointerId;
      s.pointerMoved = false;
      s.pointerStartX = event.clientX;
      s.pointerStartY = event.clientY;

      cell.classList.add("drag-origin");

      try {
        cell.setPointerCapture(event.pointerId);
      } catch (_) {
        // Document-level pointer listeners remain the fallback.
      }

      event.preventDefault();
    }, { signal });

    document.addEventListener("pointermove", event => {
      if (
        s.pointerStart < 0 ||
        (
          s.pointerId !== null &&
          event.pointerId !== s.pointerId
        )
      ) {
        return;
      }

      const dx = event.clientX - s.pointerStartX;
      const dy = event.clientY - s.pointerStartY;

      if (!s.pointerMoved && Math.hypot(dx, dy) > 6) {
        s.pointerMoved = true;

        $("#gmBoard")?.classList.add("gm-is-dragging");

        const board = $("#gmBoard");

        const sourceCell = board?.querySelector(
          `[data-index="${s.pointerStart}"]`
        );

        if (sourceCell) {
          dragGhost = document.createElement("div");
          dragGhost.className = "gm-drag-ghost";
          dragGhost.innerHTML = sourceCell.innerHTML;
          dragGhost.style.pointerEvents = "none";

          const rect = sourceCell.getBoundingClientRect();

          dragGhost.style.width = `${rect.width}px`;
          dragGhost.style.height = `${rect.height}px`;

          const sourceStyle = window.getComputedStyle(sourceCell);
          dragGhost.style.background = sourceStyle.background;
          dragGhost.style.borderColor = sourceStyle.borderColor;
          dragGhost.style.boxShadow = sourceStyle.boxShadow;

          dragGhost.style.left = `${event.clientX}px`;
          dragGhost.style.top = `${event.clientY}px`;

          document.body.appendChild(dragGhost);
        }
      }

      if (s.pointerMoved && dragGhost) {
        dragGhost.style.left = `${event.clientX}px`;
        dragGhost.style.top = `${event.clientY}px`;
      }

      if (s.pointerMoved) {
        const board = $("#gmBoard");
        const dropCell = getCellAtPoint(event.clientX, event.clientY);

        $$(".gm-cell.gm-drop-target", board || document).forEach(cell => {
          cell.classList.remove("gm-drop-target");
        });

        if (dropCell && Number(dropCell.dataset.index) !== s.pointerStart) {
          dropCell.classList.add("gm-drop-target");
        }

        event.preventDefault();
      }
    }, { signal, passive: false });

    document.addEventListener("pointerup", event => {
      if (
        s.pointerStart < 0 ||
        (
          s.pointerId !== null &&
          event.pointerId !== s.pointerId
        )
      ) {
        return;
      }

      const sourceIndex = s.pointerStart;
      const moved = s.pointerMoved;

      const targetCell = moved
        ? getCellAtPoint(event.clientX, event.clientY)
        : null;

      const targetIndex = targetCell
        ? Number(targetCell.dataset.index)
        : -1;

      clearDragState();

      if (!moved) {
        handleGiftCell(sourceIndex);
        return;
      }

      if (
        !Number.isInteger(targetIndex) ||
        targetIndex < 0 ||
        targetIndex >= 16 ||
        targetIndex === sourceIndex
      ) {
        s.selectedIndex = -1;
        drawGiftMerge();
        return;
      }

      s.selectedIndex = sourceIndex;

      handleGiftCell(targetIndex);
    }, { signal });

    document.addEventListener("pointercancel", () => {
      if (s.pointerStart < 0) return;

      clearDragState();

      s.selectedIndex = -1;

      drawGiftMerge();
    }, { signal });

    elements.app.addEventListener("click", event => {
      if (event.detail !== 0) return;

      const cell = event.target.closest(".gm-cell");

      if (!cell || !elements.app.contains(cell)) return;

      handleGiftCell(Number(cell.dataset.index));
    }, { signal });
  }

  function drawGiftMerge(mergeIndex = -1) {
    const s = gameSession;

    if (!s || !elements.app) return;

    const cells = s.board.map((level, index) => {
      const gift = level
        ? GIFT_LEVELS[level - 1]
        : null;

      const classes = [
        "gm-cell",
        gift ? "occupied" : "empty"
      ];

      if (s.selectedIndex === index) {
        classes.push("selected");
      }

      return `
        <button
          class="${classes.join(" ")}"
          data-index="${index}"
          ${gift ? `data-level="${level}"` : ""}
          type="button"
          aria-label="${
            gift
              ? `${gift.name}, уровень ${level}`
              : "Пустая клетка"
          }"
        >
          ${
            gift
              ? `
                <span
                  class="gm-gift"
                  data-level="${level}"
                >
                  <span class="gm-gift-icon">
                    ${gift.icon}
                  </span>
                  <span class="gm-gift-level">
                    ${level}
                  </span>
                </span>
              `
              : ""
          }
        </button>
      `;
    }).join("");

    elements.app.innerHTML = `
      <section class="gm-header">
        <button
          class="gm-back"
          id="gmBack"
          type="button"
          aria-label="Назад"
        >
          ←
        </button>

        <div class="gm-title">
          <span class="eyebrow">VORTEX ORIGINAL</span>
          <h2>Gift Merge</h2>
        </div>

        <div class="gm-score">
          <small>РЕКОРД</small>
          <strong>${formatNumber(bestScore)}</strong>
        </div>
      </section>

      <section class="gm-stats">
        <div class="gm-stat">
          <small>СЧЁТ</small>
          <strong id="gmScore">
            ${formatNumber(s.score)}
          </strong>
        </div>

        <div class="gm-stat">
          <small>ХОДЫ</small>
          <strong id="gmMoves">${s.moves}</strong>
        </div>

        <div class="gm-stat">
          <small>БАЛАНС</small>
          <strong>${formatNumber(balance)} ⭐</strong>
        </div>
      </section>

      <section class="gm-panel">
        <div class="gm-instruction">
          <span>🎁</span>

          <div>
            <strong>Объединяй одинаковые подарки</strong>
            <small>
              Зажми предмет и перетащи его на такой же.
              На телефоне — пальцем, на компьютере — мышью.
              Можно также выбрать предмет и нажать на второй.
            </small>
          </div>
        </div>

        <div class="gm-board" id="gmBoard">
          ${cells}
        </div>

        <div class="gm-controls">
          <button
            class="gm-control-button"
            id="gmSpawn"
            type="button"
          >
            ＋ Новый предмет
          </button>

          <button
            class="gm-control-button"
            id="gmReset"
            type="button"
          >
            ↻ Заново
          </button>
        </div>
      </section>

      <section class="gm-next">
        <span class="eyebrow">КОЛЛЕКЦИЯ УРОВНЕЙ</span>

        <div class="gm-levels">
          ${GIFT_LEVELS.map((gift, i) => `
            <div
              class="gm-level-item"
              data-level="${i + 1}"
            >
              <span>${gift.icon}</span>
              <small>${i + 1}</small>
            </div>
          `).join("")}
        </div>
      </section>
    `;

    const boardElement = $("#gmBoard");

    if (boardElement) {
      boardElement.style.touchAction = "none";

      $$(".gm-cell", boardElement).forEach(cell => {
        cell.style.touchAction = "none";
        cell.style.userSelect = "none";
        cell.style.webkitUserSelect = "none";
      });
    }

    const signal = s.abortController.signal;

    $("#gmBack")?.addEventListener("click", () => {
      setActiveTab("games");
    }, { signal });

    $("#gmSpawn")?.addEventListener("click", () => {
      if (!spawnGift(s.board)) {
        showToast("Поле заполнено — объедини подарки");
        return;
      }

      s.moves++;

      updateTaskStat("moves");

      s.selectedIndex = -1;

      drawGiftMerge();
    }, { signal });

    $("#gmReset")?.addEventListener("click", () => {
      s.board.fill(0);
      s.score = 0;
      s.moves = 0;
      s.selectedIndex = -1;
      s.pendingRare = null;

      for (let i = 0; i < 6; i++) {
        spawnGift(s.board);
      }

      drawGiftMerge();

      showToast("Новая игра началась");
    }, { signal });

    if (mergeIndex >= 0) {
      animateMerge(mergeIndex);
    }
  }

  function handleGiftCell(index) {
    const s = gameSession;

    if (
      !s ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= 16
    ) {
      return;
    }

    const targetLevel = s.board[index];

    if (s.selectedIndex === -1) {
      if (!targetLevel) {
        showToast("Сначала выбери подарок");
        return;
      }

      s.selectedIndex = index;

      drawGiftMerge();

      return;
    }

    if (s.selectedIndex === index) {
      s.selectedIndex = -1;

      drawGiftMerge();

      return;
    }

    const source = s.selectedIndex;
    const sourceLevel = s.board[source];

    if (!sourceLevel) {
      s.selectedIndex = -1;

      drawGiftMerge();

      return;
    }

    if (!targetLevel) {
      s.selectedIndex = -1;
      drawGiftMerge();
      showToast("Нельзя перемещать подарки в пустые клетки");
      return;
    }

    if (sourceLevel !== targetLevel) {
      s.selectedIndex = index;

      drawGiftMerge();

      return;
    }

    if (sourceLevel >= GIFT_LEVELS.length) {
      showToast("Это максимальный уровень!");

      s.selectedIndex = -1;

      drawGiftMerge();

      return;
    }

    const newLevel = sourceLevel + 1;
    const newGift = GIFT_LEVELS[newLevel - 1];

    s.board[source] = 0;
    s.board[index] = newLevel;

    s.score += GIFT_LEVELS[sourceLevel - 1].score;
    s.moves++;

    s.selectedIndex = -1;

    updateTaskStat("merges");
    updateTaskStat("moves");
    updateMaxLevel(newLevel);

    if (s.score > bestScore) {
      bestScore = s.score;

      safeSet(CONFIG.bestKey, bestScore);
    }

    drawGiftMerge(index);

    showToast(
      `Объединение! ${newGift.icon} ${newGift.name}`
    );

    if (newLevel >= 5) {
      s.pendingRare = {
        level: newLevel,
        gift: newGift
      };

      updateTaskStat("rareItems");

      window.setTimeout(() => {
        if (gameSession === s && s.pendingRare) {
          showRareReward(s.pendingRare);
        }
      }, 420);
    }
  }

  function animateMerge(index) {
    requestAnimationFrame(() => {
      const cell = $(
        `.gm-cell[data-index="${index}"]`,
        elements.app
      );

      if (!cell) return;

      cell.classList.add("merge-pop");

      const burst = document.createElement("span");

      burst.className = "gm-merge-burst";
      burst.setAttribute("aria-hidden", "true");

      for (let i = 0; i < 10; i++) {
        const spark = document.createElement("i");
        spark.className = "gm-merge-spark";
        spark.style.setProperty("--spark-angle", `${i * 36}deg`);
        burst.appendChild(spark);
      }

      cell.appendChild(burst);

      cell.querySelector(".gm-gift")
        ?.classList.add("merge-gift");

      setTimeout(() => {
        cell.classList.remove("merge-pop");
        burst.remove();
      }, 760);
    });
  }

  function showRareReward(reward) {
    const s = gameSession;

    if (
      !s ||
      !reward ||
      s.pendingRare !== reward
    ) {
      return;
    }

    const overlay = document.createElement("div");

    overlay.className = "vortex-modal";

    overlay.innerHTML = `
      <div
        class="vortex-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rareTitle"
      >
        <div class="modal-icon">
          ${reward.gift.icon}
        </div>

        <span class="eyebrow">РЕДКИЙ ПРЕДМЕТ</span>

        <h3 id="rareTitle">
          ${escapeHTML(reward.gift.name)}!
        </h3>

        <p>
          Ты открыл редкий подарок
          ${escapeHTML(reward.gift.name)}.
          Выбери, что с ним сделать.
        </p>

        <div class="modal-actions">
          <button
            class="modal-primary"
            id="rareSell"
            type="button"
          >
            Продать · +${reward.level * 25} ⭐
          </button>

          <button
            class="modal-secondary"
            id="rareUpgrade"
            type="button"
          >
            Улучшить
          </button>
        </div>

        <button
          class="modal-close"
          id="rareKeep"
          type="button"
        >
          Оставить в коллекции
        </button>
      </div>
    `;

    document.body.appendChild(overlay);

    const finish = () => {
      overlay.remove();

      if (gameSession === s) {
        s.pendingRare = null;
      }
    };

    $("#rareSell", overlay).addEventListener("click", () => {
      finish();

      addDemoStars(
        reward.level * 25,
        `Подарок продан: +${reward.level * 25} демо ⭐`
      );
    });

    $("#rareUpgrade", overlay).addEventListener("click", () => {
      const upgradedLevel = Math.min(
        GIFT_LEVELS.length,
        reward.level + 1
      );

      const upgraded = GIFT_LEVELS[upgradedLevel - 1];

      addInventoryItem({
        name: upgraded.name,
        icon: upgraded.icon,
        level: upgradedLevel,
        rarity: "rare",
        date: Date.now()
      });

      finish();

      showToast(
        `Предмет добавлен в коллекцию: ${upgraded.icon} ${upgraded.name}`
      );
    });

    $("#rareKeep", overlay).addEventListener("click", () => {
      addInventoryItem({
        name: reward.gift.name,
        icon: reward.gift.icon,
        level: reward.level,
        rarity: "rare",
        date: Date.now()
      });

      finish();

      showToast("Предмет добавлен в коллекцию");
    });
  }

  function showInstruction() {
    const overlay = document.createElement("div");

    overlay.className = "vortex-modal";

    overlay.innerHTML = `
      <div
        class="vortex-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="instructionTitle"
      >
        <div class="modal-icon">🎁</div>

        <span class="eyebrow">КАК ИГРАТЬ</span>

        <h3 id="instructionTitle">Gift Merge</h3>

        <p>
          Перетаскивай подарок на такой же —
          получится предмет следующего уровня.
          Если удобнее, нажми на первый подарок,
          а затем на второй.
          Открывай редкие уровни и собирай коллекцию.
        </p>

        <div class="modal-actions">
          <button
            class="modal-primary"
            id="startGiftGame"
            type="button"
          >
            Понятно, играть!
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    $("#startGiftGame", overlay).addEventListener("click", () => {
      overlay.remove();
    });
  }

  function spawnGift(board) {
    const empty = [];

    board.forEach((value, index) => {
      if (value === 0) {
        empty.push(index);
      }
    });

    if (!empty.length) return false;

    const index = empty[
      Math.floor(Math.random() * empty.length)
    ];

    board[index] = Math.random() < 0.8 ? 1 : 2;

    return true;
  }

  $$(".mode-button").forEach(button => {
    button.addEventListener("click", () => {
      setMode(button.dataset.mode);
    });
  });

  elements.season?.addEventListener("click", setSeason);

  $$(".nav-button").forEach(button => {
    button.addEventListener("click", () => {
      setActiveTab(button.dataset.tab);
    });
  });

  elements.profile?.addEventListener("click", () => {
    showToast("Профиль появится в следующем обновлении");
  });

  // Единый делегированный обработчик: кнопка остаётся рабочей и после
  // повторной отрисовки списка заданий через innerHTML.
  elements.app?.addEventListener("click", event => {
    const button = event.target.closest("[data-claim-task]");
    if (!button || !elements.app.contains(button)) return;

    event.preventDefault();
    event.stopPropagation();

    if (button.disabled) return;
    claimTask(button.dataset.claimTask);
  });

  installRewardAnimation();
  restoreSeason();
  updateBalance();

  if (window.Telegram?.WebApp) {
    try {
      window.Telegram.WebApp.ready();
      window.Telegram.WebApp.expand();
    } catch {}
  }

  renderGames();
});

