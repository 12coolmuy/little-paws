/* ---------- Play corner: little games with your pet ---------- */
// Games are just for fun: they never give coins (coins only come from tasks), only personal bests.
// A grown-up can make play time open only once today's tasks are done ("first tasks, then play").
let playGame = "catch";
const playGames = ["catch", "peek", "match", "pattern"];
let matchPairs = 6;
const matchSizes = { 4: "Easy", 6: "Normal", 8: "Hard" };
const gameInfo = {
  catch: { help: "Move your pet to catch falling treats. Golden stars are worth 3, and rain clouds make your pet shiver! Drag, tap or use the ← → arrow keys.", best: n => "Best: " + n + " treats" },
  peek: { help: "Your pet is hiding in the boxes! Tap it as fast as you can when it peeks out. A pet with a star is worth 3.", best: n => "Best: " + n + " peeks" },
  match: { help: "Flip two cards at a time and find every pair. Fewer flips is better.", best: n => "Best: " + n + " flips" },
  pattern: { help: "Watch the paw pads light up, then tap them in the same order (or press 1 2 3 4). The pattern grows each round.", best: n => "Best: " + n + " in a row" }
};
// Memory match keeps a separate best for each board size; the normal board keeps the original "match" key.
const scoreKey = game => (game === "match" && matchPairs !== 6 ? "match" + matchPairs : game);
// Lower is better for memory match; higher is better for the others.
const lowerIsBetter = key => key.startsWith("match");
function isBetterScore(key, score, best) {
  if (!(Number(best) > 0)) return score > 0;
  return lowerIsBetter(key) ? score < best : score > best;
}
// When the grown-up lock is on, play opens once every task due today is ticked (or nothing is due).
function playLockedFor(profile, family, day) {
  if (!family.playAfterTasks) return 0;
  const marks = profile.days[day] || {};
  return tasksDue(profile, day).filter(task => !Object.hasOwn(marks, task.id)).length;
}
let playRun = null; // { game, profileId, ... } while a game is running
let playedOnce = false;
const playRunning = () => !!playRun;

