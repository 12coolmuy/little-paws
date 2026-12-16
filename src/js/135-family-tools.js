/* ---------- Family tools: ready-made routines, notes, help requests, countdowns and "who's here?" ---------- */
byId("routine-add").onclick = () => {
  const p = activeProfile(), grid = byId("routine-grid");
  const have = new Set(p.tasks.map(task => task.title.toLowerCase()));
  grid.replaceChildren();
  for (const pack of routinePacks) {
    const card = element("article", "routine"), head = element("div", "routine-head"), emoji = element("span", "reward-emoji", pack.emoji);
    emoji.setAttribute("aria-hidden", "true");
    head.append(emoji, element("h3", "", pack.name));
    const list = element("ul", "routine-tasks");
    for (const task of pack.tasks) list.append(element("li", have.has(task.title.toLowerCase()) ? "have" : "", (task.icon || iconFor(task.title)) + " " + task.title + (task.minutes ? " · " + task.minutes + " min" : "")));
    const fresh = pack.tasks.filter(task => !have.has(task.title.toLowerCase())).length;
    const add = button(fresh ? "primary small" : "secondary small", fresh ? "Add " + plural(fresh, "task") : "Already added");
    add.disabled = !fresh;
    add.onclick = () => addRoutine(p.id, pack);
    card.append(head, list, add);
    grid.append(card);
  }
  byId("routine-dialog").showModal();
};
async function addRoutine(profileId, pack) {
  const day = todayKey();
  const added = await changeFamily(db => {
    const owner = db.profiles.find(person => person.id === profileId);
    if (!owner) return 0;
    const have = new Set(owner.tasks.map(task => task.title.toLowerCase()));
    let count = 0;
    for (const task of pack.tasks) {
      if (have.has(task.title.toLowerCase())) continue;
      const record = { id: newId(), title: task.title, repeat: task.repeat || "daily", start: day, when: task.when || "any" };
      for (const key of ["minutes", "icon", "then"]) if (task[key]) record[key] = task[key];
      if (task.steps) record.steps = [...task.steps];
      owner.tasks.push(record);
      count++;
    }
    return count;
  });
  byId("routine-dialog").close();
  render();
  toast(added ? pack.emoji + " " + pack.name + ": " + plural(added || 0, "task") + " added!" : "Those tasks are already on the list.");
  if (added) playSound("buy");
}
// Notes from grown-ups stay pinned on a child's Day screen until they tap "Got it".
let noteTarget = "";
function openNote(profileId) {
  noteTarget = profileId;
  byId("note-for").textContent = data.profiles.find(person => person.id === profileId)?.name || "";
  byId("note-text").value = "";
  byId("note-dialog").showModal();
  byId("note-text").focus();
}
byId("note-form").onsubmit = async e => {
  e.preventDefault();
  const text = byId("note-text").value.trim().slice(0, 140);
  if (!text) return;
  const sender = activeProfile(), from = sender?.role === "adult" ? sender.id : "", target = noteTarget, day = todayKey();
  byId("note-dialog").close();
  await changeFamily(db => {
    const child = db.profiles.find(person => person.id === target);
    if (!child) return;
    if (!Array.isArray(child.inbox)) child.inbox = [];
    child.inbox.push({ id: newId(), type: "note", from, text, day, seen: false });
    child.inbox = child.inbox.slice(-30);
  });
  render();
  toast("📌 Note pinned for " + (data.profiles.find(person => person.id === target)?.name || "them") + ".");
};
// "I need help" in focus mode tells the grown-ups, and the request waits on their dashboard.
const openHelpRequests = () => data.profiles.flatMap(p => (Array.isArray(p.help) ? p.help : []).filter(h => h.open).map(h => ({ p, h })));
byId("focus-help").onclick = async () => {
  if (!focus) return;
  const p = focusProfile(), task = focusTask();
  if (!p || !task) return;
  const day = todayKey(), time = timeFormat.format(familyNow());
  await changeFamily(db => {
    const child = db.profiles.find(person => person.id === p.id);
    if (!child) return;
    if (!Array.isArray(child.help)) child.help = [];
    const id = newId();
    child.help.push({ id, task: task.title, day, time, open: true });
    child.help = child.help.slice(-20);
    for (const grownUp of db.profiles.filter(person => person.role === "adult" && person.id !== child.id)) {
      if (!Array.isArray(grownUp.inbox)) grownUp.inbox = [];
      grownUp.inbox.push({ id: newId(), type: "help", from: child.id, help: id, text: task.title, day, seen: false });
      grownUp.inbox = grownUp.inbox.slice(-30);
    }
  });
  playSound("highfive");
  toast("🙋 A grown-up has been asked to help with “" + task.title + "”.");
  byId("focus-coach").textContent = "Help is on the way! While you wait, try the very first small step.";
};
async function resolveHelp(profileId, helpId) {
  await changeFamily(db => {
    const request = db.profiles.find(person => person.id === profileId)?.help?.find(h => h.id === helpId);
    if (request) request.open = false;
    for (const person of db.profiles) for (const note of person.inbox || []) if (note.help === helpId) note.seen = true;
  });
  render();
  toast("Thanks for helping! 💛");
}
function renderHelpRequests() {
  const open = openHelpRequests(), list = byId("help-list"), today = todayKey();
  byId("help-card").hidden = !open.length;
  list.replaceChildren();
  for (const { p, h } of open) {
    const li = element("li"), icon = element("span", "reward-emoji", "🙋");
    icon.setAttribute("aria-hidden", "true");
    const who = element("span", "who", p.name + " needs help with “" + h.task + "”");
    who.append(element("small", "", (h.day === today ? "Today" : dayFormat.format(dayFromKey(h.day))) + " at " + h.time));
    const done = button("primary small", "Helped ✓");
    done.onclick = () => resolveHelp(p.id, h.id);
    li.append(icon, who, done);
    list.append(li);
  }
}
// Countdowns that grown-ups add appear on everyone's Day screen.
function renderEvents() {
  const list = byId("events-list"), today = todayKey();
  list.replaceChildren();
  const events = (Array.isArray(data.events) ? data.events : []).filter(event => event.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  for (const event of events) {
    const li = element("li"), icon = element("span", "reward-emoji", event.emoji || "📅");
    icon.setAttribute("aria-hidden", "true");
    const days = Math.round((dayFromKey(event.date) - dayFromKey(today)) / 86400000);
    const who = element("span", "who", event.title);
    who.append(element("small", "", dayFormat.format(dayFromKey(event.date)) + " · " + (days === 0 ? "today" : days === 1 ? "tomorrow" : "in " + days + " days")));
    const remove = button("remove", "×");
    remove.setAttribute("aria-label", "Remove the countdown to " + event.title);
    remove.onclick = async () => { await changeFamily(db => { db.events = (db.events || []).filter(other => other.id !== event.id); }); render(); };
    li.append(icon, who, remove);
    list.append(li);
  }
  if (!events.length) list.append(element("li", "muted", "No countdowns yet. Birthdays from profiles appear on their own."));
}
byId("event-form").onsubmit = async e => {
  e.preventDefault();
  const title = byId("event-title").value.trim().slice(0, 40), date = byId("event-date").value, today = todayKey();
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  if (date < today) { toast("Pick today or a day in the future."); return; }
  const emoji = [...byId("event-emoji").value.trim()].slice(0, 2).join("") || "🎉";
  await changeFamily(db => {
    db.events = (Array.isArray(db.events) ? db.events : []).filter(event => event.date >= today);
    db.events.push({ id: newId(), title, date, emoji });
  });
  byId("event-form").reset();
  byId("event-emoji").value = "🎉";
  render();
  toast("⏳ Countdown added!");
};
// On a shared tablet, each new session starts by asking who's there.
function showWhoPicker() {
  const grid = byId("who-grid");
  grid.replaceChildren();
  for (const p of data.profiles) {
    const choice = button("who-pick", ""), face = element("canvas", "who-face");
    face.width = 34; face.height = 28; face.setAttribute("aria-hidden", "true");
    drawPortrait(face, p.coat, p.eyes, p.wallet.wearing, p.species);
    choice.append(face, element("strong", "", p.name), element("small", "", p.pet));
    choice.onclick = () => {
      selectProfile(p.id); familyScope = false; selectedDay = null; resetPet();
      byId("who-dialog").close();
      view = "day";
      render();
      byId("day-tab").focus();
    };
    grid.append(choice);
  }
  byId("who-dialog").showModal();
  grid.querySelector("button")?.focus();
}
// Closing the picker with Escape keeps the last profile; render again so anything that waited (like a quest) catches up.
byId("who-dialog").addEventListener("close", () => render());
