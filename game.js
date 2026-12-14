(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const ui = {
    welcome: byId("welcome-screen"), game: byId("game-screen"), start: byId("start-button"),
    restart: byId("restart-button"), replay: byId("play-again-button"), sceneCounter: byId("scene-counter"),
    sceneTitle: byId("scene-title"), progress: byId("progress-fill"), progressTrack: document.querySelector(".progress-track"),
    art: byId("scene-art"), dialogue: byId("dialogue-card"), speaker: byId("speaker-name"), text: byId("dialogue-text"),
    choices: byId("choice-panel"), choiceButtons: byId("choice-buttons"), end: byId("end-card"), next: byId("next-button"),
    audioStatus: byId("audio-status"), player: byId("voice-player"), ambient: byId("ambient-player"), sfx: byId("sfx-player"),
    bgm: byId("bgm-player"), applause: byId("applause-player"),
    mute: byId("mute-button"), volume: byId("volume-range"),
    speedControl: byId("speed-control"), speed: byId("speed-range"), speedValue: byId("speed-value"),
    stage: document.querySelector(".story-stage"), walletBalance: byId("wallet-balance"), walletWarning: byId("wallet-warning"),
    outcome: byId("outcome-card"), outcomeTitle: byId("outcome-title"), outcomeAmount: byId("outcome-amount"),
    outcomeBalance: byId("outcome-balance"), outcomeNote: byId("outcome-note"),
    endingStarting: byId("ending-starting"), endingKnownLoss: byId("ending-known-loss"), endingGiftName: byId("ending-gift-name"), endingGift: byId("ending-gift"),
    endingLeft: byId("ending-left"), endingNote: byId("ending-note")
  };

  let scenes = [];
  let lines = [];
  let sceneIndex = 0;
  let queue = [];
  let queueIndex = 0;
  let timer = 0;
  let nextButtonTimer = 0;
  let sceneAdvanceTimer = 0;
  let playToken = 0;
  let advancedToken = -1;
  let endingResumeTimer = 0;
  let endingInteractionHandler = null;
  let endingHadInteraction = false;
  let muted = localStorage.getItem("tet-safe-muted") === "true";
  const storedVolumeText = localStorage.getItem("tet-safe-volume");
  const storedVolume = storedVolumeText === null ? 0.8 : Number(storedVolumeText);
  let volume = Number.isFinite(storedVolume) && storedVolume >= 0 && storedVolume <= 1 ? storedVolume : 0.8;
  const storedRateText = localStorage.getItem("tet-safe-rate");
  const storedRate = storedRateText === null ? 1 : Number(storedRateText);
  let playbackRate = Number.isFinite(storedRate) && storedRate >= 1 && storedRate <= 1.3 ? storedRate : 1;
  const playbackRateSupported = typeof HTMLMediaElement !== "undefined" && "playbackRate" in HTMLMediaElement.prototype;
  const audioCacheVersion = "20261215-refresh-1";
  const backgroundMusicPath = "audio/asian-new-year-celebration-144761.mp3";
  const applausePath = "audio/applause-cheer-236786.mp3";
  let started = false;
  let branchChosen = false;
  let budget = {
    starting_savings: 1000000,
    ending_gift_name: "Giỏ quà Tết nhỏ gồm trái cây và bánh kẹo",
    ending_gift_cost: 160000,
    known_losses: {}
  };
  let savings = budget.starting_savings;
  let knownLosses = 0;
  let unsafeChoiceSelected = false;

  function freshAudioUrl(path) {
    const url = new URL(path, document.baseURI);
    url.searchParams.set("v", audioCacheVersion);
    return url.href;
  }

  function formatMoney(amount) {
    return `${new Intl.NumberFormat("vi-VN").format(Math.max(0, amount))}đ`;
  }

  function updateWallet() {
    ui.walletBalance.textContent = formatMoney(savings);
    ui.walletWarning.hidden = !unsafeChoiceSelected;
  }

  function resetMoney() {
    savings = Number(budget.starting_savings) || 1000000;
    knownLosses = 0;
    unsafeChoiceSelected = false;
    updateWallet();
  }

  function applyChoiceMoney(scene, choice) {
    if (choice.key === "B") unsafeChoiceSelected = true;
    const key = `${scene.scene_id}:${choice.key}`;
    const amount = Number(budget.known_losses?.[key]) || 0;
    savings = Math.max(0, savings - amount);
    knownLosses += amount;
    updateWallet();
  }

  function updateEndingSummary() {
    const giftCost = Number(budget.ending_gift_cost) || 0;
    const canBuyGift = savings >= giftCost;
    const endingBalance = canBuyGift ? savings - giftCost : savings;
    ui.endingStarting.textContent = formatMoney(Number(budget.starting_savings) || 1000000);
    ui.endingKnownLoss.textContent = formatMoney(knownLosses);
    ui.endingGiftName.textContent = canBuyGift ? `${budget.ending_gift_name} tặng bố mẹ` : "Chưa mua giỏ quà Tết";
    ui.endingGift.textContent = canBuyGift ? formatMoney(giftCost) : "Chưa đủ quỹ";
    ui.endingLeft.textContent = formatMoney(endingBalance);
    ui.endingNote.textContent = unsafeChoiceSelected
      ? (budget.risk_note || "Hãy cùng bố mẹ kiểm tra số dư thực tế; thiệt hại không có con số cụ thể chưa được tính.")
      : (budget.accounting_note || "Số dư trừ các khoản có số tiền rõ trong kịch bản.");
  }

  function showChoiceOutcome(scene, choice) {
    ui.outcome.hidden = true;
    ui.stage.classList.remove("has-outcome");
    if (scene.scene_id !== "SCENE_04" || !choice.background) return;
    const amount = Number(budget.known_losses?.[`${scene.scene_id}:${choice.key}`]) || 0;
    const isRisk = choice.key === "B";
    ui.outcomeTitle.textContent = isRisk ? "GIAO DỊCH RỦI RO" : "LỰA CHỌN AN TOÀN";
    ui.outcomeAmount.textContent = isRisk ? `−${formatMoney(amount)}` : "0đ bị mất";
    ui.outcomeBalance.textContent = `Quỹ quà Tết còn ${formatMoney(savings)}`;
    ui.outcomeNote.textContent = isRisk ? "Minh chưa nhận được giỏ quà." : "Minh đã kiểm tra trước khi mua.";
    ui.outcome.classList.toggle("is-risk", isRisk);
    ui.stage.classList.add("has-outcome");
    ui.outcome.hidden = false;
  }

  function setAudioControls() {
    ui.volume.value = String(volume);
    ui.player.volume = volume;
    ui.player.muted = muted || volume === 0;
    ui.ambient.volume = Math.min(1, volume * 0.18);
    ui.ambient.muted = muted || volume === 0;
    ui.sfx.volume = Math.min(1, volume * 0.5);
    ui.sfx.muted = muted || volume === 0;
    ui.bgm.volume = Math.min(1, volume * 0.28);
    ui.bgm.muted = muted || volume === 0;
    ui.applause.volume = Math.min(1, volume * 0.55);
    ui.applause.muted = muted || volume === 0;
    if (playbackRateSupported) {
      ui.player.playbackRate = playbackRate;
      if ("preservesPitch" in ui.player) ui.player.preservesPitch = true;
      else if ("webkitPreservesPitch" in ui.player) ui.player.webkitPreservesPitch = true;
      else if ("mozPreservesPitch" in ui.player) ui.player.mozPreservesPitch = true;
    }
    ui.speed.value = String(playbackRate);
    ui.speedValue.textContent = `${Number(playbackRate.toFixed(2))}×`;
    ui.mute.textContent = muted || volume === 0 ? "Âm thanh: tắt" : "Âm thanh: bật";
    ui.mute.setAttribute("aria-pressed", String(muted || volume === 0));
  }

  function stopClip() {
    window.clearTimeout(timer);
    window.clearTimeout(nextButtonTimer);
    timer = 0;
    nextButtonTimer = 0;
    ui.player.onplay = null;
    ui.player.onended = null;
    ui.player.onerror = null;
    ui.player.pause();
    ui.player.removeAttribute("src");
    ui.player.load();
  }

  function playAmbience(path) {
    ui.ambient.pause();
    ui.ambient.removeAttribute("src");
    ui.ambient.load();
    if (!path || muted || volume === 0) return;
    ui.ambient.src = freshAudioUrl(path);
    ui.ambient.volume = Math.min(1, volume * 0.18);
    ui.ambient.muted = false;
    const attempt = ui.ambient.play();
    if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
  }

  function stopAmbience() {
    ui.ambient.pause();
    ui.ambient.removeAttribute("src");
    ui.ambient.load();
  }

  function startBackgroundMusic(restart = false) {
    if (muted || volume === 0 || started && ui.end.hidden) return;
    if (!ui.bgm.getAttribute("src")) ui.bgm.src = freshAudioUrl(backgroundMusicPath);
    if (restart) {
      try { ui.bgm.currentTime = 0; } catch (_) {}
    }
    ui.bgm.volume = Math.min(1, volume * 0.28);
    ui.bgm.muted = false;
    const attempt = ui.bgm.play();
    if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
  }

  function stopBackgroundMusic(reset = true) {
    ui.bgm.pause();
    if (reset) {
      try { ui.bgm.currentTime = 0; } catch (_) {}
    }
  }

  function stopApplause() {
    ui.applause.pause();
    try { ui.applause.currentTime = 0; } catch (_) {}
  }

  function stopEndingSequence() {
    window.clearTimeout(endingResumeTimer);
    endingResumeTimer = 0;
    if (endingInteractionHandler) {
      document.removeEventListener("pointerdown", endingInteractionHandler, true);
      document.removeEventListener("keydown", endingInteractionHandler, true);
      endingInteractionHandler = null;
    }
    stopApplause();
  }

  function startEndingSequence() {
    stopEndingSequence();
    stopAmbience();
    stopBackgroundMusic();
    endingHadInteraction = false;
    endingInteractionHandler = () => { endingHadInteraction = true; };
    document.addEventListener("pointerdown", endingInteractionHandler, true);
    document.addEventListener("keydown", endingInteractionHandler, true);
    ui.applause.src = freshAudioUrl(applausePath);
    ui.applause.currentTime = 0;
    ui.applause.volume = Math.min(1, volume * 0.55);
    ui.applause.muted = muted || volume === 0;
    if (!ui.applause.muted) {
      const attempt = ui.applause.play();
      if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
    }
    endingResumeTimer = window.setTimeout(() => {
      const resumeMusic = !endingHadInteraction;
      stopEndingSequence();
      if (resumeMusic) startBackgroundMusic(true);
    }, 5000);
  }

  function unlockWelcomeMusic() {
    if (!started && !ui.welcome.hidden) startBackgroundMusic();
  }

  function playLineEffect(line) {
    if (line.voice_id !== "VOICE_SMS" || muted || volume === 0) return;
    ui.sfx.pause();
    ui.sfx.src = freshAudioUrl("audio/sfx/notification.wav");
    ui.sfx.volume = Math.min(1, volume * 0.5);
    ui.sfx.muted = false;
    const attempt = ui.sfx.play();
    if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
  }

  function lineDuration(text) {
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(2400, Math.min(14500, (words / 2.65 + 0.45) * 1000));
  }

  function fallbackAdvance(token, text) {
    if (token !== playToken || timer) return;
    ui.audioStatus.textContent = "Chưa có MP3 cho câu này · phụ đề sẽ tự chuyển tiếp.";
    timer = window.setTimeout(() => advanceLine(token), lineDuration(text));
  }

  function playLine(line) {
    stopClip();
    const token = ++playToken;
    advancedToken = -1;
    ui.dialogue.hidden = false;
    ui.choices.hidden = true;
    ui.end.hidden = true;
    ui.speaker.textContent = line.speaker;
    ui.text.textContent = line.tts_text;
    playLineEffect(line);
    ui.next.hidden = false;
    ui.next.disabled = true;
    ui.next.innerHTML = 'Bỏ qua câu <span aria-hidden="true">→</span>';
    nextButtonTimer = window.setTimeout(() => {
      if (token === playToken) ui.next.disabled = false;
    }, 500);

    if (muted || volume === 0) {
      ui.audioStatus.textContent = "Âm thanh đang tắt · phụ đề sẽ tự chuyển tiếp.";
      fallbackAdvance(token, line.tts_text);
      return;
    }

    ui.audioStatus.textContent = "Đang tìm file giọng nói…";
    ui.player.src = freshAudioUrl(line.audio_path);
    ui.player.volume = volume;
    ui.player.muted = false;
    if (playbackRateSupported) ui.player.playbackRate = playbackRate;
    ui.player.onplay = () => {
      if (token === playToken) ui.audioStatus.textContent = `Đang phát lời thoại · ${Number(playbackRate.toFixed(2))}×`;
    };
    ui.player.onended = () => advanceLine(token);
    ui.player.onerror = () => fallbackAdvance(token, line.tts_text);

    const attempt = ui.player.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => fallbackAdvance(token, line.tts_text));
    }
  }

  function advanceLine(token = playToken) {
    if (token !== playToken || advancedToken === token) return;
    advancedToken = token;
    stopClip();
    queueIndex += 1;
    showNextLine();
  }

  function showNextLine() {
    if (queueIndex < queue.length) {
      playLine(queue[queueIndex]);
      return;
    }
    finishScene();
  }

  function linesFor(sceneId, branch) {
    const lineNumber = (line) => Number(line.line_id.match(/_L(\d+)$/)?.[1]) || 0;
    return lines
      .filter((line) => line.scene_id === sceneId && line.branch === branch)
      .sort((a, b) => lineNumber(a) - lineNumber(b) || a.line_id.localeCompare(b.line_id));
  }

  function beginScene(index) {
    window.clearTimeout(sceneAdvanceTimer);
    sceneAdvanceTimer = 0;
    stopEndingSequence();
    stopBackgroundMusic();
    stopClip();
    playToken += 1;
    branchChosen = false;
    if (index === 0) resetMoney();
    sceneIndex = index;
    const scene = scenes[sceneIndex];
    ui.stage.classList.remove("scene-entering");
    ui.stage.classList.remove("has-outcome");
    ui.outcome.hidden = true;
    void ui.stage.offsetWidth;
    ui.stage.classList.add("scene-entering");
    queue = linesFor(scene.scene_id, "main");
    queueIndex = 0;
    ui.sceneCounter.textContent = `PHÂN CẢNH ${sceneIndex + 1} / ${scenes.length}`;
    ui.sceneTitle.textContent = scene.title;
    ui.art.src = scene.background;
    ui.art.alt = `Minh trong bối cảnh ngày Tết · ${scene.title}`;
    playAmbience(scene.ambience);
    ui.progress.style.width = `${((sceneIndex + 1) / scenes.length) * 100}%`;
    ui.progressTrack.setAttribute("aria-valuenow", String(sceneIndex + 1));
    ui.dialogue.hidden = false;
    ui.choices.hidden = true;
    ui.end.hidden = true;
    ui.audioStatus.textContent = "Đang chạy câu chuyện…";
    showNextLine();
  }

  function finishScene() {
    stopClip();
    playToken += 1;
    ui.next.hidden = true;
    const scene = scenes[sceneIndex];
    if (scene.choices.length && !branchChosen) {
      showChoices(scene);
      return;
    }
    if (scene.next === "END" || sceneIndex === scenes.length - 1) {
      ui.dialogue.hidden = true;
      ui.choices.hidden = true;
      updateEndingSummary();
      ui.end.hidden = false;
      ui.next.hidden = true;
      ui.audioStatus.textContent = "Tiếng vỗ tay kết thúc · nhạc Tết tiếp tục sau 5 giây nếu em chưa thao tác.";
      startEndingSequence();
      return;
    }
    sceneAdvanceTimer = window.setTimeout(() => {
      sceneAdvanceTimer = 0;
      beginScene(sceneIndex + 1);
    }, 500);
  }

  function showChoices(scene) {
    ui.dialogue.hidden = true;
    ui.choices.hidden = false;
    ui.next.hidden = true;
    ui.audioStatus.textContent = "Đến lượt bạn chọn hướng đi cho Minh.";
    ui.choiceButtons.replaceChildren();
    for (const choice of scene.choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice-button";
      button.innerHTML = `<span class="choice-key">${choice.key}</span><span></span>`;
      button.lastElementChild.textContent = choice.label;
      button.addEventListener("click", () => chooseBranch(scene, choice));
      ui.choiceButtons.append(button);
    }
  }

  function chooseBranch(scene, choice) {
    branchChosen = true;
    ui.choices.hidden = true;
    applyChoiceMoney(scene, choice);
    if (choice.background) {
      ui.art.src = choice.background;
      ui.art.alt = choice.background_alt || `Minh · ${scene.title}`;
    }
    showChoiceOutcome(scene, choice);
    queue = [...linesFor(scene.scene_id, choice.key), ...linesFor(scene.scene_id, "converge")];
    queueIndex = 0;
    showNextLine();
  }

  function startGame() {
    started = true;
    stopEndingSequence();
    stopBackgroundMusic();
    ui.welcome.hidden = true;
    ui.game.hidden = false;
    beginScene(0);
  }

  async function loadGame() {
    try {
      const [gameResponse, manifestResponse] = await Promise.all([
        fetch("game-data.json", { cache: "no-store" }), fetch("voice-manifest.json", { cache: "no-store" })
      ]);
      if (!gameResponse.ok || !manifestResponse.ok) throw new Error("Game data could not be loaded.");
      const gameData = await gameResponse.json();
      lines = await manifestResponse.json();
      scenes = gameData.scenes;
      if (gameData.budget) budget = gameData.budget;
      resetMoney();
    } catch (error) {
      ui.start.disabled = true;
      ui.start.textContent = "Không thể tải dữ liệu trò chơi";
      console.error(error);
    }
  }

  ui.start.addEventListener("click", startGame);
  ui.restart.addEventListener("click", () => { if (started) beginScene(0); });
  ui.replay.addEventListener("click", () => beginScene(0));
  ui.next.addEventListener("click", () => advanceLine());
  ui.mute.addEventListener("click", () => {
    muted = !muted;
    localStorage.setItem("tet-safe-muted", String(muted));
    setAudioControls();
    if (muted || volume === 0) {
      ui.ambient.pause();
      ui.bgm.pause();
      ui.applause.pause();
    } else if (!started) startBackgroundMusic();
    else if (!ui.game.hidden && !ui.end.hidden && !endingResumeTimer) startBackgroundMusic();
    else if (!ui.game.hidden && ui.end.hidden) playAmbience(scenes[sceneIndex]?.ambience);
    if (started && !ui.game.hidden && !ui.dialogue.hidden && queue[queueIndex]) playLine(queue[queueIndex]);
  });
  ui.volume.addEventListener("input", () => {
    volume = Number(ui.volume.value);
    localStorage.setItem("tet-safe-volume", String(volume));
    setAudioControls();
    if (!muted && volume > 0 && !started) startBackgroundMusic();
    else if (!muted && volume > 0 && !ui.end.hidden && !endingResumeTimer) startBackgroundMusic();
  });
  ui.speed.addEventListener("input", () => {
    if (!playbackRateSupported) return;
    playbackRate = Number(ui.speed.value);
    localStorage.setItem("tet-safe-rate", String(playbackRate));
    setAudioControls();
  });
  ui.speedControl.hidden = !playbackRateSupported;
  setAudioControls();
  document.addEventListener("pointerdown", unlockWelcomeMusic, { passive: true });
  document.addEventListener("keydown", unlockWelcomeMusic);
  unlockWelcomeMusic();
  loadGame();
})();