function renderPlay(p) {
  // A game belongs to the child who started it: switching profiles ends it.
  if (playRun && playRun.profileId !== p.id) { stopPlay("Stopped because the profile changed."); return; }
  const left = playLockedFor(p, data, todayKey());
  byId("play-lock").hidden = !left || playRunning();
  byId("play-area").hidden = !!left && !playRunning();
  if (left && !playRunning()) {
    byId("play-lock-text").textContent = "Play time opens when today’s tasks are done. " + plural(left, "task") + " to go, then " + p.pet + " is ready to play!";
    drawPortrait(byId("play-lock-pet"), p.coat, p.eyes, p.wallet.wearing, p.species);
  }
  for (const game of playGames) {
    byId("play-mode-" + game).setAttribute("aria-pressed", String(playGame === game));
    byId("play-mode-" + game).disabled = playRunning();
    byId(game + "-panel").hidden = playGame !== game;
  }
  for (const choice of document.querySelectorAll("[data-pairs]")) {
    choice.setAttribute("aria-pressed", String(Number(choice.dataset.pairs) === matchPairs));
    choice.disabled = playRunning();
  }
  byId("play-help").textContent = gameInfo[playGame].help;
  byId("play-start").hidden = playRunning();
  byId("play-start").textContent = playedOnce ? "Play again" : "Start";
  byId("play-stop").hidden = !playRunning();
  const best = Number(p.games?.[scoreKey(playGame)]) || 0;
  byId("play-best").textContent = (playGame === "match" ? matchSizes[matchPairs] + " · " : "") + (best ? gameInfo[playGame].best(best) : "No best yet");
  if (!playRunning()) {
    if (playGame === "catch") drawCatch(null, p);
    if (playGame === "peek") buildPeek(p);
    if (playGame === "match" && !byId("match-grid").children.length) dealMatch(false);
    if (playGame === "pattern" && !byId("pattern-pads").children.length) buildPads();
    byId("play-status").textContent ||= "Press Start when you’re ready.";
  }
}
function setPlayGame(game) {
  if (playRunning()) return;
  playGame = game;
  playedOnce = false;
  byId("play-status").textContent = "";
  if (game === "match") dealMatch(false);
  render();
}
for (const game of playGames) byId("play-mode-" + game).onclick = () => setPlayGame(game);
for (const choice of document.querySelectorAll("[data-pairs]")) choice.onclick = () => {
  if (playRunning()) return;
  matchPairs = Number(choice.dataset.pairs);
  dealMatch(false);
  render();
};
byId("play-start").onclick = () => {
  const p = activeProfile();
  if (!p || playRunning() || playLockedFor(p, data, todayKey())) return;
  playedOnce = true;
  if (playGame === "catch") startCatch(p);
  else if (playGame === "peek") startPeek(p);
  else if (playGame === "match") startMatch(p);
  else startPattern(p);
  render();
  byId("play-stop").focus();
};
byId("play-stop").onclick = () => stopPlay("Stopped. Come back any time!");
byId("play-lock-go").onclick = () => switchView("day");
function stopPlay(message) {
  const run = playRun;
  if (!run) return;
  playRun = null;
  cancelAnimationFrame(run.frame);
  clearTimeout(run.timer);
  for (const id of run.timers || []) clearTimeout(id);
  // Put the board back to its resting state.
  if (run.game === "match") dealMatch(false);
  if (run.game === "pattern") setPadsEnabled(false);
  byId("play-status").textContent = message || "";
  if (view === "play") render();
}
// Saves a personal best and celebrates it.
async function finishGame(game, score, profileId, message) {
  const key = scoreKey(game);
  playRun = null;
  let isNew = false;
  if (score > 0) {
    isNew = await changeFamily(db => {
      const owner = db.profiles.find(person => person.id === profileId);
      if (!owner) return false;
      if (!isRecord(owner.games)) owner.games = {};
      const day = todayKey();
      if (!isRecord(owner.games.days)) owner.games.days = {};
      owner.games.days[day] = (Number(owner.games.days[day]) || 0) + 1;
      if (!isBetterScore(key, score, owner.games[key])) return false;
      owner.games[key] = score;
      return true;
    });
  }
  byId("play-status").textContent = message + (isNew ? " New personal best! 🏆" : "");
  if (isNew) { playSound("level"); confettiBurst(byId("play-status"), 70); }
  else playSound("chime");
  if (view === "play") render();
}
// Timed games count down 3-2-1 first, and pause while the tab is hidden so no time is lost.
const COUNTDOWN_MS = 2400;
function countdownLeft(run, now) { return Math.ceil((run.startAt - now) / 800); }
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  const run = playRun;
  if (document.hidden) { hiddenAt = performance.now(); return; }
  if (!run || !hiddenAt || !run.timed) return;
  const away = performance.now() - hiddenAt;
  hiddenAt = 0;
  for (const field of ["startAt", "endsAt", "nextDrop", "nextPop", "slowUntil", "last"]) if (run[field]) run[field] += away;
  for (const hole of run.holes || []) if (hole) hole.until += away;
});
let lastCountBeep = 0;
function countdownBeep(n) {
  if (n !== lastCountBeep && n > 0) { lastCountBeep = n; if (soundOn) tone(n === 1 ? 784 : 587, 0, .12, "triangle", .07); }
}

