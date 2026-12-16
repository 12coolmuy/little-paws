/* ---------- Calm corner: breathing and a focus timer ---------- */
let calmMode = "breathe", breathMinutes = 1, focusMinutes = 10;
const calmModes = ["breathe", "focus", "move", "pop", "sounds"];
let calmRun = null; // { mode, minutes, startedAt, endsAt, profileId, ticker, breather }
const clockText = ms => { const total = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(total / 60) + ":" + padded(total % 60); };
function calmWeekMinutes(p) {
  const now = familyNow();
  const start = localKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7, 12));
  return Object.entries(p.calm || {}).filter(([key]) => key >= start).reduce((sum, [, minutes]) => sum + (Number(minutes) || 0), 0);
}
function renderCalm(p) {
  for (const mode of calmModes) {
    byId("calm-mode-" + mode).setAttribute("aria-pressed", String(calmMode === mode));
    byId(mode + "-panel").hidden = calmMode !== mode;
  }
  const timed = calmMode === "breathe" || calmMode === "focus";
  for (const choice of document.querySelectorAll("[data-breath]")) choice.setAttribute("aria-pressed", String(Number(choice.dataset.breath) === breathMinutes));
  for (const choice of document.querySelectorAll("[data-focus]")) choice.setAttribute("aria-pressed", String(Number(choice.dataset.focus) === focusMinutes));
  const running = !!calmRun;
  byId("calm-start").hidden = running || !timed;
  byId("calm-stop").hidden = !running;
  for (const control of document.querySelectorAll("[data-breath], [data-focus], .calm-modes button")) control.disabled = running;
  if (!running && !timed) {
    byId("calm-timer").textContent = "";
    byId("calm-prompt").textContent = calmMode === "move" ? "Time to wiggle with " + p.pet + "!" : calmMode === "pop" ? "Pop, pop, pop! " + p.pet + " loves that sound." : "Pick a calm sound. It keeps playing while you use Little Paws.";
    byId("breath-ring").className = "breath-ring";
    if (calmMode === "move" && !byId("calm-break").children.length) renderMoveIdle(p);
    if (calmMode === "pop" && !byId("pop-grid").children.length) buildPopGrid();
    if (calmMode === "sounds") renderAmbientControls();
  } else if (!running) {
    byId("calm-timer").textContent = clockText((calmMode === "breathe" ? breathMinutes : focusMinutes) * 60000);
    byId("calm-prompt").textContent = calmMode === "breathe" ? "Ready to breathe with " + p.pet + "?" : p.pet + " is ready to nap while you focus.";
    byId("breath-ring").className = "breath-ring";
  }
  const today = Number(p.calm?.[todayKey()]) || 0;
  byId("calm-today").textContent = "Today: " + today + " calm min";
  const days = Object.keys(p.calm || {}).length;
  byId("calm-week").textContent = "This week: " + calmWeekMinutes(p) + " min · Calm days so far: " + days;
  setScene(byId("calm-cat"), { room: p.room || {}, coat: p.coat, species: p.species, aura: activeAura(p), eyeColour: p.eyes, level: levelOf(p), wearing: p.wallet.wearing, blush: false, canSleep: false,
    napping: running, birthday: false, label: p.pet + (running ? " resting calmly with you" : " waiting in the calm corner") });
}
function setCalmMode(mode) {
  if (calmRun) return;
  if (calmMode === "move" && mode !== "move") { clearInterval(breakTimer); byId("calm-break").replaceChildren(); }
  calmMode = mode;
  render();
}
for (const mode of calmModes) byId("calm-mode-" + mode).onclick = () => setCalmMode(mode);
let hopBeat = -1;
function renderMoveIdle(p, message) {
  const card = byId("calm-break");
  const start = button("primary", "Start a wiggle break");
  start.onclick = () => showBreak(card, { doneLabel: "Done", profileId: activeId,
    onTick: left => {
      const beat = Math.floor(left / 1400);
      if (left > 0 && beat !== hopBeat) { hopBeat = beat; const scene = scenes.get(byId("calm-cat")); if (scene) scene.hopAt = performance.now(); }
    },
    onDone: () => renderMoveIdle(activeProfile(), "Nice moving! Your body and brain say thank you.") });
  const icon = element("div", "break-emoji", message ? "🎉" : "🤸");
  icon.setAttribute("aria-hidden", "true");
  card.replaceChildren(icon, element("p", "break-text", message || "Ready to wiggle with " + p.pet + "?"), start);
}
// A pop-it fidget: popping every bubble refills the board.
const bubbleColours = ["#f4978e", "#f8c26c", "#9bd39a", "#8ecae6", "#c3a6e6"];
function buildPopGrid() {
  const grid = byId("pop-grid");
  grid.replaceChildren();
  bubbleColours.forEach((colour, row) => {
    for (let col = 0; col < 6; col++) {
      const bubble = button("pop", "");
      bubble.style.setProperty("--bubble", colour);
      bubble.setAttribute("aria-pressed", "false");
      bubble.setAttribute("aria-label", "Bubble " + (row * 6 + col + 1));
      bubble.onclick = () => popBubble(bubble);
      grid.append(bubble);
    }
  });
  updatePopCount();
}
function updatePopCount() {
  const bubbles = [...byId("pop-grid").children];
  const popped = bubbles.filter(bubble => bubble.getAttribute("aria-pressed") === "true").length;
  byId("pop-count").textContent = popped + " of " + bubbles.length + " popped";
  return bubbles.length - popped;
}
function popBubble(bubble) {
  if (bubble.getAttribute("aria-pressed") === "true") return;
  bubble.setAttribute("aria-pressed", "true");
  playSound("pop");
  navigator.vibrate?.(8);
  const scene = scenes.get(byId("calm-cat"));
  if (scene && Math.random() < .3) scene.hopAt = performance.now();
  if (updatePopCount()) return;
  playSound("level");
  confettiBurst(byId("pop-grid"), 60);
  setTimeout(() => { for (const other of byId("pop-grid").children) other.setAttribute("aria-pressed", "false"); updatePopCount(); }, 900);
}
for (const choice of document.querySelectorAll("[data-breath]")) choice.onclick = () => { breathMinutes = Number(choice.dataset.breath); render(); };
for (const choice of document.querySelectorAll("[data-focus]")) choice.onclick = () => { focusMinutes = Number(choice.dataset.focus); render(); };
function breatheStep(inhale) {
  if (!calmRun || calmRun.mode !== "breathe") return;
  const ring = byId("breath-ring");
  ring.className = "breath-ring on" + (inhale ? " in" : "");
  byId("calm-prompt").textContent = inhale ? "Breathe in…" : "And breathe out…";
  playSound(inhale ? "breatheIn" : "breatheOut");
}
function startCalm() {
  const p = activeProfile();
  if (!p || calmRun) return;
  const minutes = calmMode === "breathe" ? breathMinutes : focusMinutes;
  const now = Date.now();
  calmRun = { mode: calmMode, minutes, startedAt: now, endsAt: now + minutes * 60000, profileId: p.id };
  calmRun.ticker = setInterval(calmTick, 250);
  if (calmMode === "breathe") {
    let inhale = true;
    breatheStep(inhale);
    calmRun.breather = setInterval(() => { inhale = !inhale; breatheStep(inhale); }, 4000);
  } else {
    byId("calm-prompt").textContent = "Focus time. " + p.pet + " is napping beside you.";
  }
  render();
  calmTick();
  byId("calm-stop").focus();
}
function calmTick() {
  if (!calmRun) return;
  const left = calmRun.endsAt - Date.now();
  byId("calm-timer").textContent = clockText(left);
  if (left <= 0) finishCalm(true);
}
async function finishCalm(completed) {
  const run = calmRun;
  if (!run) return;
  clearInterval(run.ticker); clearInterval(run.breather);
  calmRun = null;
  const minutes = completed ? run.minutes : Math.floor((Date.now() - run.startedAt) / 60000);
  byId("breath-ring").className = "breath-ring";
  if (minutes > 0) {
    const day = todayKey();
    const outcome = await changeFamily(db => {
      const owner = db.profiles.find(person => person.id === run.profileId);
      if (!owner) return null;
      const before = earnedBadges(owner);
      if (!isRecord(owner.calm)) owner.calm = {};
      owner.calm[day] = (Number(owner.calm[day]) || 0) + minutes;
      return { before, after: earnedBadges(owner) };
    });
    if (outcome) announceBadges(outcome.before, outcome.after, byId("calm-cat"));
  }
  render();
  const scene = scenes.get(byId("calm-cat"));
  if (completed) {
    playSound("chime");
    if (scene) { scene.happyUntil = performance.now() + 2400; scene.hopAt = performance.now(); emit(scene, "heart", 5); emit(scene, "sparkle", 10); }
    confettiBurst(byId("calm-cat"), 60);
    toast(run.mode === "breathe" ? "Lovely breathing! You feel calmer already." : "Focus time done! " + plural(run.minutes, "minute") + " well spent.");
    if (view === "calm") byId("calm-prompt").textContent = run.mode === "breathe" ? "Well done. " + (activeProfile()?.pet || "Your pet") + " feels calm too." : "Great focus! Time for a little stretch.";
  } else if (view === "calm") {
    byId("calm-prompt").textContent = minutes > 0 ? "Stopped. " + plural(minutes, "calm minute") + " saved." : "Stopped. Come back any time.";
  }
}
byId("calm-start").onclick = startCalm;
byId("calm-stop").onclick = () => finishCalm(false);
byId("calm-cat").addEventListener("click", () => {
  const scene = scenes.get(byId("calm-cat"));
  if (scene && !calmRun) { scene.purrUntil = performance.now() + 1500; emit(scene, "heart", 3); playSound("purr"); }
});
for (const [id, label] of Object.entries(ambientNames)) {
  const choice = button("choice-btn", label);
  choice.dataset.ambient = id;
  choice.setAttribute("aria-pressed", "false");
  choice.onclick = () => (ambient?.name === id ? stopAmbient() : playAmbient(id));
  byId("sound-choices").append(choice);
}
