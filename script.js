/* ==========================================================
   Rock Paper Scissors — Ultimate Duel  |  Game Logic
   ========================================================== */

(() => {
  "use strict";

  // ── DOM refs ─────────────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const screens = {
    menu: $("#menuScreen"),
    settings: $("#settingsScreen"),
    game: $("#gameScreen"),
    gameover: $("#gameOverScreen"),
  };

  const dom = {
    themeToggle: $("#themeToggle"),
    soundToggle: $("#soundToggle"),
    // Menu
    btnVsComputer: $("#btnVsComputer"),
    btnVsPlayer: $("#btnVsPlayer"),
    btnSettings: $("#btnSettings"),
    // Settings
    settingsBack: $("#settingsBack"),
    settingsSave: $("#settingsSave"),
    roundOptions: $("#roundOptions"),
    difficultyOptions: $("#difficultyOptions"),
    difficultyGroup: $("#difficultyGroup"),
    p1NameInput: $("#p1NameInput"),
    p2NameInput: $("#p2NameInput"),
    // Game
    gameBack: $("#gameBack"),
    roundBadge: $("#roundBadge"),
    matchInfo: $("#matchInfo"),
    p1Name: $("#p1Name"),
    p2Name: $("#p2Name"),
    p1Score: $("#p1Score"),
    p2Score: $("#p2Score"),
    p1Streak: $("#p1Streak"),
    p2Streak: $("#p2Streak"),
    p1Card: $("#p1Card"),
    p2Card: $("#p2Card"),
    p1Choice: $("#p1Choice"),
    p2Choice: $("#p2Choice"),
    p1ChoiceLabel: $("#p1ChoiceLabel"),
    p2ChoiceLabel: $("#p2ChoiceLabel"),
    arenaClash: $("#arenaClash"),
    resultBanner: $("#resultBanner"),
    resultText: $("#resultText"),
    weaponBar: $("#weaponBar"),
    weaponPrompt: $("#weaponPrompt"),
    weaponButtons: $("#weaponButtons"),
    actionBar: $("#actionBar"),
    btnNextRound: $("#btnNextRound"),
    historyList: $("#historyList"),
    // Game over
    trophyArea: $("#trophyArea"),
    gameoverTitle: $("#gameoverTitle"),
    gameoverSubtitle: $("#gameoverSubtitle"),
    finalScore: $("#finalScore"),
    totalRounds: $("#totalRounds"),
    longestStreak: $("#longestStreak"),
    btnRematch: $("#btnRematch"),
    btnBackMenu: $("#btnBackMenu"),
    // Two player modal
    twoPlayerModal: $("#twoPlayerModal"),
    modalTurnTitle: $("#modalTurnTitle"),
    passDeviceModal: $("#passDeviceModal"),
    passDeviceTitle: $("#passDeviceTitle"),
    btnReady: $("#btnReady"),
    // Canvases
    particleCanvas: $("#particleCanvas"),
    confettiCanvas: $("#confettiCanvas"),
  };

  // ── Game State ───────────────────────────────────────────
  const WEAPONS = ["rock", "paper", "scissors"];
  const WEAPON_EMOJI = { rock: "🪨", paper: "📄", scissors: "✂️" };
  const WEAPON_NAMES = { rock: "Rock", paper: "Paper", scissors: "Scissors" };

  let state = {
    mode: "computer", // "computer" | "player"
    roundsToWin: 3, // 0 = unlimited
    difficulty: "medium",
    p1Name: "Player 1",
    p2Name: "Computer",
    p1Score: 0,
    p2Score: 0,
    currentRound: 1,
    draws: 0,
    p1Streak: 0,
    p2Streak: 0,
    p1MaxStreak: 0,
    p2MaxStreak: 0,
    history: [],
    // two player
    twoPlayerP1Choice: null,
    // AI pattern tracking
    playerHistory: [],
    soundEnabled: true,
  };

  // ── Audio Context (Web Audio API) ────────────────────────
  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = "sine", vol = 0.12) {
    if (!state.soundEnabled) return;
    try {
      const ctx = ensureAudio();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (_) {}
  }

  function sfxClick() { playTone(600, 0.08, "sine", 0.08); }
  function sfxSelect() { playTone(880, 0.12, "sine", 0.1); }
  function sfxWin() {
    playTone(523, 0.15, "sine", 0.12);
    setTimeout(() => playTone(659, 0.15, "sine", 0.12), 120);
    setTimeout(() => playTone(784, 0.25, "sine", 0.14), 240);
  }
  function sfxLose() {
    playTone(400, 0.2, "sawtooth", 0.06);
    setTimeout(() => playTone(300, 0.3, "sawtooth", 0.05), 150);
  }
  function sfxDraw() { playTone(440, 0.2, "triangle", 0.08); }
  function sfxGameover() {
    playTone(523, 0.12, "sine", 0.12);
    setTimeout(() => playTone(659, 0.12, "sine", 0.12), 100);
    setTimeout(() => playTone(784, 0.12, "sine", 0.12), 200);
    setTimeout(() => playTone(1047, 0.35, "sine", 0.15), 300);
  }

  // ── Theme ────────────────────────────────────────────────
  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("rps_theme", theme);
    // sync settings chips
    $$("[data-set-theme]").forEach((b) => {
      b.classList.toggle("active", b.dataset.setTheme === theme);
    });
  }

  dom.themeToggle.addEventListener("click", () => {
    sfxClick();
    const current = document.documentElement.getAttribute("data-theme");
    setTheme(current === "dark" ? "light" : "dark");
  });

  $$("[data-set-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfxClick();
      setTheme(btn.dataset.setTheme);
    });
  });

  // init theme
  const savedTheme = localStorage.getItem("rps_theme") || "dark";
  setTheme(savedTheme);

  // ── Sound toggle ─────────────────────────────────────────
  function updateSoundUI() {
    document.body.classList.toggle("sound-on", state.soundEnabled);
  }

  dom.soundToggle.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    updateSoundUI();
    if (state.soundEnabled) sfxClick();
  });

  document.body.classList.add("sound-on");

  // ── Screen navigation ────────────────────────────────────
  function showScreen(name) {
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
  }

  // ── Menu ─────────────────────────────────────────────────
  dom.btnVsComputer.addEventListener("click", () => {
    sfxSelect();
    state.mode = "computer";
    startGame();
  });

  dom.btnVsPlayer.addEventListener("click", () => {
    sfxSelect();
    state.mode = "player";
    startGame();
  });

  dom.btnSettings.addEventListener("click", () => {
    sfxClick();
    dom.p1NameInput.value = state.p1Name;
    dom.p2NameInput.value = state.p2Name;
    showScreen("settings");
  });

  // ── Settings ─────────────────────────────────────────────
  dom.settingsBack.addEventListener("click", () => {
    sfxClick();
    showScreen("menu");
  });

  dom.settingsSave.addEventListener("click", () => {
    sfxSelect();
    // read names
    const n1 = dom.p1NameInput.value.trim();
    const n2 = dom.p2NameInput.value.trim();
    if (n1) state.p1Name = n1;
    if (n2) state.p2Name = n2;
    showScreen("menu");
  });

  // chip selection (rounds)
  dom.roundOptions.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    sfxClick();
    dom.roundOptions.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    state.roundsToWin = parseInt(chip.dataset.rounds, 10);
  });

  // chip selection (difficulty)
  dom.difficultyOptions.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    sfxClick();
    dom.difficultyOptions.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    state.difficulty = chip.dataset.difficulty;
  });

  // ── Start Game ───────────────────────────────────────────
  function startGame() {
    state.p1Score = 0;
    state.p2Score = 0;
    state.currentRound = 1;
    state.draws = 0;
    state.p1Streak = 0;
    state.p2Streak = 0;
    state.p1MaxStreak = 0;
    state.p2MaxStreak = 0;
    state.history = [];
    state.playerHistory = [];
    state.twoPlayerP1Choice = null;

    // Names
    const n1 = dom.p1NameInput.value.trim() || "Player 1";
    const n2 = dom.p2NameInput.value.trim() || (state.mode === "computer" ? "Computer" : "Player 2");
    state.p1Name = n1;
    state.p2Name = n2;

    dom.p1Name.textContent = state.p1Name;
    dom.p2Name.textContent = state.p2Name;
    dom.p1Score.textContent = "0";
    dom.p2Score.textContent = "0";
    dom.p1Streak.textContent = "";
    dom.p2Streak.textContent = "";
    dom.p1Card.className = "score-card player1-card";
    dom.p2Card.className = "score-card player2-card";

    dom.matchInfo.textContent = state.roundsToWin > 0 ? `Best of ${state.roundsToWin * 2 - 1}` : "Unlimited";

    resetArena();
    dom.historyList.innerHTML = "";
    showScreen("game");
  }

  function resetArena() {
    dom.roundBadge.textContent = `Round ${state.currentRound}`;
    dom.p1Choice.querySelector(".choice-emoji").textContent = "❓";
    dom.p2Choice.querySelector(".choice-emoji").textContent = "❓";
    dom.p1Choice.className = "choice-display";
    dom.p2Choice.className = "choice-display";
    dom.p1ChoiceLabel.textContent = "Waiting…";
    dom.p2ChoiceLabel.textContent = "Waiting…";
    dom.arenaClash.classList.remove("visible");
    dom.resultBanner.classList.add("hidden");
    dom.resultBanner.className = "result-banner hidden";
    dom.weaponBar.classList.remove("hidden");
    dom.actionBar.classList.add("hidden");
    dom.weaponPrompt.textContent = state.mode === "player"
      ? `${state.p1Name}, choose your weapon!`
      : "Choose your weapon!";

    // remove selected state
    $$(".weapon-btn").forEach((b) => b.classList.remove("selected"));
  }

  // ── Game back ────────────────────────────────────────────
  dom.gameBack.addEventListener("click", () => {
    sfxClick();
    showScreen("menu");
  });

  // ── Weapon selection (VS Computer) ──────────────────────
  dom.weaponButtons.addEventListener("click", (e) => {
    const btn = e.target.closest(".weapon-btn");
    if (!btn) return;
    sfxSelect();
    const weapon = btn.dataset.weapon;

    if (state.mode === "computer") {
      playRoundVsComputer(weapon);
    } else {
      // Two player — player 1 picks
      state.twoPlayerP1Choice = weapon;
      // Show pass device modal
      dom.weaponBar.classList.add("hidden");
      dom.passDeviceTitle.textContent = `Pass the device to ${state.p2Name}`;
      dom.passDeviceModal.classList.remove("hidden");
    }
  });

  // ── Two player modal flow ───────────────────────────────
  dom.btnReady.addEventListener("click", () => {
    sfxClick();
    dom.passDeviceModal.classList.add("hidden");
    // show pick modal for player 2
    dom.modalTurnTitle.textContent = `${state.p2Name}'s Turn`;
    dom.twoPlayerModal.classList.remove("hidden");
  });

  // modal weapon pick
  $$(".modal-weapon").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfxSelect();
      const p2Weapon = btn.dataset.weapon;
      dom.twoPlayerModal.classList.add("hidden");
      resolveRound(state.twoPlayerP1Choice, p2Weapon);
      state.twoPlayerP1Choice = null;
    });
  });

  // ── AI Logic ─────────────────────────────────────────────
  function getComputerChoice() {
    if (state.difficulty === "easy") {
      // slightly biased — repeats last move more often
      return WEAPONS[Math.floor(Math.random() * 3)];
    }

    if (state.difficulty === "hard") {
      // counter the player's most frequent move
      if (state.playerHistory.length >= 3) {
        const freq = { rock: 0, paper: 0, scissors: 0 };
        // weight recent moves more
        state.playerHistory.forEach((m, i) => {
          freq[m] += 1 + i * 0.3;
        });
        const predicted = Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0];
        // counter predicted move
        const counterMap = { rock: "paper", paper: "scissors", scissors: "rock" };
        // 60% counter, 40% random
        if (Math.random() < 0.6) return counterMap[predicted];
      }
    }

    // medium — pure random
    return WEAPONS[Math.floor(Math.random() * 3)];
  }

  // ── Play round vs computer ──────────────────────────────
  function playRoundVsComputer(playerWeapon) {
    state.playerHistory.push(playerWeapon);
    dom.weaponBar.classList.add("hidden");

    // Show player choice immediately
    dom.p1Choice.querySelector(".choice-emoji").textContent = WEAPON_EMOJI[playerWeapon];
    dom.p1Choice.classList.add("reveal");
    dom.p1ChoiceLabel.textContent = WEAPON_NAMES[playerWeapon];

    // Computer "thinking" animation
    dom.p2Choice.classList.add("shake");
    dom.p2ChoiceLabel.textContent = "Thinking…";

    const thinkEmojis = ["🪨", "📄", "✂️"];
    let thinkIdx = 0;
    const thinkInterval = setInterval(() => {
      dom.p2Choice.querySelector(".choice-emoji").textContent = thinkEmojis[thinkIdx % 3];
      thinkIdx++;
    }, 100);

    // Reveal after delay
    setTimeout(() => {
      clearInterval(thinkInterval);
      dom.p2Choice.classList.remove("shake");
      const cpuWeapon = getComputerChoice();
      resolveRound(playerWeapon, cpuWeapon);
    }, 800);
  }

  // ── Resolve round ───────────────────────────────────────
  function resolveRound(p1Weapon, p2Weapon) {
    // Show choices
    dom.p1Choice.querySelector(".choice-emoji").textContent = WEAPON_EMOJI[p1Weapon];
    dom.p2Choice.querySelector(".choice-emoji").textContent = WEAPON_EMOJI[p2Weapon];
    dom.p1Choice.classList.add("reveal");
    dom.p2Choice.classList.add("reveal");
    dom.p1ChoiceLabel.textContent = WEAPON_NAMES[p1Weapon];
    dom.p2ChoiceLabel.textContent = WEAPON_NAMES[p2Weapon];

    // Clash animation
    dom.arenaClash.classList.add("visible");

    // Determine winner
    let result; // "p1" | "p2" | "draw"
    if (p1Weapon === p2Weapon) {
      result = "draw";
    } else if (
      (p1Weapon === "rock" && p2Weapon === "scissors") ||
      (p1Weapon === "paper" && p2Weapon === "rock") ||
      (p1Weapon === "scissors" && p2Weapon === "paper")
    ) {
      result = "p1";
    } else {
      result = "p2";
    }

    // Update score & streaks
    if (result === "p1") {
      state.p1Score++;
      state.p1Streak++;
      state.p2Streak = 0;
      if (state.p1Streak > state.p1MaxStreak) state.p1MaxStreak = state.p1Streak;
    } else if (result === "p2") {
      state.p2Score++;
      state.p2Streak++;
      state.p1Streak = 0;
      if (state.p2Streak > state.p2MaxStreak) state.p2MaxStreak = state.p2Streak;
    } else {
      state.draws++;
      state.p1Streak = 0;
      state.p2Streak = 0;
    }

    dom.p1Score.textContent = state.p1Score;
    dom.p2Score.textContent = state.p2Score;
    dom.p1Streak.textContent = state.p1Streak > 1 ? `🔥 ${state.p1Streak} streak` : "";
    dom.p2Streak.textContent = state.p2Streak > 1 ? `🔥 ${state.p2Streak} streak` : "";

    // Visual feedback
    dom.p1Card.className = "score-card player1-card";
    dom.p2Card.className = "score-card player2-card";

    if (result === "p1") {
      dom.p1Choice.classList.add("winner");
      dom.p2Choice.classList.add("loser");
      dom.p1Card.classList.add("winner-glow");
      dom.p2Card.classList.add("loser-glow");
      dom.resultBanner.className = "result-banner win";
      dom.resultText.textContent = `${state.p1Name} wins this round! 🎉`;
      sfxWin();
    } else if (result === "p2") {
      dom.p2Choice.classList.add("winner");
      dom.p1Choice.classList.add("loser");
      dom.p2Card.classList.add("winner-glow");
      dom.p1Card.classList.add("loser-glow");
      dom.resultBanner.className = "result-banner lose";
      dom.resultText.textContent = `${state.p2Name} wins this round!`;
      sfxLose();
    } else {
      dom.resultBanner.className = "result-banner draw";
      dom.resultText.textContent = "It's a draw! 🤝";
      sfxDraw();
    }

    dom.resultBanner.classList.remove("hidden");

    // History
    addHistoryItem(state.currentRound, p1Weapon, p2Weapon, result);

    // Check match end
    if (state.roundsToWin > 0 && (state.p1Score >= state.roundsToWin || state.p2Score >= state.roundsToWin)) {
      dom.btnNextRound.textContent = "View Results 🏆";
      dom.btnNextRound.onclick = () => endMatch(result === "p1" ? state.p1Name : state.p2Name);
    } else {
      dom.btnNextRound.textContent = "Next Round →";
      dom.btnNextRound.onclick = () => {
        sfxClick();
        state.currentRound++;
        resetArena();
      };
    }

    dom.actionBar.classList.remove("hidden");
  }

  // ── History ──────────────────────────────────────────────
  function addHistoryItem(round, p1w, p2w, result) {
    const item = document.createElement("div");
    item.className = "history-item";

    const rClass = result === "p1" ? "win" : result === "p2" ? "lose" : "draw";
    const rText = result === "p1" ? state.p1Name : result === "p2" ? state.p2Name : "Draw";

    item.innerHTML = `
      <span class="history-round">#${round}</span>
      <span class="history-choices">${WEAPON_EMOJI[p1w]} vs ${WEAPON_EMOJI[p2w]}</span>
      <span class="history-result ${rClass}">${rText}</span>
    `;

    dom.historyList.prepend(item);
    state.history.push({ round, p1w, p2w, result });
  }

  // ── End Match ────────────────────────────────────────────
  function endMatch(winnerName) {
    sfxGameover();

    dom.gameoverTitle.textContent = "Victory!";
    dom.gameoverSubtitle.textContent = `${winnerName} wins the match!`;
    dom.finalScore.textContent = `${state.p1Score} – ${state.p2Score}`;
    dom.totalRounds.textContent = state.currentRound;
    const maxStreak = Math.max(state.p1MaxStreak, state.p2MaxStreak);
    dom.longestStreak.textContent = maxStreak > 0 ? `${maxStreak} 🔥` : "—";

    showScreen("gameover");
    launchConfetti();
  }

  // ── Rematch / Back ──────────────────────────────────────
  dom.btnRematch.addEventListener("click", () => {
    sfxSelect();
    startGame();
  });

  dom.btnBackMenu.addEventListener("click", () => {
    sfxClick();
    showScreen("menu");
  });

  // ── Next round button ───────────────────────────────────
  dom.btnNextRound.addEventListener("click", () => {
    sfxClick();
    state.currentRound++;
    resetArena();
  });

  // ── Particle background (Memphis Memphis shapes) ─────────
  function initParticles() {
    const canvas = dom.particleCanvas;
    const ctx = canvas.getContext("2d");
    let shapes = [];
    let animId;

    const shapesList = ["triangle", "cross", "circle", "square", "donut"];
    const colors = ["#ffd166", "#ff8baa", "#06d6a0", "#a29bfe", "#ef476f"];

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    function createShape() {
      return {
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        type: shapesList[Math.floor(Math.random() * shapesList.length)],
        size: Math.random() * 24 + 10,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: (Math.random() - 0.5) * 0.5,
        speedY: (Math.random() - 0.5) * 0.5,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.015,
        opacity: Math.random() * 0.18 + 0.05,
      };
    }

    function init() {
      resize();
      shapes = [];
      const count = Math.min(35, Math.floor((canvas.width * canvas.height) / 35000));
      for (let i = 0; i < count; i++) {
        shapes.push(createShape());
      }
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      shapes.forEach((s) => {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rotation);
        ctx.globalAlpha = s.opacity;
        ctx.strokeStyle = s.color;
        ctx.fillStyle = s.color;
        ctx.lineWidth = 2.5;

        if (s.type === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, s.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.type === "donut") {
          ctx.beginPath();
          ctx.arc(0, 0, s.size / 2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, s.size / 4, 0, Math.PI * 2);
          ctx.stroke();
        } else if (s.type === "square") {
          ctx.beginPath();
          ctx.rect(-s.size / 2, -s.size / 2, s.size, s.size);
          ctx.stroke();
        } else if (s.type === "triangle") {
          ctx.beginPath();
          ctx.moveTo(0, -s.size / 2);
          ctx.lineTo(s.size / 2, s.size / 2);
          ctx.lineTo(-s.size / 2, s.size / 2);
          ctx.closePath();
          ctx.stroke();
        } else if (s.type === "cross") {
          ctx.beginPath();
          ctx.moveTo(-s.size / 2, 0);
          ctx.lineTo(s.size / 2, 0);
          ctx.moveTo(0, -s.size / 2);
          ctx.lineTo(0, s.size / 2);
          ctx.stroke();
        }

        ctx.restore();

        // Update positions
        s.x += s.speedX;
        s.y += s.speedY;
        s.rotation += s.rotSpeed;

        // screen boundary wraps/bounces
        if (s.x < -40) s.x = canvas.width + 40;
        if (s.x > canvas.width + 40) s.x = -40;
        if (s.y < -40) s.y = canvas.height + 40;
        if (s.y > canvas.height + 40) s.y = -40;
      });

      animId = requestAnimationFrame(draw);
    }

    window.addEventListener("resize", () => {
      resize();
    });

    init();
    draw();
  }

  // ── Confetti ─────────────────────────────────────────────
  function launchConfetti() {
    const canvas = dom.confettiCanvas;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const pieces = [];
    const colors = ["#7c5cff", "#ff6baa", "#00d4aa", "#ffd166", "#06d6a0", "#ef476f", "#118ab2"];

    for (let i = 0; i < 150; i++) {
      pieces.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 200,
        y: canvas.height / 2,
        w: Math.random() * 10 + 5,
        h: Math.random() * 6 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 14,
        vy: Math.random() * -16 - 4,
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 10,
        gravity: 0.25 + Math.random() * 0.15,
        opacity: 1,
      });
    }

    let frame = 0;
    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      pieces.forEach((p) => {
        if (p.opacity <= 0) return;
        alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();

        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.99;
        p.rotation += p.rotSpeed;

        if (frame > 60) {
          p.opacity -= 0.012;
        }
      });

      frame++;
      if (alive && frame < 240) {
        requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    animate();
  }

  // ── Keyboard shortcuts ──────────────────────────────────
  document.addEventListener("keydown", (e) => {
    if (!screens.game.classList.contains("active")) return;
    if (dom.twoPlayerModal.classList.contains("hidden") === false) return;
    if (dom.passDeviceModal.classList.contains("hidden") === false) return;
    if (dom.weaponBar.classList.contains("hidden")) return;

    const key = e.key.toLowerCase();
    if (key === "r" || key === "1") {
      const btn = $('[data-weapon="rock"]');
      if (btn) btn.click();
    } else if (key === "p" || key === "2") {
      const btn = $('[data-weapon="paper"]');
      if (btn) btn.click();
    } else if (key === "s" || key === "3") {
      const btn = $('[data-weapon="scissors"]');
      if (btn) btn.click();
    }
  });

  // ── Init ─────────────────────────────────────────────────
  initParticles();
  updateSoundUI();
})();