/* ----- Treat catch ----- */
const CATCH_W = 320, CATCH_H = 240, CATCH_SECONDS = 40;
const treatKinds = [
  { icon: "🐟", points: 1 }, { icon: "🦴", points: 1 }, { icon: "🥕", points: 1 }, { icon: "🍓", points: 1 }, { icon: "🧀", points: 1 },
  { icon: "⭐", points: 3, rare: true },
  { icon: "🌧️", points: 0, cloud: true }
];
let petSprite = null, petSpriteKey = "";
function petSpriteFor(p) {
  const key = [p.coat, p.eyes, p.species, JSON.stringify(p.wallet.wearing)].join("|");
  if (petSprite && petSpriteKey === key) return petSprite;
  petSprite = document.createElement("canvas");
  petSprite.width = 40; petSprite.height = 34;
  drawPortrait(petSprite, p.coat, p.eyes, p.wallet.wearing, p.species);
  petSpriteKey = key;
  return petSprite;
}
function isDarkTheme() {
  const theme = document.documentElement.dataset.theme;
  return theme === "dark" || (!theme && !!window.matchMedia?.("(prefers-color-scheme: dark)").matches);
}
function drawCatch(run, p) {
  const canvas = byId("catch-canvas"), ctx = canvas.getContext("2d");
  if (!ctx) return;
  const now = performance.now(), dark = isDarkTheme();
  const sky = ctx.createLinearGradient(0, 0, 0, CATCH_H);
  sky.addColorStop(0, dark ? "#2b2747" : "#cfe8f7"); sky.addColorStop(1, dark ? "#4a3f63" : "#fdf1df");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, CATCH_W, CATCH_H);
  ctx.fillStyle = dark ? "#3c5a3f" : "#9bd39a"; ctx.fillRect(0, CATCH_H - 18, CATCH_W, 18);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "22px system-ui, 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
  for (const treat of run?.treats || []) ctx.fillText(treat.icon, treat.x, treat.y);
  for (const pop of run?.pops || []) {
    ctx.globalAlpha = Math.max(0, 1 - pop.age / 600);
    ctx.fillStyle = pop.cloud ? (dark ? "#bcd7ff" : "#3d6fa8") : (dark ? "#fff3c4" : "#b5651d");
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.fillText(pop.cloud ? "Brr!" : "+" + pop.points, pop.x, pop.y - pop.age / 25);
    ctx.globalAlpha = 1;
  }
  const sprite = petSpriteFor(p);
  const shivering = run && now < run.slowUntil;
  const x = (run ? run.x : CATCH_W / 2) + (shivering ? Math.sin(now / 30) * 2 : 0);
  ctx.imageSmoothingEnabled = false;
  const hop = run && now < run.happyUntil ? 4 : 0;
  ctx.drawImage(sprite, Math.round(x - 40), CATCH_H - 18 - 64 - hop, 80, 68);
  if (shivering) { ctx.font = "18px system-ui, sans-serif"; ctx.fillText("💧", x + 30, CATCH_H - 80); }
  ctx.fillStyle = dark ? "#fff" : "#4a3428";
  ctx.font = "bold 15px system-ui, sans-serif";
  if (!run) return;
  ctx.textAlign = "left";
  ctx.fillText("Treats: " + run.score, 10, 16);
  ctx.textAlign = "right";
  const left = now < run.startAt ? CATCH_SECONDS : Math.max(0, Math.ceil((run.endsAt - now) / 1000));
  ctx.fillText("⏱ " + left, CATCH_W - 10, 16);
  if (now < run.startAt) {
    const n = countdownLeft(run, now);
    ctx.fillStyle = "#00000033"; ctx.fillRect(0, 0, CATCH_W, CATCH_H);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    ctx.font = "bold 64px system-ui, sans-serif";
    ctx.fillText(String(n), CATCH_W / 2, CATCH_H / 2 - 10);
    countdownBeep(n);
  }
}
function startCatch(p) {
  const now = performance.now();
  lastCountBeep = 0;
  playRun = { game: "catch", timed: true, profileId: p.id, profile: p, x: CATCH_W / 2, target: CATCH_W / 2, keys: { left: false, right: false },
    treats: [], pops: [], score: 0, startAt: now + COUNTDOWN_MS, last: now, happyUntil: 0, slowUntil: 0 };
  playRun.nextDrop = playRun.startAt + 200;
  playRun.endsAt = playRun.startAt + CATCH_SECONDS * 1000;
  byId("play-status").textContent = "Get ready…";
  playRun.frame = requestAnimationFrame(stepCatch);
}
function stepCatch(now) {
  const run = playRun;
  if (!run || run.game !== "catch") return;
  const dt = Math.min(50, now - run.last);
  run.last = now;
  if (now < run.startAt) { drawCatch(run, run.profile); run.frame = requestAnimationFrame(stepCatch); return; }
  if (!run.started) { run.started = true; playSound("play"); byId("play-status").textContent = "Catch the treats!"; }
  const elapsed = Math.min(1, (now - run.startAt) / (CATCH_SECONDS * 1000));
  // Keyboard moves the pet steadily; pointer moves glide it toward the finger. A rain cloud slows it down for a moment.
  const speed = .32 * dt * (now < run.slowUntil ? .4 : 1);
  if (run.keys.left) run.target = run.x - speed * 3;
  if (run.keys.right) run.target = run.x + speed * 3;
  run.target = Math.max(30, Math.min(CATCH_W - 30, run.target));
  run.x += Math.max(-speed, Math.min(speed, run.target - run.x));
  if (now >= run.nextDrop) {
    const roll = Math.random();
    const pool = elapsed > .2 && roll < .12 ? treatKinds.filter(k => k.cloud) : roll > .9 ? treatKinds.filter(k => k.rare) : treatKinds.filter(k => !k.rare && !k.cloud);
    const kind = pool[Math.floor(Math.random() * pool.length)];
    run.treats.push({ ...kind, x: 18 + Math.random() * (CATCH_W - 36), y: -12, vy: .07 + elapsed * .09 + Math.random() * .03 });
    run.nextDrop = now + 900 - elapsed * 450;
  }
  const mouthY = CATCH_H - 18 - 50;
  run.treats = run.treats.filter(treat => {
    treat.y += treat.vy * dt;
    if (treat.y > mouthY - 10 && treat.y < mouthY + 22 && Math.abs(treat.x - run.x) < 32) {
      if (treat.cloud) {
        run.slowUntil = now + 1400;
        run.pops.push({ x: treat.x, y: treat.y, cloud: true, age: 0 });
        playSound("uncheck");
        return false;
      }
      run.score += treat.points;
      run.pops.push({ x: treat.x, y: treat.y, points: treat.points, age: 0 });
      run.happyUntil = now + 180;
      playSound(treat.points > 1 ? "coin" : "pop");
      return false;
    }
    return treat.y < CATCH_H + 20;
  });
  run.pops = run.pops.filter(pop => (pop.age += dt) < 600);
  drawCatch(run, run.profile);
  if (now >= run.endsAt) {
    finishGame("catch", run.score, run.profileId, "Time’s up! " + run.profile.pet + " caught " + plural(run.score, "treat") + ".");
    return;
  }
  run.frame = requestAnimationFrame(stepCatch);
}
function aimCatch(e) {
  if (playRun?.game !== "catch") return;
  const box = byId("catch-canvas").getBoundingClientRect();
  playRun.target = (e.clientX - box.left) / box.width * CATCH_W;
}
byId("catch-canvas").addEventListener("pointerdown", e => { aimCatch(e); byId("catch-canvas").setPointerCapture?.(e.pointerId); });
byId("catch-canvas").addEventListener("pointermove", e => { if (e.pointerType === "mouse" || e.buttons) aimCatch(e); });
document.addEventListener("keydown", e => {
  if (playRun?.game !== "catch") return;
  if (e.key === "ArrowLeft") playRun.keys.left = true;
  else if (e.key === "ArrowRight") playRun.keys.right = true;
  else return;
  e.preventDefault();
});
document.addEventListener("keyup", e => {
  if (playRun?.game !== "catch") return;
  if (e.key === "ArrowLeft") playRun.keys.left = false;
  if (e.key === "ArrowRight") playRun.keys.right = false;
});

