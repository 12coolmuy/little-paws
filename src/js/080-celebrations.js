/* ---------- Celebrations ---------- */
// Messages queue up so a coin, a level and a badge earned together are each readable.
const toastQueue = [];
let toastBusy = false;
function toast(text) {
  toastQueue.push(text);
  if (!toastBusy) nextToast();
}
function nextToast() {
  const box = byId("toast");
  const text = toastQueue.shift();
  if (!text) { toastBusy = false; return; }
  toastBusy = true;
  box.textContent = text;
  box.classList.add("show");
  setTimeout(() => { box.classList.remove("show"); setTimeout(nextToast, 380); }, toastQueue.length ? 1900 : 2700);
}
let confetti = [], confettiId = 0;
function confettiBurst(from, count = 90) {
  if (motionOff()) return;
  const canvas = byId("confetti"), ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio;
  const r = from?.getBoundingClientRect();
  const ox = r && r.width ? r.left + r.width / 2 : innerWidth / 2, oy = r && r.width ? r.top + r.height * .35 : innerHeight / 3;
  const colours = ["#f7c85b", "#86bdab", "#c85a73", "#987aaf", "#eaa76f", "#ffadb2", "#9cc3e6"];
  for (let i = 0; i < count; i++) confetti.push({ x: ox, y: oy, vx: (Math.random() - .5) * 17, vy: -5 - Math.random() * 11,
    rot: Math.random() * 6, vr: (Math.random() - .5) * .4, w: 5 + Math.random() * 6, h: 8 + Math.random() * 6, c: colours[i % colours.length], age: 0 });
  if (!confettiId) confettiId = requestAnimationFrame(stepConfetti);
}
function stepConfetti() {
  const canvas = byId("confetti"), ctx = canvas.getContext("2d"), ratio = canvas.width / innerWidth || 1;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  confetti = confetti.filter(p => p.age < 220 && p.y < innerHeight + 40);
  for (const p of confetti) {
    p.age++; p.vy += .34; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    const flip = Math.abs(Math.cos(p.age / 7));
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
    ctx.fillRect(-p.w / 2, -p.h * flip / 2, p.w, p.h * flip + 1); ctx.restore();
  }
  confettiId = confetti.length ? requestAnimationFrame(stepConfetti) : 0;
}
function bump(id) { const node = byId(id); node.classList.remove("bump"); void node.offsetWidth; node.classList.add("bump"); }
