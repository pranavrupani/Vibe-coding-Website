const app = document.getElementById("app");
const clicker = document.getElementById("clicker");
const counterEl = document.getElementById("counter");
const streakEl = document.getElementById("streak-value");
const comboEl = document.getElementById("combo-value");
const progressEl = document.getElementById("mystery-progress");
const popupLayer = document.getElementById("popup-layer");
const particleLayer = document.getElementById("particle-layer");
const radialLayer = document.getElementById("radial-layer");
const megaLayer = document.getElementById("mega-layer");
const flashLayer = document.getElementById("flash-layer");
const emojiRain = document.getElementById("emoji-rain");
const floatingField = document.getElementById("floating-field");
const milestoneReadout = document.getElementById("milestone-readout");
const milestoneModal = document.getElementById("milestone-modal");
const milestoneTitle = document.getElementById("milestone-title");
const milestoneMessage = document.getElementById("milestone-message");
const milestoneContinue = document.getElementById("milestone-continue");

const finalOverlay = document.getElementById("final-overlay");
const finalLineOne = document.getElementById("final-line-one");
const finalLineTwo = document.getElementById("final-line-two");
const finalBadge = document.getElementById("final-badge");
const finalCrown = document.getElementById("final-crown");

const MILESTONES = {
  5: "nice start",
  10: "that felt satisfying",
  20: "smooth rhythm",
  30: "keep this streak alive",
  40: "something is building",
  50: "halfway to something special",
  60: "don't lose the flow",
  70: "almost ready",
  80: "keep going",
  90: "so close",
  95: "just a little more",
  99: "one more"
};

const REWARD_WORDS = [
  "✨ NICE ✨",
  "🔥 STREAK +1",
  "⚡ PERFECT",
  "🎉 BONUS",
  "💥 CLEAN HIT",
  "🧠 DOPAMINE +5",
  "✨ LUCKY"
];

const BURST_ITEMS = ["✨", "⭐", "⚡", "🧠", "🔥", "💥", "❇", "✦", "🎉"];
const RAIN_ITEMS = ["✨", "🧠", "⚡", "🔥", "⭐", "🎉", "💫"];

let clicks = 0;
let streak = 0;
let combo = 1;
let lastClickTime = 0;
let nextMegaAt = randomInt(7, 12);
let isFinalizing = false;
let isMilestoneOpen = false;
let milestoneUnlockTimer = null;

let audioCtx = null;
let audioUnlocked = false;

const ambientParticles = [];
let ambientRAF = null;
let ambientStopped = false;

initAmbient();
updateUI();

clicker.addEventListener("click", (event) => {
  if (!audioUnlocked) {
    initAudio();
  }

  if (isFinalizing || clicks >= 100) {
    return;
  }

  if (isMilestoneOpen) {
    return;
  }

  const now = performance.now();
  if (now - lastClickTime > 2400) {
    streak = 0;
  }
  lastClickTime = now;

  clicks += 1;
  streak += 1;
  combo = Math.max(1, 1 + Math.floor(streak / 10));

  clicker.classList.remove("bounce");
  void clicker.offsetWidth;
  clicker.classList.add("bounce");

  app.classList.remove("screen-pulse");
  void app.offsetWidth;
  app.classList.add("screen-pulse");

  const x = event.clientX;
  const y = event.clientY;

  spawnRipple(x, y);
  spawnBurst(x, y, 24);
  spawnRewardPopup();
  playClickStack();

  if (MILESTONES[clicks]) {
    showMilestone(clicks, MILESTONES[clicks]);
  }

  if (clicks === nextMegaAt && clicks < 100) {
    triggerMegaEvent();
    nextMegaAt += randomInt(7, 12);
  }

  updateUI();
  applyFocus();

  if (clicks === 100) {
    runFinalSequence();
  }
});

function updateUI() {
  counterEl.textContent = `Clicks: ${clicks} / 100`;
  streakEl.textContent = String(streak);
  comboEl.textContent = String(combo);

  const progress = Math.min(100, Math.floor((clicks / 100) * 100));
  progressEl.style.width = `${progress}%`;

  if (!MILESTONES[clicks]) {
    milestoneReadout.textContent = clicks < 100 ? "Flow state rising..." : "Ready";
  }
}

function applyFocus() {
  const focus = Math.min(1, clicks / 100);
  const vortexIntensity = Math.min(1, Math.pow(focus, 0.88));
  const latePull = Math.max(0, (clicks - 70) / 30);
  const buttonGrow = focus * 0.2;
  const bgDark = 0.12 + focus * 0.55;
  const hudDim = 1 - Math.max(0, focus - 0.35) * 0.85;

  document.documentElement.style.setProperty("--focus", focus.toFixed(3));
  document.documentElement.style.setProperty("--vortex-intensity", vortexIntensity.toFixed(3));
  document.documentElement.style.setProperty("--late-pull", latePull.toFixed(3));
  document.documentElement.style.setProperty("--button-grow", buttonGrow.toFixed(3));
  document.documentElement.style.setProperty("--bg-dark", bgDark.toFixed(3));
  document.documentElement.style.setProperty("--hud-dim", hudDim.toFixed(3));
}