/* ----- Peekaboo: tap your pet when it peeks out of a box ----- */
const PEEK_HOLES = 9, PEEK_SECONDS = 30;
function buildPeek(p) {
  const grid = byId("peek-grid");
  if (!grid.children.length) {
    for (let i = 0; i < PEEK_HOLES; i++) {
      const hole = button("peek-hole", "");
      hole.setAttribute("aria-label", "Box " + (i + 1) + ", empty");
      const pet = element("canvas", "peek-pet");
      pet.width = 40; pet.height = 34;
      pet.setAttribute("aria-hidden", "true");
      const star = element("span", "peek-star", "⭐");
      star.setAttribute("aria-hidden", "true");
      hole.append(pet, star);
      hole.onpointerdown = e => { e.preventDefault(); tapPeek(i); };
      hole.onclick = e => { if (e.detail === 0) tapPeek(i); }; // keyboard Enter/Space
      grid.append(hole);
    }
  }
  for (const canvas of grid.querySelectorAll(".peek-pet")) drawPortrait(canvas, p.coat, p.eyes, p.wallet.wearing, p.species);
  if (!playRunning()) for (const hole of grid.children) hole.className = "peek-hole";
}
function startPeek(p) {
  buildPeek(p);
  const now = performance.now();
  lastCountBeep = 0;
  playRun = { game: "peek", timed: true, profileId: p.id, profile: p, holes: Array(PEEK_HOLES).fill(null), score: 0, startAt: now + COUNTDOWN_MS };
  playRun.nextPop = playRun.startAt + 300;
  playRun.endsAt = playRun.startAt + PEEK_SECONDS * 1000;
  playRun.frame = requestAnimationFrame(stepPeek);
}
function stepPeek(now) {
  const run = playRun;
  if (!run || run.game !== "peek") return;
  const holes = byId("peek-grid").children;
  if (now < run.startAt) {
    const n = countdownLeft(run, now);
    byId("play-status").textContent = "Get ready… " + n;
    countdownBeep(n);
    run.frame = requestAnimationFrame(stepPeek);
    return;
  }
  if (!run.started) { run.started = true; playSound("play"); }
  const elapsed = Math.min(1, (now - run.startAt) / (PEEK_SECONDS * 1000));
  if (now >= run.nextPop) {
    const empty = run.holes.map((hole, i) => (hole ? -1 : i)).filter(i => i >= 0);
    if (empty.length) {
      const i = empty[Math.floor(Math.random() * empty.length)];
      run.holes[i] = { until: now + 1150 - elapsed * 500, star: Math.random() < .12 };
    }
    run.nextPop = now + 850 - elapsed * 400;
  }
  run.holes.forEach((hole, i) => {
    if (hole && now > hole.until) run.holes[i] = null;
    const shown = run.holes[i];
    holes[i].className = "peek-hole" + (shown ? " up" + (shown.star ? " star" : "") : "") + (holes[i].dataset.hit && now - Number(holes[i].dataset.hit) < 250 ? " hit" : "");
    holes[i].setAttribute("aria-label", "Box " + (i + 1) + (shown ? ", your pet is peeking out!" : ", empty"));
  });
  const left = Math.max(0, Math.ceil((run.endsAt - now) / 1000));
  byId("play-status").textContent = "Peeks: " + run.score + " · ⏱ " + left;
  if (now >= run.endsAt) {
    for (const hole of holes) hole.className = "peek-hole";
    finishGame("peek", run.score, run.profileId, "Time’s up! You found " + run.profile.pet + " " + plural(run.score, "time") + ".");
    return;
  }
  run.frame = requestAnimationFrame(stepPeek);
}
function tapPeek(i) {
  const run = playRun;
  if (run?.game !== "peek" || !run.holes[i]) return;
  const points = run.holes[i].star ? 3 : 1;
  run.score += points;
  run.holes[i] = null;
  byId("peek-grid").children[i].dataset.hit = String(performance.now());
  playSound(points > 1 ? "coin" : "pop");
  navigator.vibrate?.(10);
}

