/* ---------- Focus mode: one task at a time, a visual timer and a kitten working alongside ---------- */
// Designed with ADHD in mind: a single clear task, a timer you can see shrinking, small steps,
// gentle warnings before time runs out, and quick movement breaks.
const focusCoach = ["You’ve got this!", "One small step at a time.", "{pet} is working right beside you.", "Nice and steady.", "Keep going, superstar!", "Eyes on this one task."];
const brainBreaks = [
  ["🐱", "Stretch up tall like a cat, then touch your toes."], ["🦘", "Do 10 bunny hops on the spot."],
  ["🦀", "Walk like a crab to the door and back."], ["🦁", "Take 3 big lion breaths: in through your nose, out with a roar!"],
  ["🦩", "Balance on one foot like a flamingo for 10 seconds, then swap feet."], ["🐸", "Do 5 big frog jumps."],
  ["🌀", "Wiggle your whole body for 10 seconds, then freeze like a statue."], ["🧱", "Push against a wall as hard as you can, 3 times."],
  ["🥁", "March on the spot for 20 steps, knees up high."], ["🐢", "Move in super slow motion like a turtle."],
  ["🤗", "Give yourself a big squeeze-hug and count to 5."], ["✋", "Shake out your hands and feet, then stand very still."]
];
let focus = null;
let breakTimer = 0, lastBreak = -1;
function stepsDoneFor(p, day, taskId) {
  const list = p?.stepsDone?.[day]?.[taskId];
  return Array.isArray(list) ? list : [];
}
const focusProfile = () => data.profiles.find(p => p.id === focus?.profileId);
const focusTask = () => focusProfile()?.tasks.find(t => t.id === focus?.queue[0]);
function openFocus(profileId, startId) {
  const p = data.profiles.find(person => person.id === profileId);
  if (!p) return;
  const day = todayKey(), logged = p.days[day] || {}, now = currentPart();
  const order = ["morning", "afternoon", "evening", "any"];
  const partOf = task => (partsOfDay[task.when] ? task.when : "any");
  const rank = task => (partOf(task) === now ? -1 : order.indexOf(partOf(task)));
  let queue = tasksDue(p, day).filter(t => !Object.hasOwn(logged, t.id)).sort((a, b) => rank(a) - rank(b));
  if (startId) queue = [...queue.filter(t => t.id === startId), ...queue.filter(t => t.id !== startId)];
  if (!queue.length) { toast("Everything is done for today! " + p.pet + " is so proud of you."); return; }
  focus = { profileId, day, queue: queue.map(t => t.id), finished: 0, beaten: 0, startedAll: Date.now(), returnFocus: document.activeElement };
  byId("focus-mode").hidden = false;
  document.querySelector(".app").inert = true;
  showFocusPanel("task");
  loadFocusTask();
  byId("focus-done").focus();
}
function showFocusPanel(which) {
  byId("focus-task-panel").hidden = which !== "task";
  byId("focus-break-panel").hidden = which !== "break";
  byId("focus-done-panel").hidden = which !== "finished";
  byId("focus-actions").hidden = which !== "task";
  byId("focus-next").hidden = which !== "task";
}
function loadFocusTask(minutes) {
  const p = focusProfile(), task = focusTask();
  if (!p || !task) { finishFocusRun(); return; }
  focus.minutes = minutes || task.minutes || 5;
  focus.startedAt = Date.now();
  focus.endsAt = focus.startedAt + focus.minutes * 60000;
  focus.warned = focus.halfway = focus.timeUp = false;
  byId("focus-icon").textContent = taskIcon(task);
  byId("focus-name").textContent = task.title;
  byId("focus-progress").textContent = "Task " + (focus.finished + 1) + " of " + (focus.finished + focus.queue.length) + " · " + p.name;
  const next = p.tasks.find(t => t.id === focus.queue[1]);
  byId("focus-next").textContent = next ? "Next up: " + taskIcon(next) + " " + next.title : "This is the last one!";
  byId("focus-coach").textContent = pickLine(focusCoach, p);
  byId("focus-then").hidden = !task.then;
  byId("focus-then").textContent = task.then ? "Then: 🎁 " + task.then : "";
  if (settings.readAloud) readTask();
  for (const choice of document.querySelectorAll("[data-minutes]")) choice.setAttribute("aria-pressed", String(Number(choice.dataset.minutes) === focus.minutes));
  renderFocusSteps();
  // The kitten "body doubles": it reads a book while the child works.
  setScene(byId("focus-cat"), { room: p.room || {}, coat: p.coat, species: p.species, eyeColour: p.eyes, level: levelOf(p), wearing: { ...p.wallet.wearing, paw: "book" }, blush: false,
    canSleep: false, napping: false, birthday: false, label: p.pet + " is reading quietly beside you" });
  clearInterval(focus.timer);
  focus.timer = setInterval(focusTick, 250);
  focusTick();
}
function renderFocusSteps() {
  const p = focusProfile(), task = focusTask(), list = byId("focus-steps");
  list.replaceChildren();
  if (!p || !task) return;
  const done = stepsDoneFor(p, focus.day, task.id);
  (task.steps || []).forEach((step, index) => {
    const li = element("li");
    const toggle = button("", "");
    toggle.setAttribute("aria-pressed", String(done.includes(index)));
    toggle.append(element("span", "box"), element("span", "step-text", step));
    toggle.onclick = () => toggleStep(task.id, index);
    li.append(toggle);
    list.append(li);
  });
  const allDone = !!task.steps?.length && task.steps.every((_, index) => done.includes(index));
  byId("focus-done").classList.toggle("ready", allDone);
  if (allDone) byId("focus-coach").textContent = "All the steps are done! Tap “I did it!”";
}
async function toggleStep(taskId, index) {
  if (!focus) return;
  const { profileId, day } = focus;
  await changeFamily(db => {
    const owner = db.profiles.find(p => p.id === profileId);
    if (!owner) return;
    if (!isRecord(owner.stepsDone)) owner.stepsDone = {};
    for (const key of Object.keys(owner.stepsDone)) if (key !== day) delete owner.stepsDone[key]; // Only today's steps matter.
    const today = owner.stepsDone[day] || (owner.stepsDone[day] = {});
    const ticked = new Set(today[taskId] || []);
    if (ticked.has(index)) ticked.delete(index); else ticked.add(index);
    today[taskId] = [...ticked].sort((a, b) => a - b);
  });
  playSound("check");
  render();
  if (!focus) return;
  renderFocusSteps();
  const scene = scenes.get(byId("focus-cat"));
  if (scene) { scene.hopAt = performance.now(); emit(scene, "heart", 1); }
}
function focusTick() {
  if (!focus || byId("focus-task-panel").hidden) return;
  const total = focus.minutes * 60000, left = focus.endsAt - Date.now();
  const fraction = Math.max(0, Math.min(1, left / total));
  byId("tt-pie").style.strokeDasharray = fraction > .995 ? "101 0" : (fraction * 100).toFixed(2) + " 100";
  const timer = byId("time-timer");
  timer.classList.toggle("warn", left > 0 && left <= 60000);
  timer.classList.toggle("over", left <= 0);
  byId("tt-text").textContent = left >= 0 ? clockText(left) : "+" + clockText(-left);
  if (!focus.halfway && left <= total / 2 && left > 60000) { focus.halfway = true; byId("focus-coach").textContent = "Halfway there! Keep going."; }
  if (!focus.warned && left <= 60000 && left > 0 && total > 60000) { focus.warned = true; byId("focus-coach").textContent = "One minute left!"; playSound("tick"); }
  if (!focus.timeUp && left <= 0) {
    focus.timeUp = true;
    byId("focus-coach").textContent = "Time’s up! Finish up, take 2 more minutes, or have a wiggle break.";
    playSound("chime");
    const scene = scenes.get(byId("focus-cat"));
    if (scene) { scene.hopAt = performance.now(); emit(scene, "sparkle", 6); }
  }
}
async function focusDone() {
  const p = focusProfile(), task = focusTask();
  if (!p || !task) return;
  clearInterval(focus.timer);
  byId("focus-done").disabled = true;
  const spent = Date.now() - focus.startedAt, beat = Date.now() <= focus.endsAt, day = focus.day;
  try {
    await toggleTask(p.id, task, true, day); // Hearts, coins, levels and badges work exactly as usual.
    const outcome = await changeFamily(db => {
      const owner = db.profiles.find(person => person.id === p.id);
      if (!owner) return null;
      const before = earnedBadges(owner);
      if (!isRecord(owner.focusLog)) owner.focusLog = {};
      const entry = owner.focusLog[day] || (owner.focusLog[day] = { tasks: 0, minutes: 0, beaten: 0 });
      entry.tasks += 1;
      entry.minutes += Math.max(1, Math.round(spent / 60000));
      if (beat) entry.beaten += 1;
      return { before, after: earnedBadges(owner) };
    });
    if (!focus) return;
    focus.finished++;
    if (beat) { focus.beaten++; toast("⚡ Beat the clock! " + p.pet + " is impressed."); }
    if (task.then) toast("🎁 Now enjoy: " + task.then);
    if (outcome) announceBadges(outcome.before, outcome.after, byId("focus-cat"));
    const fresh = focusProfile(), logged = fresh?.days[day] || {};
    focus.queue = focus.queue.slice(1).filter(id => !Object.hasOwn(logged, id) && fresh?.tasks.some(t => t.id === id));
    if (focus.queue.length) loadFocusTask(); else finishFocusRun();
  } finally { byId("focus-done").disabled = false; }
}
function finishFocusRun() {
  if (!focus) return;
  clearInterval(focus.timer);
  const p = focusProfile();
  showFocusPanel("finished");
  const panel = byId("focus-done-panel");
  panel.replaceChildren();
  const minutes = Math.max(1, Math.round((Date.now() - focus.startedAll) / 60000));
  const stats = element("div", "finish-stats");
  stats.append(element("span", "chip", plural(focus.finished, "task") + " finished"), element("span", "chip", plural(minutes, "minute") + " of focus"),
    element("span", "chip streak", "⚡ Beat the clock " + focus.beaten + "×"));
  const close = button("primary big", "Back to my day");
  close.onclick = closeFocus;
  panel.append(element("div", "finish-emoji", "🏆"), element("h2", "", focus.finished ? "All done! Amazing focus!" : "Nothing left to do!"),
    element("p", "muted", (p ? p.pet : "Your pet") + " is doing a happy dance."), stats, close);
  playSound("level");
  confettiBurst(panel, 120);
  close.focus();
}
function closeFocus() {
  if (!focus) return;
  clearInterval(focus.timer);
  clearInterval(breakTimer);
  if (focus.soundStarted) stopAmbient();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  const returnTo = focus.returnFocus;
  focus = null;
  byId("focus-mode").hidden = true;
  document.querySelector(".app").inert = false;
  render();
  (returnTo?.isConnected ? returnTo : byId("focus-start"))?.focus({ preventScroll: true });
}
byId("focus-start").onclick = () => openFocus(activeId);
byId("focus-done").onclick = focusDone;
byId("focus-close").onclick = closeFocus;
byId("focus-more").onclick = () => {
  if (!focus) return;
  const now = Date.now();
  focus.endsAt = Math.max(focus.endsAt, now) + 120000;
  focus.minutes = (focus.endsAt - focus.startedAt) / 60000;
  focus.timeUp = focus.warned = false;
  byId("focus-coach").textContent = "Two more minutes. You can do it!";
  focusTick();
};
byId("focus-skip").onclick = () => {
  if (!focus) return;
  if (focus.queue.length < 2) { toast("This is the last task. You can do it, or leave focus mode for now."); return; }
  focus.queue.push(focus.queue.shift());
  toast("Okay! We’ll come back to that one.");
  loadFocusTask();
};
for (const choice of document.querySelectorAll("[data-minutes]")) choice.onclick = () => { if (focus) loadFocusTask(Number(choice.dataset.minutes)); };
byId("focus-break").onclick = () => {
  if (!focus) return;
  clearInterval(focus.timer);
  focus.pausedLeft = focus.endsAt - Date.now();
  showFocusPanel("break");
  showBreak(byId("focus-break-card"), { doneLabel: "Back to my task", profileId: focus.profileId, onDone: () => {
    if (!focus) return;
    focus.endsAt = Date.now() + Math.max(0, focus.pausedLeft);
    showFocusPanel("task");
    byId("focus-coach").textContent = "Welcome back! Let’s finish this one.";
    focus.timer = setInterval(focusTick, 250);
    focusTick();
    byId("focus-done").focus();
  } });
};
byId("focus-mode").addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); closeFocus(); } });