function spawnRewardPopup() {
  const el = document.createElement("div");
  el.className = "reward-popup";
  el.textContent = REWARD_WORDS[randomInt(0, REWARD_WORDS.length - 1)];

  el.style.left = `${randomInt(12, 82)}vw`;
  el.style.top = `${randomInt(20, 78)}vh`;

  popupLayer.appendChild(el);
  setTimeout(() => el.remove(), 980);
}

function showMilestone(step, message) {
  milestoneReadout.textContent = message;

  const banner = document.createElement("div");
  banner.className = "mega-msg";
  banner.textContent = `✨ ${message.toUpperCase()} ✨`;
  megaLayer.appendChild(banner);
  setTimeout(() => banner.remove(), 1100);

  isMilestoneOpen = true;
  clicker.disabled = true;

  milestoneTitle.textContent = `${step} / 100`;
  milestoneMessage.textContent = message;
  milestoneModal.classList.add("show");
  milestoneModal.setAttribute("aria-hidden", "false");

  milestoneContinue.disabled = true;
  milestoneContinue.textContent = "LOCKING IN...";

  if (milestoneUnlockTimer) {
    clearTimeout(milestoneUnlockTimer);
  }

  milestoneUnlockTimer = setTimeout(() => {
    milestoneContinue.disabled = false;
    milestoneContinue.textContent = "CONTINUE";
    milestoneUnlockTimer = null;
  }, 450);

  milestoneContinue.focus();
}

milestoneContinue.addEventListener("click", () => {
  if (!isMilestoneOpen) {
    return;
  }

  if (milestoneContinue.disabled) {
    return;
  }

  milestoneModal.classList.remove("show");
  milestoneModal.setAttribute("aria-hidden", "true");
  isMilestoneOpen = false;

  if (!isFinalizing && clicks < 100) {
    clicker.disabled = false;
    clicker.focus();
  }
});

function spawnRipple(x, y) {
  const ripple = document.createElement("div");
  ripple.className = "ripple";
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  radialLayer.appendChild(ripple);
  setTimeout(() => ripple.remove(), 650);
}

function spawnBurst(x, y, count) {
  for (let i = 0; i < count; i += 1) {
    const item = document.createElement("span");
    item.className = "burst-item";
    item.textContent = BURST_ITEMS[randomInt(0, BURST_ITEMS.length - 1)];
    item.style.left = `${x}px`;
    item.style.top = `${y}px`;
    item.style.setProperty("--dx", `${randomInt(-240, 240)}px`);
    item.style.setProperty("--dy", `${randomInt(-240, 240)}px`);
    item.style.setProperty("--rot", `${randomInt(-280, 280)}deg`);
    particleLayer.appendChild(item);
    setTimeout(() => item.remove(), 780);
  }
}

function triggerMegaEvent() {
  const eventId = randomInt(0, 3);

  if (eventId === 0) {
    showMegaMessage("🎉 BONUS DROP +10 🎉");
    playJackpotDing();
    return;
  }

  if (eventId === 1) {
    showMegaMessage("✨ SOMETHING UNLOCKED ✨");
    triggerFlash();
    playRewardSweep();
    return;
  }

  if (eventId === 2) {
    showMegaMessage("🎊 CONFETTI BURST 🎊");
    spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 42);
    triggerFlash();
    playConfettiSound();
    return;
  }

  showMegaMessage("🌧️ EMOJI STORM 🌧️");
  spawnEmojiStorm(randomInt(30, 50));
  playRewardSweep();
}

function showMegaMessage(text) {
  const msg = document.createElement("div");
  msg.className = "mega-msg";
  msg.textContent = text;
  megaLayer.appendChild(msg);
  setTimeout(() => msg.remove(), 1100);
}

function triggerFlash() {
  flashLayer.classList.remove("flash");
  void flashLayer.offsetWidth;
  flashLayer.classList.add("flash");
}

function spawnEmojiStorm(count) {
  for (let i = 0; i < count; i += 1) {
    const emoji = document.createElement("div");
    emoji.className = "rain-emoji";
    emoji.textContent = RAIN_ITEMS[randomInt(0, RAIN_ITEMS.length - 1)];
    emoji.style.left = `${Math.random() * 100}vw`;
    emoji.style.animationDuration = `${randomFloat(1.8, 3.3)}s`;
    emoji.style.animationDelay = `${Math.random() * 0.7}s`;
    emojiRain.appendChild(emoji);
    setTimeout(() => emoji.remove(), 3800);
  }
}