/* ----- Memory match ----- */
const matchPictures = ["🐟", "🦴", "🧶", "🌸", "⭐", "🍓", "🎈", "🐞", "🍩", "🌈"];
function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  return copy;
}
function dealMatch(live) {
  const pictures = shuffled(matchPictures).slice(0, matchPairs);
  const cards = shuffled([...pictures, ...pictures]);
  const grid = byId("match-grid");
  grid.dataset.size = String(cards.length);
  grid.replaceChildren(...cards.map((picture, index) => {
    const card = button("match-card", "");
    card.dataset.picture = picture;
    card.setAttribute("aria-label", "Card " + (index + 1) + ", face down");
    card.disabled = !live;
    card.onclick = () => flipCard(card);
    return card;
  }));
}
function startMatch(p) {
  dealMatch(true);
  playRun = { game: "match", profileId: p.id, profile: p, open: [], flips: 0, found: 0 };
  byId("play-status").textContent = "Find all " + matchPairs + " pairs!";
  playSound("play");
}
function showCard(card, up) {
  card.classList.toggle("up", up);
  card.textContent = up ? card.dataset.picture : "";
  card.setAttribute("aria-label", card.getAttribute("aria-label").replace(/, .*$/, up ? ", " + card.dataset.picture : ", face down"));
}
function flipCard(card) {
  const run = playRun;
  if (run?.game !== "match" || card.classList.contains("up") || run.open.length === 2) return;
  showCard(card, true);
  playSound("pop");
  run.open.push(card);
  if (run.open.length < 2) return;
  run.flips++;
  const [a, b] = run.open;
  if (a.dataset.picture === b.dataset.picture) {
    a.classList.add("found"); b.classList.add("found");
    a.disabled = b.disabled = true;
    run.open = [];
    run.found++;
    playSound("check");
    byId("play-status").textContent = "A pair! " + run.found + " of " + matchPairs + " found.";
    if (run.found === matchPairs) finishGame("match", run.flips, run.profileId, "All pairs found in " + plural(run.flips, "flip") + "!");
  } else {
    byId("play-status").textContent = "Not a pair. Try to remember where they are!";
    run.timer = setTimeout(() => { showCard(a, false); showCard(b, false); run.open = []; }, 800);
  }
}

