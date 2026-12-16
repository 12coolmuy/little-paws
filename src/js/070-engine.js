/* ---------- Animation engine ---------- */
const reduceMotion = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
const scenes = new Map();
let pointer = null;
const notePointer = e => { pointer = { x: e.clientX, y: e.clientY, at: performance.now() }; };
document.addEventListener("pointermove", notePointer, { passive: true });
document.addEventListener("pointerdown", notePointer, { passive: true });
// Calm visuals (a setting) works like the system's reduced-motion preference.
let calmVisualsOn = false;
const motionOff = () => reduceMotion.matches || calmVisualsOn;
function sceneFor(canvas) {
  let scene = scenes.get(canvas);
  if (!scene) {
    scene = { canvas, ctx: canvas.getContext("2d"), coat: "ginger", level: 1, wearing: {}, blush: false, canSleep: false,
      birthday: false, happyUntil: 0, purrUntil: 0, meowUntil: 0, hopAt: -1e9, playAt: -1e9, pounced: true, lastZ: 0,
      particles: [], phase: Math.random() * 5000, asleep: false };
    scenes.set(canvas, scene);
  }
  return scene;
}
function setScene(canvas, props) {
  const scene = sceneFor(canvas);
  Object.assign(scene, props);
  paint(scene, performance.now());
  return scene;
}
function emit(scene, kind, count = 1) {
  if (!scene || motionOff()) return;
  const now = performance.now();
  for (let i = 0; i < count; i++) {
    const p = { kind, born: now + i * 110, x: 88 + (Math.random() * 2 - 1) * 24, y: 46 + (Math.random() * 2 - 1) * 8,
      vx: (Math.random() * 2 - 1) * .35, vy: -(.55 + Math.random() * .6), life: 1300 + Math.random() * 700, seed: Math.random() * 6 };
    if (kind === "coin") Object.assign(p, { x: 85, y: 20, vx: 0, vy: -.22, life: 1800, born: now });
    if (kind === "sparkle") Object.assign(p, { x: 56 + Math.random() * 70, y: 14 + Math.random() * 64, vx: 0, vy: -.12, life: 500 + Math.random() * 800 });
    if (kind === "z") Object.assign(p, { x: 106, y: 34, vx: .3, vy: -.36, life: 2600, born: now });
    if (kind === "aura") {
      const snow = scene.aura === "frost";
      Object.assign(p, { x: 58 + Math.random() * 74, y: snow ? 20 + Math.random() * 18 : 50 + Math.random() * 38, vx: (Math.random() * 2 - 1) * .08,
        vy: snow ? .17 : -.2, life: 1500 + Math.random() * 800, born: now, style: scene.aura });
    }
    scene.particles.push(p);
  }
}
function drawParticles(ctx, scene, now) {
  const R = pen(ctx);
  scene.particles = scene.particles.filter(p => now - p.born < p.life);
  for (const p of scene.particles) {
    const age = now - p.born;
    if (age < 0) continue;
    const steps = age / 66;
    const x = Math.round(p.x + p.vx * steps + (p.kind === "heart" ? Math.sin(age / 220 + p.seed) * 1.5 : 0));
    const y = Math.round(p.y + p.vy * steps);
    ctx.globalAlpha = Math.max(0, Math.min(1, 1.5 - 1.5 * age / p.life));
    if (p.kind === "heart") pixelHeart(R, x, y, p.seed > 3 ? "#d9707e" : "#b96a78");
    else if (p.kind === "sparkle") { const c = Math.sin(age / 90) > 0 ? "#fff3b0" : "#f7c85b"; R(c,x,y-1,1,3); R(c,x-1,y,3,1); }
    else if (p.kind === "aura") drawAuraBit(R, p, x, y, age);
    else if (p.kind === "z") { const c = "#6c5786"; R(c,x,y,4,1); R(c,x+2,y+1,1,1); R(c,x+1,y+2,1,1); R(c,x,y+3,4,1); }
    else if (p.kind === "coin") {
      const w = [6, 4, 2, 4][Math.floor(age / 90) % 4];
      R("#a47432", x - w / 2, y, w, 7); if (w > 2) R("#f7ce68", x - w / 2 + 1, y + 1, w - 2, 5);
    }
  }
  ctx.globalAlpha = 1;
}
const AURA_RAINBOW = ["#e98a8a", "#f2b06f", "#f2d36f", "#9cd18a", "#86b8e0", "#b39ddb"];
function drawAuraBit(R, p, x, y, age) {
  const twinkle = Math.sin(age / 90 + p.seed) > 0;
  if (p.style === "galaxy") { const c = twinkle ? "#fff3b0" : "#ffffff"; R(c, x, y - 1, 1, 3); R(c, x - 1, y, 3, 1); }
  else if (p.style === "rainbow") { const c = AURA_RAINBOW[(Math.floor(age / 110) + Math.floor(p.seed)) % 6]; R(c, x, y - 1, 1, 3); R(c, x - 1, y, 3, 1); }
  else if (p.style === "frost") { const sway = Math.round(Math.sin(age / 260 + p.seed)); R("#ffffff", x + sway, y, 1, 1); R("#cfe6f5", x + sway - 1, y - 1, 1, 1); R("#cfe6f5", x + sway + 1, y + 1, 1, 1); R("#cfe6f5", x + sway + 1, y - 1, 1, 1); R("#cfe6f5", x + sway - 1, y + 1, 1, 1); }
  else if (p.style === "sweet") { const c = twinkle ? "#f3a9b9" : "#e88fa1"; R(c, x, y, 1, 1); R(c, x + 2, y, 1, 1); R(c, x, y + 1, 3, 1); R(c, x + 1, y + 2, 1, 1); }
  else { R(twinkle ? "#fff0b8" : "#f5c542", x, y, 2, 2); }
}
function gazeFor(scene, now) {
  if (!pointer || now - pointer.at > 4500) {
    // Nobody is moving the mouse, so the kitten glances around the room on its own.
    const look = (now + scene.phase * 1.7) % 9000;
    return look < 1100 ? [-1, 0] : look > 4300 && look < 5400 ? [1, 0] : look > 7000 && look < 7700 ? [0, -1] : [0, 0];
  }
  const r = scene.canvas.getBoundingClientRect();
  if (!r.width) return [0, 0];
  const dx = pointer.x - (r.left + 88 / 192 * r.width), dy = pointer.y - (r.top + 56 / 108 * r.height);
  return [Math.abs(dx) < r.width * .05 ? 0 : Math.sign(dx), dy > r.height * .12 ? 1 : dy < -r.height * .3 ? -1 : 0];
}
const ease = q => (q < .5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2);
function paint(scene, now) {
  const ctx = scene.ctx;
  if (!ctx) return;
  const still = motionOff();
  const t = still ? 0 : now;
  const env = currentEnv;
  const playAge = now - scene.playAt;
  scene.playing = !still && playAge < PLAY_MS;
  drawRoomBack(ctx, env, t, scene);
  const reacting = now < scene.happyUntil, purring = now < scene.purrUntil;
  // The calm corner asks for a nap; other rooms sleep at night.
  const asleep = (scene.napping || (scene.canSleep && env.night)) && !reacting && !purring && !scene.playing;
  scene.asleep = asleep;
  if (scene.label) {
    const label = scene.label + (asleep ? ", fast asleep" : "");
    if (scene.canvas.getAttribute("aria-label") !== label) scene.canvas.setAttribute("aria-label", label);
  }
  let ball = null;
  if (scene.playing) {
    const p = playAge / PLAY_MS;
    const bx = p < .5 ? 8 + 168 * ease(p / .5) : 176 - 36 * ease((p - .5) / .5);
    ball = { x: Math.round(bx), y: 93 - (p > .44 && p < .6 ? Math.round(Math.sin((p - .44) / .16 * Math.PI) * 7) : 0) };
    if (!scene.pounced && p >= .5) { scene.pounced = true; scene.hopAt = now; emit(scene, "heart", 2); }
  }
  // Tricks: dance, spin, super jump and roll over.
  const trickAge = now - (scene.trickAt || -1e9), trick = !still && trickAge < 1800 ? scene.trick : "";
  let eyes = "open", gaze = [0, 0];
  const yawning = !still && !reacting && !purring && !asleep && !scene.playing && (now + scene.phase) % 15000 > 14200;
  if (reacting || purring || trick) eyes = "happy";
  else if (asleep || yawning) eyes = "sleep";
  else if (!still && (now + scene.phase) % 4700 < 140) eyes = "blink";
  else if (ball) gaze = [ball.x < 72 ? -1 : ball.x > 104 ? 1 : 0, 1];
  else gaze = gazeFor(scene, now);
  let x = 57, y = reacting ? 26 : 28;
  if (!still) {
    y += Math.sin((now + scene.phase) / (asleep ? 1300 : 850)) > .35 ? 1 : 0;
    const hopAge = now - scene.hopAt;
    if (hopAge < 450) y -= Math.round(Math.sin(hopAge / 450 * Math.PI) * 7);
    if (purring) x += Math.floor(now / 90) % 2;
    if (trick === "dance") { x += Math.round(Math.sin(trickAge / 110) * 3); y -= Math.round(Math.abs(Math.sin(trickAge / 110)) * 3); }
    if (trick === "jump") y -= Math.round(Math.sin(Math.min(1, trickAge / 1000) * Math.PI) * 24);
  }
  const busy = purring || reacting || scene.playing;
  const tail = still ? 0 : Math.round(Math.sin((now + scene.phase) / (busy ? 170 : asleep ? 1700 : 640)) * (asleep ? 1 : 2));
  ctx.save();
  if (trick === "spin" && Math.floor(trickAge / 160) % 2) { ctx.translate(x + 62, y); ctx.scale(-2, 2); }
  else if (trick === "roll") { ctx.translate(x + 31, y + 34); ctx.rotate(Math.floor(trickAge / 160) % 4 * Math.PI / 2); ctx.translate(-31, -34); ctx.scale(2, 2); }
  else { ctx.translate(x, y); ctx.scale(2, 2); }
  drawKitten(ctx, scene.coat, { eyes, gx: gaze[0], gy: gaze[1], tail, blush: scene.blush || reacting || purring,
    meow: now < scene.meowUntil || yawning, level: scene.level, wearing: scene.wearing, eyeColour: scene.eyeColour, species: scene.species });
  ctx.restore();
  if (ball) drawYarn(pen(ctx), ball.x, ball.y, Math.floor(ball.x / 3));
  // Lighting for the time of day.
  if (env.night) {
    ctx.fillStyle = "rgba(28,24,62,.34)"; ctx.fillRect(0, 0, 192, 108);
    const [gx, gy, rgb] = lampFor(scene.room).glow;
    const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, 72);
    glow.addColorStop(0, "rgba(" + rgb + ",.42)"); glow.addColorStop(1, "rgba(" + rgb + ",0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 192, 108);
    drawRoomLights(ctx, env, t, scene);
  } else if (env.part === "evening") { ctx.fillStyle = "rgba(255,150,90,.08)"; ctx.fillRect(0, 0, 192, 108); }
  else if (env.part === "dawn") { ctx.fillStyle = "rgba(255,196,170,.07)"; ctx.fillRect(0, 0, 192, 108); }
  if (env.decor.confetti) {
    const R = pen(ctx), colours = ["#f25f5c", "#ffe066", "#70c1b3", "#b48ee0", "#ffadb2"];
    for (let i = 0; i < 26; i++) R(colours[i % 5], Math.round(wrap(i * 37 + t / 60 * (1 + i % 3), 192)), Math.round(wrap(i * 53 + t / 40 * (1 + (i % 4) * .3), 108)), 1 + i % 2, 1);
  }
  if (!still && asleep && now - scene.lastZ > 1500) { scene.lastZ = now; emit(scene, "z", 1); }
  if (!still && scene.aura && now - (scene.auraAt || 0) > 460) { scene.auraAt = now; emit(scene, "aura", 1); }
  drawParticles(ctx, scene, now);
}
let animId = 0, lastTick = 0;
function animate(now) {
  animId = requestAnimationFrame(animate);
  if (now - lastTick < 62) return;
  lastTick = now;
  for (const scene of scenes.values()) if (scene.canvas.offsetParent !== null) paint(scene, now);
}
function startAnimation() {
  cancelAnimationFrame(animId);
  animId = 0;
  if (!motionOff()) animId = requestAnimationFrame(animate);
  else for (const scene of scenes.values()) paint(scene, performance.now());
}
reduceMotion.addEventListener?.("change", startAnimation);