async function runFinalSequence() {
  isFinalizing = true;
  ambientStopped = true;
  if (ambientRAF) {
    cancelAnimationFrame(ambientRAF);
  }

  document.body.classList.add("pre-final");
  document.body.classList.add("frozen");
  clicker.disabled = true;

  await wait(1000);
  finalOverlay.classList.add("show");
  finalOverlay.setAttribute("aria-hidden", "false");
  finalLineOne.textContent = "there you go";

  await wait(1000);
  finalLineTwo.textContent = "good boy";
  finalBadge.textContent = "CERTIFIED GOOD BOY";
  finalCrown.style.opacity = "1";

  document.body.classList.remove("frozen");
  triggerFlash();
  spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 120);
  spawnEmojiStorm(60);
  app.classList.remove("shake");
  void app.offsetWidth;
  app.classList.add("shake");
  playFinalChime();
}

function initAmbient() {
  const symbols = ["✨", "⭐", "⚡", "🧠", "🔥", "💫", "✦", "◉"];
  const count = 58;

  for (let i = 0; i < count; i += 1) {
    const node = document.createElement("span");
    node.className = "ambient";
    node.textContent = symbols[randomInt(0, symbols.length - 1)];

    const particle = {
      node,
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: randomFloat(-0.24, 0.24),
      vy: randomFloat(-0.24, 0.24),
      size: randomFloat(14, 30),
      drift: randomFloat(0.2, 0.9)
    };

    node.style.fontSize = `${particle.size}px`;
    floatingField.appendChild(node);
    ambientParticles.push(particle);
  }

  const tick = () => {
    if (ambientStopped) {
      return;
    }

    const focus = Math.min(1, clicks / 100);
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;

    for (const particle of ambientParticles) {
      const pullX = (centerX - particle.x) * 0.0008 * (0.5 + focus);
      const pullY = (centerY - particle.y) * 0.0008 * (0.5 + focus);
      particle.vx += pullX;
      particle.vy += pullY;

      particle.x += particle.vx * particle.drift;
      particle.y += particle.vy * particle.drift;

      if (particle.x < -60) particle.x = window.innerWidth + 30;
      if (particle.x > window.innerWidth + 60) particle.x = -30;
      if (particle.y < -60) particle.y = window.innerHeight + 30;
      if (particle.y > window.innerHeight + 60) particle.y = -30;

      particle.node.style.transform = `translate(${particle.x}px, ${particle.y}px) scale(${1 + focus * 0.25})`;
      particle.node.style.opacity = `${0.4 + focus * 0.5}`;
    }

    ambientRAF = requestAnimationFrame(tick);
  };

  tick();
}

function initAudio() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  audioUnlocked = true;
}

function playClickStack() {
  if (!audioCtx) {
    return;
  }

  const t = audioCtx.currentTime;
  tone(170, 0.05, "square", 0.12, t);
  tone(860 + Math.random() * 80, 0.06, "sine", 0.06, t + 0.015);
  tone(1320 + Math.random() * 120, 0.08, "triangle", 0.045, t + 0.03);
}

function playJackpotDing() {
  if (!audioCtx) {
    return;
  }

  const t = audioCtx.currentTime;
  tone(660, 0.1, "triangle", 0.09, t);
  tone(990, 0.11, "triangle", 0.09, t + 0.08);
  tone(1320, 0.16, "sine", 0.08, t + 0.16);
}

function playRewardSweep() {
  if (!audioCtx) {
    return;
  }

  const t = audioCtx.currentTime;
  tone(320, 0.09, "sawtooth", 0.06, t);
  tone(560, 0.09, "sawtooth", 0.06, t + 0.05);
  tone(920, 0.12, "triangle", 0.06, t + 0.1);
}

function playConfettiSound() {
  if (!audioCtx) {
    return;
  }

  const t = audioCtx.currentTime;
  tone(420, 0.07, "square", 0.06, t);
  tone(740, 0.08, "triangle", 0.07, t + 0.04);
  tone(1050, 0.1, "sine", 0.07, t + 0.08);
}

function playFinalChime() {
  if (!audioCtx) {
    return;
  }

  const t = audioCtx.currentTime;
  tone(520, 0.2, "triangle", 0.09, t);
  tone(780, 0.25, "sine", 0.1, t + 0.15);
  tone(1170, 0.32, "sine", 0.11, t + 0.32);
}

function tone(freq, duration, type, gainValue, start) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.03);
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max) {
  return Math.random() * (max - min) + min;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

window.addEventListener("resize", () => {
  // Keep ambience distributed after viewport changes.
  for (const particle of ambientParticles) {
    particle.x = Math.min(window.innerWidth, Math.max(0, particle.x));
    particle.y = Math.min(window.innerHeight, Math.max(0, particle.y));
  }
});