/* ----- Paw pattern ----- */
const padTones = [330, 392, 494, 587];
const padColours = ["#f4978e", "#f8c26c", "#9bd39a", "#8ecae6"];
function buildPads() {
  byId("pattern-pads").replaceChildren(...padColours.map((colour, index) => {
    const pad = button("paw-pad", "🐾");
    pad.style.setProperty("--pad", colour);
    pad.setAttribute("aria-label", "Paw pad " + (index + 1));
    pad.disabled = true;
    pad.onclick = () => pressPad(index);
    return pad;
  }));
}
function lightPad(index, length = 380) {
  const pad = byId("pattern-pads").children[index];
  if (!pad) return;
  pad.classList.add("lit");
  if (soundOn) tone(padTones[index], 0, length / 1000, "triangle", .08);
  setTimeout(() => pad.classList.remove("lit"), length);
}
function setPadsEnabled(on) { for (const pad of byId("pattern-pads").children) pad.disabled = !on; }
function startPattern(p) {
  buildPads();
  playRun = { game: "pattern", profileId: p.id, profile: p, pattern: [], step: 0, timers: [] };
  nextPatternRound();
}
function nextPatternRound() {
  const run = playRun;
  if (run?.game !== "pattern") return;
  run.pattern.push(Math.floor(Math.random() * padColours.length));
  run.step = 0;
  run.listening = false;
  setPadsEnabled(false);
  byId("play-status").textContent = "Watch… (" + run.pattern.length + ")";
  const gap = Math.max(380, 700 - run.pattern.length * 25);
  run.timers = run.pattern.map((pad, i) => setTimeout(() => { if (playRun === run) lightPad(pad, gap * .6); }, 600 + i * gap));
  run.timers.push(setTimeout(() => {
    if (playRun !== run) return;
    run.listening = true;
    setPadsEnabled(true);
    byId("play-status").textContent = "Your turn!";
  }, 600 + run.pattern.length * gap));
}
function pressPad(index) {
  const run = playRun;
  if (run?.game !== "pattern" || !run.listening) return;
  lightPad(index, 220);
  if (run.pattern[run.step] !== index) {
    run.listening = false;
    setPadsEnabled(false);
    const score = run.pattern.length - 1;
    finishGame("pattern", score, run.profileId, "Oops! You remembered " + plural(score, "paw") + " in a row.");
    return;
  }
  run.step++;
  if (run.step === run.pattern.length) {
    run.listening = false;
    setPadsEnabled(false);
    byId("play-status").textContent = "Yes! " + plural(run.pattern.length, "paw") + " in a row.";
    run.timers.push(setTimeout(nextPatternRound, 700));
  }
}
document.addEventListener("keydown", e => {
  if (playRun?.game !== "pattern" || !["1", "2", "3", "4"].includes(e.key)) return;
  e.preventDefault();
  pressPad(Number(e.key) - 1);
});

/* ----- Grown-up switch: first tasks, then play ----- */
byId("play-lock-toggle").onchange = async e => {
  const toggle = e.target, on = toggle.checked;
  if (!await askPin("Changing play time needs a grown-up.")) { toggle.checked = !on; return; }
  await changeFamily(db => { if (on) db.playAfterTasks = true; else delete db.playAfterTasks; });
  toast(on ? "Play time now opens once today’s tasks are done." : "Play time is open any time.");
  render();
};
