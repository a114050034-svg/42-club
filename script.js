/* ==========================================================================
   42club 全站共用原生 JavaScript (Vanilla JS — 無任何外部框架)
   規格依據：PRD.md v1.0
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "club42_quiz_state_v1";
  const COOLDOWN_MS = 10 * 60 * 1000;        // 10 分鐘冷卻
  const LOCKOUT_24H_MS = 24 * 60 * 60 * 1000; // 24 小時鎖定
  const MAX_CORRECTION_ATTEMPTS = 3;
  const MAX_DAILY_RETRIES = 2;

  /* ------------------------------------------------------------------------
     1. 全站共用：手機版漢堡選單 & 圖片防破圖降級處理
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    const toggleBtn = document.querySelector(".nav-toggle");
    const navList = document.getElementById("primary-nav");
    if (!toggleBtn || !navList) return;

    const closeNav = function () {
      navList.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
      toggleBtn.setAttribute("aria-label", "開啟導覽選單");
    };

    toggleBtn.addEventListener("click", function () {
      const isOpen = navList.classList.toggle("is-open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
      toggleBtn.setAttribute("aria-label", isOpen ? "關閉導覽選單" : "開啟導覽選單");
    });

    navList.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navList.classList.contains("is-open")) {
        closeNav();
        toggleBtn.focus();
      }
    });
  }

  function initImageFallbacks() {
    const containers = document.querySelectorAll(".media-frame, .avatar-frame");
    containers.forEach(function (box) {
      const img = box.querySelector("img");
      if (!img) return;

      const applyFallback = function () {
        box.classList.add("is-fallback");
      };

      img.addEventListener("error", applyFallback);

      if (img.complete && img.naturalWidth === 0) {
        applyFallback();
      }
    });
  }

  /* ------------------------------------------------------------------------
     共用輔助函式：安全 URL 檢查 & DOM 建立
     ------------------------------------------------------------------------ */
  function isSafeHttpUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch (_) {
      return false;
    }
  }

  function formatDuration(ms, includeHours) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = function (n) {
      return String(n).padStart(2, "0");
    };
    if (includeHours) {
      return pad(hrs) + ":" + pad(mins) + ":" + pad(secs);
    }
    return pad(mins) + ":" + pad(secs);
  }

  /* ------------------------------------------------------------------------
     2. services.html：42 契合夥伴配對模擬器
     ------------------------------------------------------------------------ */
  const SAMPLE_MEMBERS = [
    {
      nickname: "西妞愛吃",
      biasKey: "shinyu",
      biasName: "申惟 (SHINYU)",
      initials: "西妞愛吃",
      reason: "被隊長在舞台上反差感滿滿的微笑與穩定台風圈粉！",
      materials: ["舞台直拍", "團綜節目"],
      materialTitle: "申惟舞台直拍與幕後片段合輯",
      materialUrl: "https://www.youtube.com/results?search_query=TWS+SHINYU+fancam"
    },
    {
      nickname: "dohooniii",
      biasKey: "dohoon",
      biasName: "金道勳 (DOHOON)",
      initials: "DH",
      reason: "初次見面就記住道勳的清爽嗓音和中心位表現力。",
      materials: ["舞台直拍", "應援周邊"],
      materialTitle: "金道勳主打歌舞台表現整理",
      materialUrl: "https://www.youtube.com/results?search_query=TWS+DOHOON+fancam"
    },
    {
      nickname: "love.gini",
      biasKey: "youngjae",
      biasName: "崔英宰 (YOUNGJAE)",
      initials: "瑜",
      reason: "聽到英宰乾淨清亮的高音片段直接垂直入坑，每天循環播放。",
      materials: ["舞台直拍", "個人直播"],
      materialTitle: "崔英宰現場開麥高音剪輯",
      materialUrl: "https://www.youtube.com/results?search_query=TWS+YOUNGJAE+vocal"
    },
    {
      nickname: "喜歡哈比特",
      biasKey: "hanjin",
      biasName: "韓振 (HANJIN)",
      initials: "hj",
      reason: "被韓振在團綜裡努力又溫柔的小細節感動，慢慢補完所有物料。",
      materials: ["團綜節目", "個人直播"],
      materialTitle: "韓振團綜可愛片段彙整",
      materialUrl: "https://www.youtube.com/results?search_query=TWS+HANJIN"
    },
    {
      nickname: "水母地瓜粉",
      biasKey: "jihoon",
      biasName: "韓志薫 (JIHOON)",
      initials: "水母飼養員",
      reason: "志薫的舞蹈律動和笑容感染力超強，看一次練習室就入坑了。",
      materials: ["舞台直拍", "團綜節目"],
      materialTitle: "韓志薫練習室與直拍精選",
      materialUrl: "https://www.youtube.com/results?search_query=TWS+JIHOON+fancam"
    },
    {
      nickname: "yunni",
      biasKey: "kyungmin",
      biasName: "李炅潣 (KYUNGMIN)",
      initials: "yunni",
      reason: "看著忙內在舞台上充滿活力的笑容，下班疲憊瞬間被治癒！",
      materials: ["個人直播", "應援周邊"],
      materialTitle: "李炅潣舞台與團綜精華",
      materialUrl: "https://www.youtube.com/results?search_query=TWS+KYUNGMIN"
    },
    {
      nickname: "西瓜汁",
      biasKey: "youngjae",
      biasName: "崔英宰 (YOUNGJAE)",
      initials: "西瓜",
      reason: "超喜歡邊整理打歌直拍邊收小卡，週末常跑應援咖啡廳。",
      materials: ["團綜節目", "應援周邊"],
      materialTitle: "TWS 團綜爆笑片段推薦",
      materialUrl: "https://www.youtube.com/results?search_query=TWS+variety+show"
    },
    {
      nickname: "shinyuyuyu.",
      biasKey: "shinyu",
      biasName: "申惟 (SHINYU)",
      initials: "惟尼",
      reason: "平時獨自追星怕遇到引戰，希望能找同樣理性溫柔的同擔聊天。",
      materials: ["個人直播", "應援周邊"],
      materialTitle: "TWS 官方直播安利筆記",
      materialUrl: "https://www.youtube.com/results?search_query=TWS+live"
    }
  ];

  function initMatcherDemo() {
    const form = document.getElementById("matcher-form");
    const biasSelect = document.getElementById("matcher-bias");
    const resultsBox = document.getElementById("matcher-results");
    if (!form || !biasSelect || !resultsBox) return;

    const params = new URLSearchParams(window.location.search);
    const presetMember = params.get("member");
    if (presetMember && biasSelect.querySelector('option[value="' + presetMember + '"]')) {
      biasSelect.value = presetMember;
    }

    const renderMatches = function () {
      const selectedBias = biasSelect.value;
      const checkedMaterials = Array.from(form.querySelectorAll('input[name="material"]:checked')).map(function (el) {
        return el.value;
      });

      const scored = SAMPLE_MEMBERS.map(function (member) {
        let score = 55;
        if (member.biasKey === selectedBias) {
          score += 25;
        }
        const overlap = member.materials.filter(function (mat) {
          return checkedMaterials.includes(mat);
        }).length;
        score += overlap * 9;
        return {
          member: member,
          score: Math.min(score, 98)
        };
      }).sort(function (a, b) {
        return b.score - a.score;
      });

      const topThree = scored.slice(0, 3);
      resultsBox.textContent = "";

      const heading = document.createElement("h3");
      heading.style.margin = "0 0 1rem";
      heading.textContent = "為你推薦最契合的 3 位 42 夥伴（模擬配對結果）";
      resultsBox.appendChild(heading);

      const grid = document.createElement("div");
      grid.className = "grid grid--3";

      topThree.forEach(function (entry) {
        const m = entry.member;
        const card = document.createElement("article");
        card.className = "card";

        const headerRow = document.createElement("div");
        headerRow.style.display = "flex";
        headerRow.style.alignItems = "center";
        headerRow.style.gap = "0.85rem";
        headerRow.style.marginBottom = "0.85rem";

        const avatar = document.createElement("div");
        avatar.className = "avatar-frame avatar-frame--sm";
        const avatarImg = document.createElement("img");
        avatarImg.src = "images/member-" + m.biasKey + ".png";
        avatarImg.alt = m.biasName + " 代表頭像";
        avatarImg.addEventListener("error", function () {
          avatar.classList.add("is-fallback");
        });
        const fallback = document.createElement("div");
        fallback.className = "media-fallback";
        fallback.setAttribute("aria-hidden", "true");
        const titleSpan = document.createElement("span");
        titleSpan.className = "media-fallback__title";
        titleSpan.textContent = m.initials;
        fallback.appendChild(titleSpan);
        avatar.appendChild(avatarImg);
        avatar.appendChild(fallback);

        const titleWrap = document.createElement("div");
        const nameEl = document.createElement("h4");
        nameEl.style.margin = "0 0 0.25rem";
        nameEl.textContent = m.nickname;

        const scoreBadge = document.createElement("span");
        scoreBadge.className = "badge";
        scoreBadge.textContent = "契合度 " + entry.score + "%";

        titleWrap.appendChild(nameEl);
        titleWrap.appendChild(scoreBadge);
        headerRow.appendChild(avatar);
        headerRow.appendChild(titleWrap);

        const biasEl = document.createElement("p");
        biasEl.className = "card__text";
        biasEl.style.marginBottom = "0.45rem";
        biasEl.innerHTML = "";
        const biasStrong = document.createElement("strong");
        biasStrong.textContent = "本命成員：";
        biasEl.appendChild(biasStrong);
        biasEl.appendChild(document.createTextNode(m.biasName));

        const reasonEl = document.createElement("p");
        reasonEl.className = "card__text";
        reasonEl.style.marginBottom = "0.65rem";
        const reasonStrong = document.createElement("strong");
        reasonStrong.textContent = "入坑原因：";
        reasonEl.appendChild(reasonStrong);
        reasonEl.appendChild(document.createTextNode(m.reason));

        const matEl = document.createElement("p");
        matEl.className = "card__text";
        matEl.style.marginBottom = "0.85rem";
        const matStrong = document.createElement("strong");
        matStrong.textContent = "常看物料：";
        matEl.appendChild(matStrong);
        matEl.appendChild(document.createTextNode(m.materials.join("、")));

        const linkEl = document.createElement("a");
        linkEl.href = m.materialUrl;
        linkEl.target = "_blank";
        linkEl.rel = "noopener noreferrer";
        linkEl.className = "btn btn--outline btn--sm";
        linkEl.textContent = "觀看分享物料：" + m.materialTitle;

        card.appendChild(headerRow);
        card.appendChild(biasEl);
        card.appendChild(reasonEl);
        card.appendChild(matEl);
        card.appendChild(linkEl);
        grid.appendChild(card);
      });

      resultsBox.appendChild(grid);

      const ctaWrap = document.createElement("div");
      ctaWrap.style.marginTop = "1.25rem";
      const joinLink = document.createElement("a");
      joinLink.href = "contact.html";
      joinLink.className = "btn btn--primary btn--sm";
      joinLink.textContent = "喜歡這個推薦嗎？前往建立真實 42 檔案";
      ctaWrap.appendChild(joinLink);
      resultsBox.appendChild(ctaWrap);
    };

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      renderMatches();
    });

    if (presetMember) {
      renderMatches();
    }
  }

  /* ------------------------------------------------------------------------
     3. services.html：極端言論即時檢測警示器
     ------------------------------------------------------------------------ */
  const TOXIC_KEYWORDS = [
    "滾出",
    "廢物",
    "糊團",
    "蹭熱度",
    "黑稱",
    "去死",
    "腦殘",
    "拉踩",
    "毒唯滾",
    "難聽死",
    "醜死"
  ];

  function initModerationDemo() {
    const form = document.getElementById("moderation-form");
    const input = document.getElementById("moderation-input");
    const alertBox = document.getElementById("moderation-alert");
    const submitBtn = document.getElementById("moderation-submit");
    const feed = document.getElementById("moderation-feed");
    const btnSafe = document.getElementById("btn-sample-safe");
    const btnToxic = document.getElementById("btn-sample-toxic");

    if (!form || !input || !alertBox || !submitBtn || !feed) return;

    const inspectText = function () {
      const value = input.value.trim();
      const matched = TOXIC_KEYWORDS.filter(function (word) {
        return value.includes(word);
      });

      if (matched.length > 0) {
        alertBox.hidden = false;
        alertBox.className = "alert-box alert-box--danger";
        alertBox.textContent = "";

        const title = document.createElement("strong");
        title.textContent = "⚠ 偵測到極端或不適合發送之內容（觸發詞：" + matched.join("、") + "）";
        const br = document.createElement("br");
        const detail = document.createElement("span");
        detail.textContent =
          "依 42club 文字規範：嚴禁人身攻擊、跨團拉踩或使用惡意黑稱。請修改內容後再送出；若持續違反規範，帳號可能會被禁言一天！";

        alertBox.appendChild(title);
        alertBox.appendChild(br);
        alertBox.appendChild(detail);
        input.classList.add("is-invalid");
        input.setAttribute("aria-invalid", "true");
        submitBtn.disabled = true;
        return false;
      }

      input.classList.remove("is-invalid");
      input.removeAttribute("aria-invalid");
      submitBtn.disabled = false;
      if (value.length > 0) {
        alertBox.hidden = false;
        alertBox.className = "alert-box alert-box--success";
        alertBox.textContent = "✓ 內容友善且符合社群文字規範，可以安心發送分享。";
      } else {
        alertBox.hidden = true;
        alertBox.textContent = "";
      }
      return true;
    };

    input.addEventListener("input", inspectText);

    if (btnSafe) {
      btnSafe.addEventListener("click", function () {
        input.value = "昨晚重看了《Sparkling Blue》的現場舞台，崔英宰跟大家的合聲真的好治癒！有同好想一起聊聊嗎？";
        inspectText();
      });
    }

    if (btnToxic) {
      btnToxic.addEventListener("click", function () {
        input.value = "某些糊團別再來蹭熱度了，唱成這樣乾脆滾出舞台，真是黑稱滿天飛的廢物！";
        inspectText();
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      if (!inspectText()) return;

      const item = document.createElement("div");
      item.className = "thread-item";
      const author = document.createElement("strong");
      author.textContent = "訪客 42（模擬發言）：";
      item.appendChild(author);
      item.appendChild(document.createTextNode(text));
      feed.appendChild(item);

      input.value = "";
      alertBox.hidden = false;
      alertBox.className = "alert-box alert-box--success";
      alertBox.textContent = "✓ 訊息已通過防護檢測並送出至模擬對話串！";
    });
  }

  /* ------------------------------------------------------------------------
     4. contact.html：50 題庫結構、隨機抽 3 題與 10 分鐘／24 小時鎖定機制
     ------------------------------------------------------------------------ */
  const QUIZ_BANK_ACTIVE = [
    {
      id: 1,
      question: "韓國男團 TWS 的正式出道日期是哪一天？",
      options: ["2024 年 1 月 22 日", "2023 年 11 月 15 日", "2024 年 5 月 1 日", "2024 年 3 月 10 日"],
      answerIndex: 0
    },
    {
      id: 2,
      question: "TWS 的首張出道迷你專輯名稱為何？",
      options: ["Summer Beat!", "Sparkling Blue", "Last Bell", "Boyhood Pop"],
      answerIndex: 1
    },
    {
      id: 3,
      question: "TWS 的官方粉絲名稱為何？",
      options: ["CARAT", "42 (SAI)", "STAY", "BREEZE"],
      answerIndex: 1
    },
    {
      id: 4,
      question: "TWS 目前總共有幾位成員？",
      options: ["5 位", "6 位", "7 位", "8 位"],
      answerIndex: 1
    },
    {
      id: 5,
      question: "TWS 隊內的隊長是哪一位成員？",
      options: ["金道勳", "崔英宰", "申惟", "韓志薫"],
      answerIndex: 2
    },
    {
      id: 6,
      question: "TWS 隊內年紀最小的忙內成員是哪一位？",
      options: ["李炅潣", "韓振", "韓志薫", "金道勳"],
      answerIndex: 0
    },
    {
      id: 7,
      question: "TWS 成員之中，哪一位是中國籍成員？",
      options: ["崔英宰", "申惟", "韓振", "李炅潣"],
      answerIndex: 2
    },
    {
      id: 8,
      question: "TWS 所屬的韓國經紀公司是哪一間？",
      options: ["PLEDIS 娛樂", "SM 娛樂", "JYP 娛樂", "YG 娛樂"],
      answerIndex: 0
    },
    {
      id: 9,
      question: "在 TWS 成員正名中，「YOUNGJAE」對應的漢字正名為？",
      options: ["崔永載", "崔英宰", "崔榮在", "崔英才"],
      answerIndex: 1
    },
    {
      id: 10,
      question: "在 TWS 成員正名中，「JIHOON」對應的正確漢字為？",
      options: ["韓志勳", "韓智訓", "韓志薫", "韓知勳"],
      answerIndex: 2
    }
  ];

  // 依 PRD 規範預留滿 50 題庫擴充結構（第 11~50 題標記待業主補齊正解，不加入即時隨機抽題以免出錯）
  const QUIZ_BANK_RESERVED_SLOTS = (function buildReservedSlots() {
    const slots = [
      {
        id: 11,
        status: "PENDING_OWNER_ANSWER",
        question: "崔英宰第一次個人直播是什麼時候？（範例保留題：[待業主填入正解]）",
        options: ["[待填選項 A]", "[待填選項 B]", "[待填選項 C]", "[待填選項 D]"],
        answerIndex: null
      }
    ];
    for (let id = 12; id <= 50; id += 1) {
      slots.push({
        id: id,
        status: "PENDING_OWNER_ANSWER",
        question: "[預留擴充題位 #" + id + "：待業主填入 TWS 粉絲進階題目]",
        options: ["[選項 A]", "[選項 B]", "[選項 C]", "[選項 D]"],
        answerIndex: null
      });
    }
    return slots;
  })();

  // 供開發者與後續擴充檢視完整 50 題結構
  window.CLUB42_QUIZ_BANK_50 = QUIZ_BANK_ACTIVE.concat(QUIZ_BANK_RESERVED_SLOTS);

  function loadQuizState() {
    const defaults = {
      remainingAttempts: MAX_CORRECTION_ATTEMPTS,
      failedRounds: 0,
      cooldownUntil: 0,
      locked24hUntil: 0,
      passed: false
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return Object.assign({}, defaults, parsed);
    } catch (_) {
      return defaults;
    }
  }

  function saveQuizState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // 忽略瀏覽器隱私模式儲存限制
    }
  }

  function drawRandomQuestions(count) {
    const pool = QUIZ_BANK_ACTIVE.slice();
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = pool[i];
      pool[i] = pool[j];
      pool[j] = temp;
    }
    return pool.slice(0, count);
  }

  function initQuizAndRegistration() {
    const quizForm = document.getElementById("quiz-form");
    const questionsBox = document.getElementById("quiz-questions-container");
    const attemptsBadge = document.getElementById("quiz-attempts-badge");
    const statusBanner = document.getElementById("quiz-status-banner");
    const lockPanel = document.getElementById("quiz-lock-panel");
    const submitQuizBtn = document.getElementById("quiz-submit-btn");
    const redrawBtn = document.getElementById("quiz-redraw-btn");
    const demoResetBtn = document.getElementById("quiz-demo-reset");

    const registerForm = document.getElementById("register-form");
    const profileLockBadge = document.getElementById("profile-lock-badge");
    const profileLockedNotice = document.getElementById("profile-locked-notice");
    const registerReceipt = document.getElementById("register-receipt");
    const bioTextarea = document.getElementById("reg-bio");
    const bioCount = document.getElementById("reg-bio-count");
    const addUrlBtn = document.getElementById("add-url-btn");
    const urlList = document.getElementById("material-url-list");

    if (!quizForm || !questionsBox || !registerForm) return;

    let state = loadQuizState();
    let currentQuestions = drawRandomQuestions(3);

    const unlockRegistrationForm = function () {
      registerForm.classList.remove("is-locked");
      registerForm.removeAttribute("inert");
      if (profileLockedNotice) profileLockedNotice.hidden = true;
      if (profileLockBadge) {
        profileLockBadge.className = "badge";
        profileLockBadge.textContent = "階段 A 驗證已通過";
      }
    };

    const lockRegistrationForm = function () {
      registerForm.classList.add("is-locked");
      registerForm.setAttribute("inert", "");
      if (profileLockedNotice) profileLockedNotice.hidden = false;
      if (profileLockBadge) {
        profileLockBadge.className = "badge badge--danger";
        profileLockBadge.textContent = "需先通過階段 A 驗證";
      }
    };

    const renderQuestions = function () {
      questionsBox.textContent = "";
      currentQuestions.forEach(function (q, idx) {
        const card = document.createElement("fieldset");
        card.className = "quiz-question";
        card.dataset.questionId = String(q.id);

        const legend = document.createElement("legend");
        legend.style.fontWeight = "800";
        legend.textContent = "Q" + (idx + 1) + ". " + q.question;
        card.appendChild(legend);

        const optionsWrap = document.createElement("div");
        optionsWrap.className = "quiz-options";

        q.options.forEach(function (optText, optIdx) {
          const label = document.createElement("label");
          label.className = "quiz-option";

          const radio = document.createElement("input");
          radio.type = "radio";
          radio.name = "quiz_q_" + q.id;
          radio.value = String(optIdx);

          const span = document.createElement("span");
          span.textContent = optText;

          label.appendChild(radio);
          label.appendChild(span);
          optionsWrap.appendChild(label);
        });

        card.appendChild(optionsWrap);
        questionsBox.appendChild(card);
      });
    };

    const setQuizInputsDisabled = function (disabled) {
      questionsBox.querySelectorAll("input").forEach(function (inp) {
        inp.disabled = disabled;
      });
      submitQuizBtn.disabled = disabled;
    };

    const syncUIState = function () {
      const now = Date.now();

      if (state.passed) {
        attemptsBadge.textContent = "驗證狀態：已通過";
        statusBanner.className = "alert-box alert-box--success";
        statusBanner.textContent = "✓ 恭喜通過 42 粉絲知識驗證！請接著於右側「階段 B」填寫個人檔案與入會資料。";
        lockPanel.hidden = true;
        redrawBtn.hidden = true;
        setQuizInputsDisabled(true);
        unlockRegistrationForm();
        return;
      }

      lockRegistrationForm();

      if (state.locked24hUntil > now) {
        const remain = state.locked24hUntil - now;
        attemptsBadge.textContent = "當日重試上限已滿";
        lockPanel.hidden = false;
        lockPanel.textContent = "";
        const msg = document.createElement("div");
        msg.innerHTML =
          "<strong>已達一天最多重新挑戰 2 次上限：</strong>系統已鎖定 24 小時，須於 24 小時後才可再試。";
        const timer = document.createElement("div");
        timer.style.marginTop = "0.6rem";
        const pill = document.createElement("span");
        pill.className = "countdown-pill";
        pill.textContent = "剩餘解鎖倒數：" + formatDuration(remain, true);
        timer.appendChild(pill);
        lockPanel.appendChild(msg);
        lockPanel.appendChild(timer);

        redrawBtn.hidden = true;
        setQuizInputsDisabled(true);
        return;
      }

      if (state.locked24hUntil > 0 && state.locked24hUntil <= now) {
        state.locked24hUntil = 0;
        state.failedRounds = 0;
        state.remainingAttempts = MAX_CORRECTION_ATTEMPTS;
        saveQuizState(state);
      }

      if (state.cooldownUntil > now) {
        const remain = state.cooldownUntil - now;
        attemptsBadge.textContent = "冷卻中（0 / 3）";
        lockPanel.hidden = false;
        lockPanel.textContent = "";
        const msg = document.createElement("div");
        msg.innerHTML =
          "<strong>3 次改錯機會已用盡：</strong>請等待 10 分鐘冷卻期結束後重新抽題挑戰（今日剩餘挑戰輪次：" +
          (MAX_DAILY_RETRIES - state.failedRounds) +
          " 次）。";
        const timer = document.createElement("div");
        timer.style.marginTop = "0.6rem";
        const pill = document.createElement("span");
        pill.className = "countdown-pill";
        pill.textContent = "冷卻倒數：" + formatDuration(remain, false);
        timer.appendChild(pill);
        lockPanel.appendChild(msg);
        lockPanel.appendChild(timer);

        redrawBtn.hidden = true;
        setQuizInputsDisabled(true);
        return;
      }

      if (state.cooldownUntil > 0 && state.cooldownUntil <= now) {
        state.cooldownUntil = 0;
        state.remainingAttempts = MAX_CORRECTION_ATTEMPTS;
        saveQuizState(state);
        currentQuestions = drawRandomQuestions(3);
        renderQuestions();
        statusBanner.className = "alert-box alert-box--info";
        statusBanner.textContent = "冷卻期已結束，已重新抽取 3 題，請仔細作答！";
      }

      lockPanel.hidden = true;
      attemptsBadge.textContent = "剩餘改錯次數：" + state.remainingAttempts + " / " + MAX_CORRECTION_ATTEMPTS;
      setQuizInputsDisabled(false);
    };

    renderQuestions();
    syncUIState();
    setInterval(syncUIState, 1000);

    quizForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (state.passed || state.cooldownUntil > Date.now() || state.locked24hUntil > Date.now()) {
        return;
      }

      const allAnswered = currentQuestions.every(function (q) {
        return Boolean(quizForm.querySelector('input[name="quiz_q_' + q.id + '"]:checked'));
      });

      if (!allAnswered) {
        statusBanner.className = "alert-box alert-box--warning";
        statusBanner.textContent = "請先作答全部 3 題再送出驗證！";
        return;
      }

      let wrongCount = 0;
      currentQuestions.forEach(function (q) {
        const fieldset = questionsBox.querySelector('[data-question-id="' + q.id + '"]');
        const checked = quizForm.querySelector('input[name="quiz_q_' + q.id + '"]:checked');
        fieldset.classList.remove("is-wrong", "is-correct");
        if (Number(checked.value) === q.answerIndex) {
          fieldset.classList.add("is-correct");
        } else {
          fieldset.classList.add("is-wrong");
          wrongCount += 1;
        }
      });

      if (wrongCount === 0) {
        state.passed = true;
        saveQuizState(state);
        syncUIState();
        return;
      }

      state.remainingAttempts = Math.max(0, state.remainingAttempts - 1);

      if (state.remainingAttempts > 0) {
        saveQuizState(state);
        statusBanner.className = "alert-box alert-box--danger";
        statusBanner.textContent =
          "有 " + wrongCount + " 題回答錯誤（已用紅框標示），你還有 " + state.remainingAttempts + " 次改錯機會，請調整後再試！";
        syncUIState();
        return;
      }

      // 3 次改錯全數用盡
      state.failedRounds += 1;
      if (state.failedRounds >= MAX_DAILY_RETRIES) {
        state.locked24hUntil = Date.now() + LOCKOUT_24H_MS;
        state.cooldownUntil = 0;
      } else {
        state.cooldownUntil = Date.now() + COOLDOWN_MS;
      }
      saveQuizState(state);
      syncUIState();
    });

    if (redrawBtn) {
      redrawBtn.addEventListener("click", function () {
        currentQuestions = drawRandomQuestions(3);
        renderQuestions();
        statusBanner.className = "alert-box alert-box--info";
        statusBanner.textContent = "已重新抽取 3 題，請仔細作答！";
      });
    }

    if (demoResetBtn) {
      demoResetBtn.addEventListener("click", function () {
        localStorage.removeItem(STORAGE_KEY);
        state = loadQuizState();
        currentQuestions = drawRandomQuestions(3);
        renderQuestions();
        statusBanner.className = "alert-box alert-box--info";
        statusBanner.textContent = "已重置驗證狀態與冷卻紀錄，可以重新開始測試。";
        if (registerReceipt) registerReceipt.textContent = "";
        syncUIState();
      });
    }

    // 階段 B：自我介紹 300 字即時字數計數
    if (bioTextarea && bioCount) {
      const updateCount = function () {
        bioCount.textContent = bioTextarea.value.length + " / 300";
      };
      bioTextarea.addEventListener("input", updateCount);
      updateCount();
    }

    // 階段 B：動態新增物料分享連結欄位
    if (addUrlBtn && urlList) {
      addUrlBtn.addEventListener("click", function () {
        const currentRows = urlList.querySelectorAll(".url-row").length;
        if (currentRows >= 5) {
          addUrlBtn.disabled = true;
          addUrlBtn.textContent = "最多可附上 5 筆物料連結";
          return;
        }
        const row = document.createElement("div");
        row.className = "url-row";

        const input = document.createElement("input");
        input.type = "url";
        input.name = "materialUrls";
        input.className = "form-control";
        input.placeholder = "https://...";

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "btn btn--outline btn--sm";
        removeBtn.textContent = "移除";
        removeBtn.addEventListener("click", function () {
          row.remove();
          addUrlBtn.disabled = false;
          addUrlBtn.textContent = "＋ 再新增一筆物料連結";
        });

        row.appendChild(input);
        row.appendChild(removeBtn);
        urlList.appendChild(row);
      });
    }

    // 階段 B：送出入會表單與產生回執應援卡
    registerForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!state.passed) {
        alert("請先通過階段 A 的 42 粉絲知識驗證！");
        return;
      }

      const nickname = document.getElementById("reg-nickname").value.trim();
      const platform = document.getElementById("reg-social-platform").value;
      const handle = document.getElementById("reg-social-handle").value.trim();
      const bias = document.getElementById("reg-bias").value;
      const reason = document.getElementById("reg-reason").value.trim();
      const goal = document.getElementById("reg-goal").value.trim();
      const bio = bioTextarea ? bioTextarea.value.trim() : "";
      const agreed = document.getElementById("reg-agree").checked;

      const materials = Array.from(registerForm.querySelectorAll('input[name="regMaterials"]:checked')).map(function (el) {
        return el.value;
      });

      const rawUrls = Array.from(registerForm.querySelectorAll('input[name="materialUrls"]'))
        .map(function (el) {
          return el.value.trim();
        })
        .filter(Boolean);

      const invalidUrl = rawUrls.find(function (u) {
        return !isSafeHttpUrl(u);
      });

      if (invalidUrl) {
        registerReceipt.textContent = "";
        const err = document.createElement("div");
        err.className = "alert-box alert-box--danger";
        err.textContent = "物料連結格式不正確（" + invalidUrl + "），僅接受以 http:// 或 https:// 開頭的合法網址。";
        registerReceipt.appendChild(err);
        return;
      }

      if (!nickname || !handle || !bias || !reason || !goal || !agreed) return;

      registerReceipt.textContent = "";
      const receipt = document.createElement("article");
      receipt.className = "card";
      receipt.style.borderColor = "var(--color-primary)";

      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = "42club 入會申請模擬回執應援卡";

      const title = document.createElement("h4");
      title.className = "card__title";
      title.textContent = "歡迎準成員：" + nickname + "（" + bias + "）";

      const appendLine = function (labelText, valueText) {
        const p = document.createElement("p");
        p.className = "card__text";
        p.style.marginBottom = "0.45rem";
        const strong = document.createElement("strong");
        strong.textContent = labelText + "：";
        p.appendChild(strong);
        p.appendChild(document.createTextNode(valueText));
        receipt.appendChild(p);
      };

      receipt.appendChild(badge);
      receipt.appendChild(title);
      appendLine("聯繫帳號", platform + " · " + handle);
      appendLine("入坑原因", reason);
      appendLine("喜好物料", materials.length ? materials.join("、") : "未特別勾選");
      appendLine("期望收穫", goal);
      if (bio) {
        appendLine("自我介紹", bio);
      }

      if (rawUrls.length > 0) {
        const linksWrap = document.createElement("div");
        linksWrap.style.marginTop = "0.75rem";
        const linksLabel = document.createElement("strong");
        linksLabel.textContent = "分享物料連結：";
        linksWrap.appendChild(linksLabel);

        const ul = document.createElement("ul");
        ul.style.margin = "0.4rem 0 0";
        ul.style.paddingLeft = "1.2rem";
        rawUrls.forEach(function (u) {
          const li = document.createElement("li");
          const a = document.createElement("a");
          a.href = u;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = u;
          li.appendChild(a);
          ul.appendChild(li);
        });
        linksWrap.appendChild(ul);
        receipt.appendChild(linksWrap);
      }

      const note = document.createElement("div");
      note.className = "alert-box alert-box--success";
      note.textContent = "✓ 模擬申請送出完成！管理員覆核後將透過你填寫的社群帳號通知結果。";
      receipt.appendChild(note);

      registerReceipt.appendChild(receipt);
    });
  }

  /* ------------------------------------------------------------------------
     5. contact.html：一般聯繫／檢舉表單 & FAQ 手風琴
     ------------------------------------------------------------------------ */
  function initReportForm() {
    const form = document.getElementById("report-form");
    const feedback = document.getElementById("report-feedback");
    if (!form || !feedback) return;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const type = document.getElementById("report-type").value;
      const name = document.getElementById("report-name").value.trim();
      const reply = document.getElementById("report-reply").value.trim();
      const detail = document.getElementById("report-detail").value.trim();
      if (!name || !reply || !detail) return;

      feedback.textContent = "";
      const box = document.createElement("div");
      box.className = "alert-box alert-box--success";
      const strong = document.createElement("strong");
      strong.textContent = "✓ 已收到你的「" + type + "」回報！";
      const msg = document.createElement("p");
      msg.style.margin = "0.4rem 0 0";
      msg.textContent = "謝謝 " + name + "，值班管理員將於巡邏時段確認並透過「" + reply + "」回覆你。";
      box.appendChild(strong);
      box.appendChild(msg);
      feedback.appendChild(box);
      form.reset();
    });
  }

  function initFaqAccordion() {
    const triggers = document.querySelectorAll(".faq-trigger");
    if (!triggers.length) return;

    triggers.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const panelId = btn.getAttribute("aria-controls");
        const panel = panelId ? document.getElementById(panelId) : null;
        if (!panel) return;

        const isExpanded = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!isExpanded));
        panel.hidden = isExpanded;
      });
    });
  }

  /* ------------------------------------------------------------------------
     啟動所有模組
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    initMobileNav();
    initImageFallbacks();
    initMatcherDemo();
    initModerationDemo();
    initQuizAndRegistration();
    initReportForm();
    initFaqAccordion();
  });
})();
