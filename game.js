/* ==========================================================================
   Chronicle — History & Inventions Timeline Game Engine (15-Turn Edition)
   ========================================================================== */

(() => {
  "use strict";

  const ALL_EVENTS = Array.isArray(window.HISTORY_EVENTS) ? window.HISTORY_EVENTS : [];
  const TOTAL_TURNS = 15;

  // DOM References
  const elDatasetBadge = document.getElementById("dataset-badge");
  const elTurn = document.getElementById("turn-value");
  const elScore = document.getElementById("score-value");
  const elPackCount = document.getElementById("pack-count");
  const elBest = document.getElementById("best-value");
  const elModeSelect = document.getElementById("mode-select");
  const elBtnArchive = document.getElementById("btn-archive");
  const elBtnSound = document.getElementById("btn-sound");
  const elBtnRestart = document.getElementById("btn-restart");

  const elFeedback = document.getElementById("feedback-banner");
  const elFeedbackText = document.getElementById("feedback-text");

  const elMysteryCard = document.getElementById("mystery-card");
  const elMysteryType = document.getElementById("mystery-type");
  const elMysteryCategory = document.getElementById("mystery-category");
  const elMysteryYear = document.getElementById("mystery-year");
  const elMysteryTitle = document.getElementById("mystery-title");
  const elMysterySummary = document.getElementById("mystery-summary");

  const elTimelineViewport = document.getElementById("timeline-viewport");
  const elTimelineTrack = document.getElementById("timeline-track");
  const elTimelineSpan = document.getElementById("timeline-span");
  const elScrollLeft = document.getElementById("scroll-left");
  const elScrollRight = document.getElementById("scroll-right");

  // End-of-Game Modal
  const elGoModal = document.getElementById("gameover-modal");
  const elGoNewBest = document.getElementById("new-best-badge");
  const elGoScore = document.getElementById("go-score");
  const elGoPack = document.getElementById("go-pack");
  const elGoBest = document.getElementById("go-best");
  const elGoRankTitle = document.getElementById("go-rank-title");
  const elGoRankSub = document.getElementById("go-rank-sub");
  const elGoShareGrid = document.getElementById("go-share-grid");
  const elBtnShareWhatsapp = document.getElementById("btn-share-whatsapp");
  const elBtnShareEmail = document.getElementById("btn-share-email");
  const elBtnShareCopy = document.getElementById("btn-share-copy");
  const elBtnShareNative = document.getElementById("btn-share-native");
  const elGoMissedPanel = document.getElementById("go-missed-panel");
  const elGoMissedCount = document.getElementById("go-missed-count");
  const elGoMissedList = document.getElementById("go-missed-list");
  const elGoRecapCount = document.getElementById("go-recap-count");
  const elGoRecapList = document.getElementById("go-recap-list");
  const elGoPlayAgain = document.getElementById("go-play-again");
  const elGoBrowse = document.getElementById("go-browse");

  // Archive Modal
  const elArchiveModal = document.getElementById("archive-modal");
  const elArchiveClose = document.getElementById("archive-close");
  const elArchiveSearch = document.getElementById("archive-search");
  const elArchiveType = document.getElementById("archive-type");
  const elArchiveEra = document.getElementById("archive-era");
  const elArchiveCount = document.getElementById("archive-count");
  const elArchiveTbody = document.getElementById("archive-tbody");

  const PUBLIC_GAME_URL = "https://rbomb22.github.io/Time-Cards/";

  // Game State
  const state = {
    mode: "all",
    deck: [],
    pack: [],
    missedCards: [],
    turnResults: [],
    currentCard: null,
    turn: 1,
    score: 0,
    isGameOver: false,
    isTransitioning: false,
    selectedSlotIndex: null,
    lastAddedId: null,
    soundEnabled: true,
    audioCtx: null,
    pendingTimer: null,
  };

  function formatYear(year) {
    if (year < 0) return `${Math.abs(year)} BC`;
    if (year > 0 && year < 1000) return `${year} AD`;
    return `${year}`;
  }

  function storageKeyForMode(mode) {
    return `chronicle_best15_${mode}`;
  }

  function getBestScore(mode) {
    try {
      const val = parseInt(localStorage.getItem(storageKeyForMode(mode)) || "0", 10);
      return Number.isFinite(val) ? val : 0;
    } catch {
      return 0;
    }
  }

  function setBestScore(mode, val) {
    try {
      localStorage.setItem(storageKeyForMode(mode), String(val));
    } catch {
      // Ignore storage errors
    }
  }

  function getRankTitle(score) {
    if (score >= 15) return "History Expert";
    if (score >= 13) return "Master Historian";
    if (score >= 10) return "History Professor";
    if (score >= 7) return "History Buff";
    if (score >= 4) return "History Student";
    return "History Novice";
  }

  function playTone(type) {
    if (!state.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!state.audioCtx) state.audioCtx = new AudioCtx();
      const ctx = state.audioCtx;
      if (ctx.state === "suspended") ctx.resume();

      const now = ctx.currentTime;
      if (type === "correct") {
        [523.25, 659.25, 783.99].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, now + i * 0.065);
          gain.gain.setValueAtTime(0.001, now + i * 0.065);
          gain.gain.exponentialRampToValueAtTime(0.1, now + i * 0.065 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.28);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.065);
          osc.stop(now + i * 0.065 + 0.3);
        });
      } else if (type === "wrong") {
        [240, 175].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(freq, now + i * 0.12);
          gain.gain.setValueAtTime(0.001, now + i * 0.12);
          gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.12 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.32);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.12);
          osc.stop(now + i * 0.12 + 0.35);
        });
      } else if (type === "finish") {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, now + i * 0.08);
          gain.gain.setValueAtTime(0.001, now + i * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.1, now + i * 0.08 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.36);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.08);
          osc.stop(now + i * 0.08 + 0.38);
        });
      }
    } catch {
      // Ignore audio errors
    }
  }

  function shuffle(array) {
    const arr = array.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function getFilteredPool(mode) {
    if (mode === "invention") return ALL_EVENTS.filter((e) => e.type === "invention");
    if (mode === "event") return ALL_EVENTS.filter((e) => e.type === "event");
    return ALL_EVENTS;
  }

  function updateModeDropdownCounts() {
    const total = ALL_EVENTS.length;
    const invCount = ALL_EVENTS.filter((e) => e.type === "invention").length;
    const evtCount = ALL_EVENTS.filter((e) => e.type === "event").length;

    const opts = elModeSelect.options;
    if (opts[0]) opts[0].textContent = `All Cards (${total.toLocaleString()})`;
    if (opts[1]) opts[1].textContent = `Inventions Only (${invCount.toLocaleString()})`;
    if (opts[2]) opts[2].textContent = `Historic Events Only (${evtCount.toLocaleString()})`;

    if (total > 0) {
      const minY = Math.min(...ALL_EVENTS.map((e) => e.year));
      const maxY = Math.max(...ALL_EVENTS.map((e) => e.year));
      elDatasetBadge.textContent = `${total.toLocaleString()} Events & Inventions · ${formatYear(minY)} – ${formatYear(maxY)}`;
    }
  }

  function setFeedback(text, variant = "neutral") {
    elFeedbackText.textContent = text;
    elFeedback.classList.remove("is-correct", "is-wrong");
    if (variant === "correct") elFeedback.classList.add("is-correct");
    if (variant === "wrong") elFeedback.classList.add("is-wrong");
  }

  function updateStatsUI() {
    const displayTurn = Math.min(state.turn, TOTAL_TURNS);
    elTurn.textContent = `${displayTurn} / ${TOTAL_TURNS}`;
    elScore.textContent = `${state.score} / ${TOTAL_TURNS}`;
    elPackCount.textContent = String(state.pack.length);
    elBest.textContent = `${getBestScore(state.mode)} / ${TOTAL_TURNS}`;
  }

  function startNewGame() {
    if (state.pendingTimer) {
      clearTimeout(state.pendingTimer);
      state.pendingTimer = null;
    }
    closeGameOver();
    const pool = getFilteredPool(state.mode);
    if (pool.length < TOTAL_TURNS + 1) {
      setFeedback("Dataset not loaded yet. Please ensure data/events.js is available.", "wrong");
      return;
    }

    state.deck = shuffle(pool);
    const starter = state.deck.pop();
    state.pack = [starter];
    state.missedCards = [];
    state.turnResults = [];
    state.currentCard = state.deck.pop();
    state.turn = 1;
    state.score = 0;
    state.isGameOver = false;
    state.isTransitioning = false;
    state.selectedSlotIndex = null;
    state.lastAddedId = starter.id;

    updateStatsUI();
    renderMysteryCard(false);
    renderTimeline();
    setFeedback(
      `Turn 1 of ${TOTAL_TURNS}: Your starting card is "${starter.title}" (${formatYear(starter.year)}). Place the new card before or after it!`,
      "neutral"
    );
  }

  function renderMysteryCard(revealYear = false) {
    const card = state.currentCard;
    if (!card) return;

    elMysteryCard.style.animation = "none";
    void elMysteryCard.offsetWidth;
    elMysteryCard.style.animation = "";
    elMysteryCard.classList.remove("is-shake");

    const isInv = card.type === "invention";
    elMysteryType.textContent = isInv ? "Invention" : "Historic Event";
    elMysteryType.className = `badge ${isInv ? "badge--invention" : "badge--event"}`;
    elMysteryCategory.textContent = card.category;
    elMysteryTitle.textContent = card.title;
    elMysterySummary.textContent = card.summary;

    if (revealYear) {
      elMysteryYear.className = "card-year-seal card-year-seal--revealed";
      elMysteryYear.innerHTML = `<span>${formatYear(card.year)}</span>`;
    } else {
      elMysteryYear.className = "card-year-seal card-year-seal--hidden";
      elMysteryYear.innerHTML = `<span>? ? ? ?</span>`;
    }
  }

  function getSlotLabelAndRange(slotIndex) {
    const pack = state.pack;
    if (slotIndex === 0) {
      return { label: "Before", range: formatYear(pack[0].year) };
    }
    if (slotIndex === pack.length) {
      return { label: "After", range: formatYear(pack[pack.length - 1].year) };
    }
    return {
      label: "Between",
      range: `${formatYear(pack[slotIndex - 1].year)} & ${formatYear(pack[slotIndex].year)}`,
    };
  }

  function renderTimeline(highlightResult = null) {
    elTimelineTrack.innerHTML = "";
    const pack = state.pack;

    if (pack.length > 0) {
      const firstYear = formatYear(pack[0].year);
      const lastYear = formatYear(pack[pack.length - 1].year);
      elTimelineSpan.textContent =
        pack.length === 1 ? `(${firstYear})` : `(${firstYear} → ${lastYear})`;
    } else {
      elTimelineSpan.textContent = "";
    }

    const totalSlots = pack.length + 1;

    for (let i = 0; i < totalSlots; i++) {
      const slotBtn = document.createElement("button");
      slotBtn.type = "button";
      slotBtn.className = "place-slot";
      slotBtn.dataset.slotIndex = String(i);
      slotBtn.disabled = state.isGameOver || state.isTransitioning;

      if (state.selectedSlotIndex === i) {
        slotBtn.classList.add("is-selected");
      }

      if (highlightResult) {
        if (i === highlightResult.correctSlot) {
          slotBtn.classList.add("is-correct-reveal");
        } else if (i === highlightResult.chosenSlot) {
          slotBtn.classList.add("is-wrong-reveal");
        }
      }

      const { label, range } = getSlotLabelAndRange(i);
      slotBtn.innerHTML = `
        <span class="slot-plus">+</span>
        <span class="slot-label">${label}</span>
        <span class="slot-range">${range}</span>
      `;

      slotBtn.addEventListener("click", () => handlePlacement(i));

      slotBtn.addEventListener("dragover", (e) => {
        if (state.isGameOver || state.isTransitioning) return;
        e.preventDefault();
        slotBtn.classList.add("is-drag-over");
      });
      slotBtn.addEventListener("dragleave", () => {
        slotBtn.classList.remove("is-drag-over");
      });
      slotBtn.addEventListener("drop", (e) => {
        e.preventDefault();
        slotBtn.classList.remove("is-drag-over");
        handlePlacement(i);
      });

      elTimelineTrack.appendChild(slotBtn);

      if (i < pack.length) {
        const card = pack[i];
        const cardEl = document.createElement("article");
        cardEl.className = "card card--placed";
        cardEl.setAttribute("role", "listitem");
        cardEl.dataset.cardId = String(card.id);

        if (card.id === state.lastAddedId) {
          cardEl.classList.add(state.score === 0 ? "is-starter" : "is-just-added");
        }

        const isInv = card.type === "invention";
        cardEl.innerHTML = `
          <div>
            <div class="card-top">
              <span class="badge ${isInv ? "badge--invention" : "badge--event"}">${isInv ? "Invention" : "Event"}</span>
              <span class="badge badge--category">${escapeHtml(card.category)}</span>
            </div>
            <div class="card-year-seal card-year-seal--revealed">${formatYear(card.year)}</div>
            <h4 class="card-title">${escapeHtml(card.title)}</h4>
          </div>
          <p class="card-summary">${escapeHtml(card.summary)}</p>
        `;
        elTimelineTrack.appendChild(cardEl);
      }
    }

    if (!highlightResult && state.lastAddedId !== null) {
      const target = elTimelineTrack.querySelector(`[data-card-id="${state.lastAddedId}"]`);
      if (target) {
        requestAnimationFrame(() => {
          target.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        });
      }
    }
  }

  function isPlacementCorrect(slotIndex, cardYear) {
    const pack = state.pack;
    const prevYear = slotIndex > 0 ? pack[slotIndex - 1].year : -Infinity;
    const nextYear = slotIndex < pack.length ? pack[slotIndex].year : Infinity;
    return cardYear >= prevYear && cardYear <= nextYear;
  }

  function findCorrectSlotIndex(cardYear) {
    for (let i = 0; i <= state.pack.length; i++) {
      if (isPlacementCorrect(i, cardYear)) return i;
    }
    return state.pack.length;
  }

  function advanceOrFinish() {
    if (state.turn >= TOTAL_TURNS || state.deck.length === 0) {
      state.isGameOver = true;
      state.isTransitioning = false;
      const prevBest = getBestScore(state.mode);
      const isNewBest = state.score > prevBest;
      if (isNewBest) {
        setBestScore(state.mode, state.score);
      }
      updateStatsUI();
      renderTimeline();
      playTone("finish");
      openGameOver(isNewBest);
      return;
    }

    state.turn += 1;
    state.currentCard = state.deck.pop();
    state.isTransitioning = false;
    updateStatsUI();
    renderMysteryCard(false);
    renderTimeline();
  }

  function handlePlacement(slotIndex) {
    if (state.isGameOver || state.isTransitioning || !state.currentCard) return;

    const card = state.currentCard;
    state.selectedSlotIndex = null;

    if (isPlacementCorrect(slotIndex, card.year)) {
      state.isTransitioning = true;
      playTone("correct");

      state.pack.splice(slotIndex, 0, card);
      state.score += 1;
      state.turnResults.push(true);
      state.lastAddedId = card.id;

      const isLastTurn = state.turn >= TOTAL_TURNS;
      setFeedback(
        isLastTurn
          ? `✓ Correct! "${card.title}" (${formatYear(card.year)}) added to your pack. Final turn complete!`
          : `✓ Correct! "${card.title}" (${formatYear(card.year)}) added to your pack — on to Turn ${state.turn + 1} of ${TOTAL_TURNS}.`,
        "correct"
      );

      if (isLastTurn) {
        updateStatsUI();
        renderTimeline();
        state.pendingTimer = setTimeout(() => {
          state.pendingTimer = null;
          advanceOrFinish();
        }, 700);
      } else {
        advanceOrFinish();
      }
    } else {
      // Wrong: do NOT add the card to the pack; briefly show where it belonged, then move to next turn
      state.isTransitioning = true;
      playTone("wrong");
      state.missedCards.push(card);
      state.turnResults.push(false);

      const correctSlot = findCorrectSlotIndex(card.year);
      renderMysteryCard(true);
      elMysteryCard.classList.add("is-shake");
      renderTimeline({ chosenSlot: slotIndex, correctSlot });

      const correctDesc = getSlotLabelAndRange(correctSlot);
      const whereText = `${correctDesc.label} ${correctDesc.range}`;
      const isLastTurn = state.turn >= TOTAL_TURNS;
      setFeedback(
        isLastTurn
          ? `✕ Missed! "${card.title}" happened in ${formatYear(card.year)} (${whereText}). Card discarded — tallying final score…`
          : `✕ Missed! "${card.title}" happened in ${formatYear(card.year)} (${whereText}). Card discarded — moving to Turn ${state.turn + 1} of ${TOTAL_TURNS}…`,
        "wrong"
      );

      const correctSlotEl = elTimelineTrack.querySelector(`[data-slot-index="${correctSlot}"]`);
      if (correctSlotEl) {
        correctSlotEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }

      state.pendingTimer = setTimeout(() => {
        state.pendingTimer = null;
        advanceOrFinish();
      }, 1500);
    }
  }

  function getShareUrl() {
    const loc = window.location;
    if (
      loc.protocol === "file:" ||
      loc.hostname === "localhost" ||
      loc.hostname === "127.0.0.1"
    ) {
      return PUBLIC_GAME_URL;
    }
    return `${loc.origin}${loc.pathname}`;
  }

  function buildShareMessage() {
    const rank = getRankTitle(state.score);
    const grid = state.turnResults.map((ok) => (ok ? "🟩" : "🟥")).join("");
    const url = getShareUrl();
    return {
      subject: `Time Cards: I scored ${state.score}/${TOTAL_TURNS} (${rank})!`,
      grid,
      url,
      text: `⏳ Time Cards — ${state.score}/${TOTAL_TURNS} (${rank})\n${grid}\nCan you beat my score? Play here: ${url}`,
    };
  }

  function openGameOver(isNewBest) {
    const best = getBestScore(state.mode);
    const pct = Math.round((state.score / TOTAL_TURNS) * 100);

    elGoScore.textContent = `${state.score} / ${TOTAL_TURNS}`;
    elGoPack.textContent = String(state.pack.length);
    elGoBest.textContent = `${best} / ${TOTAL_TURNS}`;
    elGoNewBest.hidden = !(isNewBest && state.score > 0);

    elGoRankTitle.textContent = getRankTitle(state.score);
    elGoRankSub.textContent = `${pct}% accuracy across ${TOTAL_TURNS} turns`;

    const share = buildShareMessage();
    elGoShareGrid.textContent = share.grid;
    elBtnShareWhatsapp.href = `https://wa.me/?text=${encodeURIComponent(share.text)}`;
    elBtnShareEmail.href = `mailto:?subject=${encodeURIComponent(share.subject)}&body=${encodeURIComponent(share.text)}`;
    elBtnShareCopy.textContent = "Copy Result";
    elBtnShareNative.hidden = typeof navigator.share !== "function";

    if (state.missedCards.length === 0) {
      elGoMissedPanel.hidden = true;
    } else {
      elGoMissedPanel.hidden = false;
      elGoMissedCount.textContent = String(state.missedCards.length);
      elGoMissedList.innerHTML = state.missedCards
        .map(
          (c) => `
        <div class="recap-item">
          <span class="recap-year">${formatYear(c.year)}</span>
          <span class="recap-title">${escapeHtml(c.title)}</span>
          <span class="recap-type">${c.type === "invention" ? "Invention" : "Event"}</span>
        </div>
      `
        )
        .join("");
    }

    elGoRecapCount.textContent = String(state.pack.length);
    elGoRecapList.innerHTML = state.pack
      .map(
        (c) => `
      <div class="recap-item">
        <span class="recap-year">${formatYear(c.year)}</span>
        <span class="recap-title">${escapeHtml(c.title)}</span>
        <span class="recap-type">${c.type === "invention" ? "Invention" : "Event"}</span>
      </div>
    `
      )
      .join("");

    elGoModal.hidden = false;
    elGoPlayAgain.focus();
  }

  function closeGameOver() {
    elGoModal.hidden = true;
  }

  function openArchive() {
    renderArchiveTable();
    elArchiveModal.hidden = false;
    elArchiveSearch.focus();
  }

  function closeArchive() {
    elArchiveModal.hidden = true;
  }

  function matchesEra(year, era) {
    if (era === "all") return true;
    if (era === "ancient") return year <= 499;
    if (era === "medieval") return year >= 500 && year <= 1699;
    if (era === "industrial") return year >= 1700 && year <= 1899;
    if (era === "20th") return year >= 1900 && year <= 1979;
    if (era === "modern") return year >= 1980;
    return true;
  }

  function renderArchiveTable() {
    const q = elArchiveSearch.value.trim().toLowerCase();
    const typeFilter = elArchiveType.value;
    const eraFilter = elArchiveEra.value;

    const filtered = ALL_EVENTS.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (!matchesEra(item.year, eraFilter)) return false;
      if (q) {
        const hay = `${formatYear(item.year)} ${item.year} ${item.title} ${item.category} ${item.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    elArchiveCount.textContent = `${filtered.length.toLocaleString()} of ${ALL_EVENTS.length.toLocaleString()} shown`;

    const rowsHtml = filtered
      .map(
        (item) => `
      <tr>
        <td class="archive-year-cell">${formatYear(item.year)}</td>
        <td class="archive-title-cell">
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.summary)}</span>
        </td>
        <td><span class="badge ${item.type === "invention" ? "badge--invention" : "badge--event"}">${item.type === "invention" ? "Invention" : "Event"}</span></td>
        <td>${escapeHtml(item.category)}</td>
      </tr>
    `
      )
      .join("");

    elArchiveTbody.innerHTML =
      rowsHtml ||
      `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:24px;">No matching events found.</td></tr>`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Smooth Pointer Drag-and-Drop (works on desktop mouse AND iPhone/touch screens)
  const drag = {
    active: false,
    started: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    offsetX: 0,
    offsetY: 0,
    ghost: null,
    hoveredSlotIndex: null,
    autoScrollRaf: null,
    lastClientX: 0,
    lastClientY: 0,
  };

  function clearSlotDragHighlights() {
    elTimelineTrack.querySelectorAll(".place-slot.is-drag-over").forEach((el) => {
      el.classList.remove("is-drag-over");
    });
  }

  function findSlotAtPoint(clientX, clientY) {
    const vpRect = elTimelineViewport.getBoundingClientRect();
    // Generous vertical margin around the timeline viewport so dropping feels forgiving
    if (clientY < vpRect.top - 50 || clientY > vpRect.bottom + 50) {
      return null;
    }

    const slots = Array.from(elTimelineTrack.querySelectorAll(".place-slot"));
    let bestSlot = null;
    let bestDist = Infinity;

    for (const slot of slots) {
      const r = slot.getBoundingClientRect();
      // Skip slots scrolled completely out of view
      if (r.right < vpRect.left - 20 || r.left > vpRect.right + 20) continue;

      // Direct hit inside expanded slot box
      if (
        clientX >= r.left - 18 &&
        clientX <= r.right + 18 &&
        clientY >= r.top - 30 &&
        clientY <= r.bottom + 30
      ) {
        const cx = (r.left + r.right) / 2;
        const dist = Math.abs(clientX - cx);
        if (dist < bestDist) {
          bestDist = dist;
          bestSlot = slot;
        }
      }
    }

    return bestSlot ? parseInt(bestSlot.dataset.slotIndex, 10) : null;
  }

  function updateAutoScroll() {
    if (!drag.active || !drag.started) {
      drag.autoScrollRaf = null;
      return;
    }
    const vpRect = elTimelineViewport.getBoundingClientRect();
    const edge = 64;
    if (drag.lastClientY >= vpRect.top - 40 && drag.lastClientY <= vpRect.bottom + 40) {
      if (drag.lastClientX < vpRect.left + edge) {
        elTimelineViewport.scrollLeft -= 9;
      } else if (drag.lastClientX > vpRect.right - edge) {
        elTimelineViewport.scrollLeft += 9;
      }
    }
    const slotIdx = findSlotAtPoint(drag.lastClientX, drag.lastClientY);
    if (slotIdx !== drag.hoveredSlotIndex) {
      drag.hoveredSlotIndex = slotIdx;
      clearSlotDragHighlights();
      if (slotIdx !== null) {
        const el = elTimelineTrack.querySelector(`[data-slot-index="${slotIdx}"]`);
        if (el) el.classList.add("is-drag-over");
      }
    }
    drag.autoScrollRaf = requestAnimationFrame(updateAutoScroll);
  }

  function cleanupDrag() {
    if (drag.autoScrollRaf) {
      cancelAnimationFrame(drag.autoScrollRaf);
      drag.autoScrollRaf = null;
    }
    if (drag.ghost) {
      drag.ghost.remove();
      drag.ghost = null;
    }
    elMysteryCard.classList.remove("is-dragging");
    clearSlotDragHighlights();
    drag.active = false;
    drag.started = false;
    drag.pointerId = null;
    drag.hoveredSlotIndex = null;
  }

  elMysteryCard.setAttribute("draggable", "false");

  elMysteryCard.addEventListener("pointerdown", (e) => {
    if (state.isGameOver || state.isTransitioning || !state.currentCard) return;
    if (e.button !== undefined && e.button !== 0) return;

    const rect = elMysteryCard.getBoundingClientRect();
    drag.active = true;
    drag.started = false;
    drag.pointerId = e.pointerId;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.offsetX = e.clientX - rect.left;
    drag.offsetY = e.clientY - rect.top;
    drag.lastClientX = e.clientX;
    drag.lastClientY = e.clientY;

    try {
      elMysteryCard.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture isn't available
    }
  });

  elMysteryCard.addEventListener("pointermove", (e) => {
    if (!drag.active || e.pointerId !== drag.pointerId) return;

    drag.lastClientX = e.clientX;
    drag.lastClientY = e.clientY;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.started) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.started = true;

      const rect = elMysteryCard.getBoundingClientRect();
      const ghost = elMysteryCard.cloneNode(true);
      ghost.removeAttribute("id");
      ghost.classList.add("drag-ghost");
      ghost.style.width = `${rect.width}px`;
      ghost.style.left = `${e.clientX - drag.offsetX}px`;
      ghost.style.top = `${e.clientY - drag.offsetY}px`;
      document.body.appendChild(ghost);
      drag.ghost = ghost;

      elMysteryCard.classList.add("is-dragging");
      drag.autoScrollRaf = requestAnimationFrame(updateAutoScroll);
    }

    if (drag.ghost) {
      drag.ghost.style.left = `${e.clientX - drag.offsetX}px`;
      drag.ghost.style.top = `${e.clientY - drag.offsetY}px`;
    }
  });

  elMysteryCard.addEventListener("pointerup", (e) => {
    if (!drag.active || e.pointerId !== drag.pointerId) return;

    const dropSlot = drag.started ? findSlotAtPoint(e.clientX, e.clientY) : null;
    try {
      elMysteryCard.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    cleanupDrag();

    if (dropSlot !== null) {
      handlePlacement(dropSlot);
    }
  });

  elMysteryCard.addEventListener("pointercancel", () => {
    if (drag.active) cleanupDrag();
  });

  elModeSelect.addEventListener("change", () => {
    state.mode = elModeSelect.value;
    startNewGame();
  });

  elBtnRestart.addEventListener("click", startNewGame);
  elGoPlayAgain.addEventListener("click", startNewGame);

  elBtnShareCopy.addEventListener("click", async () => {
    const { text } = buildShareMessage();
    try {
      await navigator.clipboard.writeText(text);
      elBtnShareCopy.textContent = "✓ Copied!";
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      elBtnShareCopy.textContent = "✓ Copied!";
    }
    setTimeout(() => {
      elBtnShareCopy.textContent = "Copy Result";
    }, 2000);
  });

  elBtnShareNative.addEventListener("click", async () => {
    if (typeof navigator.share !== "function") return;
    const share = buildShareMessage();
    try {
      await navigator.share({
        title: share.subject,
        text: share.text,
        url: share.url,
      });
    } catch {
      // User dismissed native share sheet
    }
  });

  elBtnSound.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    elBtnSound.textContent = state.soundEnabled ? "🔊" : "🔇";
    elBtnSound.title = state.soundEnabled ? "Sound on" : "Sound muted";
  });

  elBtnArchive.addEventListener("click", openArchive);
  elGoBrowse.addEventListener("click", () => {
    closeGameOver();
    openArchive();
  });
  elArchiveClose.addEventListener("click", closeArchive);

  elArchiveModal.addEventListener("click", (e) => {
    if (e.target === elArchiveModal) closeArchive();
  });

  elArchiveSearch.addEventListener("input", renderArchiveTable);
  elArchiveType.addEventListener("change", renderArchiveTable);
  elArchiveEra.addEventListener("change", renderArchiveTable);

  elScrollLeft.addEventListener("click", () => {
    elTimelineViewport.scrollBy({ left: -320, behavior: "smooth" });
  });
  elScrollRight.addEventListener("click", () => {
    elTimelineViewport.scrollBy({ left: 320, behavior: "smooth" });
  });

  document.addEventListener("keydown", (e) => {
    if (!elArchiveModal.hidden) {
      if (e.key === "Escape") closeArchive();
      return;
    }

    if (!elGoModal.hidden) {
      if (e.key === "Enter" || e.key.toLowerCase() === "r") {
        e.preventDefault();
        startNewGame();
      }
      return;
    }

    if (state.isGameOver || state.isTransitioning) return;
    const totalSlots = state.pack.length + 1;

    if (e.key === "ArrowRight") {
      e.preventDefault();
      state.selectedSlotIndex =
        state.selectedSlotIndex === null ? 0 : (state.selectedSlotIndex + 1) % totalSlots;
      highlightSelectedSlot();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      state.selectedSlotIndex =
        state.selectedSlotIndex === null
          ? totalSlots - 1
          : (state.selectedSlotIndex - 1 + totalSlots) % totalSlots;
      highlightSelectedSlot();
    } else if (e.key === "Enter" && state.selectedSlotIndex !== null) {
      e.preventDefault();
      handlePlacement(state.selectedSlotIndex);
    }
  });

  function highlightSelectedSlot() {
    const slots = elTimelineTrack.querySelectorAll(".place-slot");
    slots.forEach((btn) => {
      const idx = parseInt(btn.dataset.slotIndex, 10);
      const isSel = idx === state.selectedSlotIndex;
      btn.classList.toggle("is-selected", isSel);
      if (isSel) {
        btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    });
  }

  updateModeDropdownCounts();
  startNewGame();
})();