/* Wiggle breaks are shared by focus mode and the calm corner. A break counts after 10 seconds of moving. */
function showBreak(card, { seconds = 30, doneLabel = "Done", onDone, profileId, onTick }) {
  clearInterval(breakTimer);
  let index = Math.floor(Math.random() * brainBreaks.length);
  if (index === lastBreak) index = (index + 1) % brainBreaks.length;
  lastBreak = index;
  const [emoji, text] = brainBreaks[index];
  const started = Date.now(), ends = started + seconds * 1000;
  let counted = false;
  const count = () => { if (!counted && Date.now() - started >= 10000) { counted = true; logBreak(profileId); } };
  const bar = element("span", "break-bar"), fill = element("i"), time = element("span", "break-time", seconds + "s");
  bar.append(fill);
  const another = button("secondary", "Another one"), done = button("primary", doneLabel);
  const buttons = element("div", "break-buttons");
  buttons.append(another, done);
  const icon = element("div", "break-emoji", emoji);
  icon.setAttribute("aria-hidden", "true");
  card.replaceChildren(icon, element("p", "break-text", text), time, bar, buttons);
  breakTimer = setInterval(() => {
    const left = ends - Date.now();
    fill.style.transform = "scaleX(" + Math.max(0, left / (seconds * 1000)).toFixed(3) + ")";
    time.textContent = left > 0 ? Math.ceil(left / 1000) + "s" : "Great moving!";
    onTick?.(left);
    if (left <= 0) { clearInterval(breakTimer); count(); playSound("chime"); }
  }, 200);
  another.onclick = () => { count(); showBreak(card, { seconds, doneLabel, onDone, profileId, onTick }); card.querySelector(".primary")?.focus(); };
  done.onclick = () => { clearInterval(breakTimer); count(); onDone?.(); };
  playSound("play");
  done.focus();
}
async function logBreak(profileId) {
  const day = todayKey();
  const outcome = await changeFamily(db => {
    const owner = db.profiles.find(p => p.id === profileId);
    if (!owner) return null;
    const before = earnedBadges(owner);
    if (!isRecord(owner.breaks)) owner.breaks = {};
    owner.breaks[day] = (Number(owner.breaks[day]) || 0) + 1;
    return { before, after: earnedBadges(owner) };
  });
  if (outcome) announceBadges(outcome.before, outcome.after, byId("toast"));
}
// Read the task (and the steps still to do) out loud, for children who are learning to read.
function readTask() {
  const p = focusProfile(), task = focusTask();
  if (!p || !task) return;
  const done = stepsDoneFor(p, focus.day, task.id);
  const steps = (task.steps || []).filter((_, index) => !done.includes(index));
  if (!speak(task.title + "." + (steps.length ? " Steps: " + steps.join(". ") + "." : "") + (task.then ? " Then: " + task.then + "." : ""))) toast("This browser can’t read aloud.");
}
byId("focus-read").onclick = readTask;
const ambientCycle = ["", "brown", "rain", "ocean", "purr"];
byId("focus-sound").onclick = () => {
  const next = ambientCycle[(ambientCycle.indexOf(ambient?.name || "") + 1) % ambientCycle.length];
  if (focus) focus.soundStarted = true;
  if (next) playAmbient(next); else stopAmbient();
};
