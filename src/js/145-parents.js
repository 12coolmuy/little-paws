/* ---------- Grown-ups dashboard: how everyone is doing, at a glance ---------- */
const dayRate = (p, key) => {
  const due = tasksDue(p, key);
  if (!due.length) return null;
  const marks = p.days[key] || {};
  return due.filter(t => Object.hasOwn(marks, t.id)).length / due.length;
};
// Looks at the 14 days before today, so a half-finished today doesn't drag the numbers down.
function childStats(p) {
  const today = todayKey();
  const past = Array.from({ length: 14 }, (_, i) => shiftKey(today, i - 14));
  const rates = past.map(key => dayRate(p, key)).filter(rate => rate !== null);
  const parts = {};
  for (const key of past) for (const task of tasksDue(p, key)) {
    const part = partsOfDay[task.when] ? task.when : "any";
    const entry = parts[part] || (parts[part] = { due: 0, done: 0 });
    entry.due++;
    if (Object.hasOwn(p.days[key] || {}, task.id)) entry.done++;
  }
  const tricky = p.tasks.map(task => {
    let due = 0, done = 0;
    for (const key of past) if (dueOn(task, key)) { due++; if (Object.hasOwn(p.days[key] || {}, task.id)) done++; }
    return { task, due, done };
  }).filter(row => row.due >= 3 && row.done < row.due).sort((a, b) => a.done / a.due - b.done / b.due).slice(0, 3);
  const feelings = {};
  for (const key of [...past, today]) { const mood = p.moods?.[key]; if (mood) feelings[mood] = (feelings[mood] || 0) + 1; }
  return {
    average: rates.length ? Math.round(100 * rates.reduce((sum, rate) => sum + rate, 0) / rates.length) : null,
    spark: [...past.slice(1), today].map(key => ({ key, rate: dayRate(p, key) })), parts, tricky, feelings
  };
}
function statBlock(title, ...children) {
  const block = element("section", "stat-block");
  block.append(element("h3", "", title), ...children);
  return block;
}
function parentCard(p) {
  const today = todayKey(), stats = childStats(p);
  const card = element("article", "card pad parent-card");
  const head = element("div", "parent-head");
  const face = element("canvas", "avatar");
  face.width = 32; face.height = 26; face.setAttribute("aria-hidden", "true");
  drawPortrait(face, p.coat, p.eyes, p.wallet.wearing, p.species);
  const who = element("div");
  who.append(element("h2", "", p.name), element("p", "", roleNames[p.role] + " · " + p.pet + " · Level " + levelOf(p)));
  head.append(face, who);
  const streak = streakOf(p);
  const chips = element("div", "parent-chips");
  chips.append(element("span", "chip streak" + (streak ? "" : " cold"), streak ? streak + "-day streak" : "No streak yet"),
    element("span", "chip", coinsText(balance(p))), element("span", "chip", earnedBadges(p).size + " badges"));
  // Today.
  const due = tasksDue(p, today), marks = p.days[today] || {};
  const done = due.filter(t => Object.hasOwn(marks, t.id)), left = due.filter(t => !Object.hasOwn(marks, t.id));
  const line = element("div", "stat-line");
  line.append(element("strong", "", done.length + " of " + plural(due.length, "task")), element("span", "muted", Object.hasOwn(p.wallet.earnedDays, today) ? "Coin earned ✓" : ""));
  const track = element("div", "progress-track"), fill = element("div", "progress-fill");
  fill.style.width = (due.length ? 100 * done.length / due.length : 0) + "%";
  track.append(fill);
  const mood = p.moods?.[today], focusToday = p.focusLog?.[today];
  const extras = [mood ? "Feeling " + moodFace[mood] + " " + moodName[mood].toLowerCase() : "No mood check-in yet",
    focusToday ? "Focus mode: " + plural(focusToday.tasks, "task") + ", " + focusToday.minutes + " min" : "",
    p.calm?.[today] ? "Calm corner: " + p.calm[today] + " min" : "", p.breaks?.[today] ? "Wiggle breaks: " + p.breaks[today] : ""].filter(Boolean);
  const todayBlock = statBlock("Today", line, track,
    element("p", "left-list", left.length ? "Still to do: " + left.map(t => taskIcon(t) + " " + t.title).join(", ") : due.length ? "Everything is done today!" : "No tasks today."),
    element("p", "left-list", extras.join(" · ")));
  // The last two weeks.
  const spark = element("div", "spark"), labels = element("div", "spark-days");
  for (const { key, rate } of stats.spark) {
    const bar = element("span", rate === null ? "none" : "");
    bar.style.height = rate === null ? "3px" : Math.max(4, Math.round(rate * 64)) + "px";
    bar.title = dayFormat.format(dayFromKey(key)) + ": " + (rate === null ? "nothing due" : Math.round(rate * 100) + "% done");
    spark.append(bar);
    labels.append(element("span", "", weekdayFormat.format(dayFromKey(key)).charAt(0)));
  }
  spark.setAttribute("role", "img");
  spark.setAttribute("aria-label", "Last 14 days: " + (stats.average === null ? "not enough history yet" : stats.average + "% of tasks done on average"));
  const trend = statBlock("Last 14 days" + (stats.average === null ? "" : " · " + stats.average + "% of tasks done"), spark, labels);
  // Which part of the day goes best.
  const bars = element("div", "part-bars");
  for (const part of ["morning", "afternoon", "evening", "any"]) {
    const entry = stats.parts[part];
    if (!entry) continue;
    const pct = Math.round(100 * entry.done / entry.due);
    const row = element("div"), meter = element("b"), level = element("i");
    level.style.width = pct + "%";
    meter.append(level);
    row.append(element("span", "", partsOfDay[part]), meter, element("span", "", pct + "%"));
    bars.append(row);
  }
  if (!bars.children.length) bars.append(element("p", "muted small-text", "Not enough history yet."));
  // Tasks that often get missed, with a nudge towards the tools that help.
  const tricky = element("ul", "tricky");
  for (const { task, due: days, done: hits } of stats.tricky) {
    const li = element("li");
    li.append(element("span", "", taskIcon(task) + " " + task.title), element("span", "muted", hits + " of " + days + " days"));
    tricky.append(li);
  }
  if (!tricky.children.length) tricky.append(element("li", "", "No tricky tasks right now. Brilliant!"));
  const feelings = element("div", "mood-row");
  for (const [id, face, label] of moods) if (stats.feelings[id]) feelings.append(element("span", "", face + " " + label + " × " + stats.feelings[id]));
  if (!feelings.children.length) feelings.append(element("span", "", "No check-ins yet"));
  const actions = element("div", "parent-actions-row");
  const cheer = button("secondary small", "✋ Send a cheer");
  cheer.onclick = () => openHighFive(p.id);
  const month = button("secondary small", "See their month");
  month.onclick = () => { selectProfile(p.id); familyScope = false; selectedDay = null; switchView("month"); };
  const focusNow = button("secondary small", "▶ Start their focus mode");
  focusNow.onclick = () => { selectProfile(p.id); switchView("day"); openFocus(p.id); };
  focusNow.disabled = !left.length;
  const note = button("secondary small", "📌 Leave a note");
  note.onclick = () => openNote(p.id);
  actions.append(cheer, note, month, focusNow);
  card.append(head, chips, todayBlock, trend, statBlock("Best time of day", bars),
    statBlock("Tricky tasks", tricky, element("p", "muted small-text", "Tip: give a tricky task small steps or a timer in its options, then try it in focus mode.")),
    statBlock("Feelings in the last two weeks", feelings), actions);
  return card;
}
// Tasks marked "a grown-up checks this" wait here once they're ticked.
function waitingChecks() {
  const today = todayKey();
  return data.profiles.flatMap(p => tasksDue(p, today)
    .filter(t => t.verify && Object.hasOwn(p.days[today] || {}, t.id) && !p.verified?.[today]?.[t.id]).map(task => ({ p, task })));
}
function renderParentsBadge() {
  const count = waitingChecks().length + openHelpRequests().length;
  byId("parents-badge").hidden = !count;
  byId("parents-badge").textContent = String(count);
}
function renderParents() {
  renderHelpRequests();
  renderEvents();
  const checks = waitingChecks();
  byId("checks-card").hidden = !checks.length;
  byId("checks-summary").textContent = plural(checks.length, "task") + " to check";
  const list = byId("checks-list");
  list.replaceChildren();
  for (const { p, task } of checks) {
    const li = element("li");
    const icon = element("span", "reward-emoji", taskIcon(task));
    icon.setAttribute("aria-hidden", "true");
    const who = element("span", "who", p.name + " · " + task.title);
    who.append(element("small", "", "Marked as done today"));
    const ok = button("primary small", "Looks good ✓");
    ok.onclick = () => verifyTask(p.id, task.id, true);
    const back = button("secondary small", "Not done yet");
    back.onclick = () => verifyTask(p.id, task.id, false);
    li.append(icon, who, ok, back);
    list.append(li);
  }
  const cards = byId("parents-list");
  cards.replaceChildren();
  if (!data.parentPin?.hash) {
    const tip = element("p", "notice", "Tip: set a parent PIN in Settings so only grown-ups can open this page.");
    tip.style.gridColumn = "1 / -1";
    cards.append(tip);
  }
  const ordered = [...data.profiles].sort((a, b) => (a.role === "child" ? 0 : 1) - (b.role === "child" ? 0 : 1));
  for (const p of ordered) cards.append(parentCard(p));
}
async function verifyTask(profileId, taskId, approve) {
  const day = todayKey();
  await changeFamily(db => {
    const owner = db.profiles.find(p => p.id === profileId);
    if (!owner) return;
    if (approve) {
      if (!isRecord(owner.verified)) owner.verified = {};
      for (const key of Object.keys(owner.verified)) if (key < shiftKey(day, -30)) delete owner.verified[key];
      (owner.verified[day] || (owner.verified[day] = {}))[taskId] = true;
    } else if (owner.days[day]) {
      delete owner.days[day][taskId];
      if (!Object.keys(owner.days[day]).length) delete owner.days[day];
    }
  });
  render();
  playSound(approve ? "check" : "uncheck");
  toast(approve ? "Checked. Great job, team!" : "Sent back to the to-do list for another try.");
}
// A spreadsheet-friendly report for teachers, doctors or simply the family's own records.
function familyReportCsv(days = 90) {
  const today = todayKey();
  const rows = [["Date", "Person", "Task", "Part of day", "Done", "Mood", "Calm minutes", "Focus mode tasks", "Wiggle breaks"]];
  for (let i = days - 1; i >= 0; i--) {
    const key = shiftKey(today, -i);
    for (const p of data.profiles) {
      const marks = p.days[key] || {};
      const extra = [p.moods?.[key] ? moodName[p.moods[key]] : "", p.calm?.[key] || "", p.focusLog?.[key]?.tasks || "", p.breaks?.[key] || ""];
      const due = tasksDue(p, key), dueIds = new Set(due.map(t => t.id));
      for (const task of due) rows.push([key, p.name, task.title, partsOfDay[task.when] || "Any time", Object.hasOwn(marks, task.id) ? "yes" : "no", ...extra]);
      for (const [id, title] of Object.entries(marks)) if (!dueIds.has(id)) rows.push([key, p.name, title, "", "yes", ...extra]);
      if (!due.length && !Object.keys(marks).length && extra.some(Boolean)) rows.push([key, p.name, "", "", "", ...extra]);
    }
  }
  // Quote cells that need it, and stop spreadsheet apps from treating names as formulas.
  const cell = value => {
    let text = String(value ?? "");
    if (/^[=+\-@]/.test(text)) text = "'" + text;
    return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  };
  return "﻿" + rows.map(row => row.map(cell).join(",")).join("\r\n");
}
byId("report-csv").onclick = () => {
  const url = URL.createObjectURL(new Blob([familyReportCsv()], { type: "text/csv;charset=utf-8" }));
  const link = element("a");
  link.href = url; link.download = "little-paws-report-" + todayKey() + ".csv";
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast("Report saved to your downloads.");
};
byId("report-print").onclick = () => window.print();
