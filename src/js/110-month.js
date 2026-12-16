/* ---------- Month ---------- */
const personColours = ["#7fae93", "#e3a462", "#8f7fb8", "#d9707e", "#5f9fc6", "#c2ad4e"];
function dayEntries(profiles, key) {
  const entries = [];
  for (const p of profiles) {
    const who = data.profiles.indexOf(p);
    for (const title of Object.values(p.days[key] || {})) entries.push({ name: p.name, title, who });
  }
  return entries;
}
function renderBadges(p) {
  const earned = earnedBadges(p);
  byId("badge-heading").textContent = p.name + "’s badges";
  byId("badge-summary").textContent = earned.size + " of " + badgeList.length + " earned";
  const list = byId("badge-list");
  list.replaceChildren();
  for (const badge of badgeList) {
    const got = earned.has(badge.id);
    const li = element("li", "badge" + (got ? "" : " locked"));
    const medal = element("span", "medal " + badge.tier, got ? badge.icon : "?");
    medal.setAttribute("aria-hidden", "true");
    const words = element("span");
    words.append(element("strong", "", badge.name), element("small", "", (got ? "" : "Locked · ") + badge.text));
    li.append(medal, words); list.append(li);
  }
}
function renderMonth() {
  const p = activeProfile();
  const profiles = familyScope ? data.profiles : [p];
  const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0, 12).getDate();
  const now = familyNow();
  const currentMonth = +month === +firstOfMonth(now);
  const lastAvailable = currentMonth ? now.getDate() : lastDay;
  const days = Array.from({ length: lastDay }, (_, index) => {
    const date = dateInMonth(month, index + 1);
    return { date, entries: index < lastAvailable ? dayEntries(profiles, localKey(date)) : [] };
  });
  const counts = days.map(d => d.entries.length);
  const top = Math.max(1, ...counts);
  const mostRecent = counts.map(n => n > 0).lastIndexOf(true);
  if (!selectedDay || selectedDay > lastAvailable) {
    selectedDay = currentMonth ? lastAvailable : Math.max(1, mostRecent + 1);
  }
  byId("scope-label").textContent = familyScope ? "Everyone’s tasks combined" : "Profile · " + p.name;
  byId("scope-person").setAttribute("aria-pressed", String(!familyScope));
  byId("scope-family").setAttribute("aria-pressed", String(familyScope));
  byId("chart-month").textContent = capitalize(monthFormat.format(month));
  byId("next-month").disabled = currentMonth;
  byId("month-count").textContent = counts.reduce((sum, count) => sum + count, 0);
  byId("active-days").textContent = counts.filter(count => count > 0).length;
  const best = counts.indexOf(Math.max(...counts));
  byId("best-day").textContent = counts[best] || 0;
  byId("best-day-label").textContent = counts[best] ? "best day · " + shortDayFormat.format(days[best].date) : "best day";
  byId("chart-max").textContent = top;
  const plot = byId("plot");
  const picker = byId("detail-day");
  const chartKey = localKey(month) + familyScope + activeId;
  plot.classList.toggle("grow", chartKey !== lastChartKey);
  lastChartKey = chartKey;
  plot.replaceChildren(); picker.replaceChildren();
  plot.style.gridTemplateColumns = "repeat(" + lastDay + ",minmax(0,1fr))";
  for (const [i, item] of days.entries()) {
    const day = i + 1;
    const count = counts[i];
    const future = day > lastAvailable;
    const dateLabel = dayFormat.format(item.date);
    const col = button("day-col" + (future ? " future" : count ? "" : " zero") + (currentMonth && day === lastAvailable ? " today" : ""), "");
    col.dataset.day = day;
    col.disabled = future;
    col.setAttribute("aria-label", dateLabel + (future ? ", upcoming" : ", tasks completed: " + count));
    col.title = col.getAttribute("aria-label");
    col.setAttribute("aria-pressed", String(day === selectedDay));
    const slot = element("span", "bar-slot");
    const bar = element("span", "bar");
    if (count) bar.style.height = (100 * count / top) + "%";
    bar.style.animationDelay = (i * 14) + "ms";
    if (count && familyScope) {
      // Each family member gets their own colour in the stack.
      bar.classList.add("stack");
      const perPerson = new Map();
      for (const entry of item.entries) perPerson.set(entry.who, (perPerson.get(entry.who) || 0) + 1);
      for (const [who, n] of perPerson) {
        const part = element("i");
        part.style.flexGrow = n; part.style.background = personColours[who % personColours.length];
        bar.append(part);
      }
      col.setAttribute("aria-label", dateLabel + ", tasks completed: " + count + " (" +
        [...perPerson].map(([who, n]) => data.profiles[who].name + " " + n).join(", ") + ")");
      col.title = col.getAttribute("aria-label");
    }
    slot.append(bar);
    const tick = day === 1 || day === lastDay || (day % 5 === 0 && lastDay - day >= 3);
    col.append(slot, element("small", "", tick ? String(day) : ""));
    col.onclick = () => {
      selectedDay = day;
      renderMonth();
      plot.querySelector('[data-day="' + day + '"]').focus({preventScroll:true});
    };
    plot.append(col);
    if (!future) {
      const opt = element("option", "", dateLabel);
      opt.value = String(day); opt.selected = day === selectedDay; picker.append(opt);
    }
  }
  const entries = days[selectedDay - 1].entries;
  byId("detail-summary").textContent = entries.length ? "Tasks completed: " + entries.length : "No tasks recorded for this day.";
  const list = byId("detail-list");
  list.replaceChildren();
  for (const entry of entries) {
    const li = element("li");
    if (familyScope) {
      const swatch = element("span", "swatch");
      swatch.style.background = personColours[entry.who % personColours.length];
      li.append(swatch, entry.name + " · ");
    }
    li.append(iconFor(entry.title) + " " + entry.title);
    list.append(li);
  }
  const key = byId("family-key");
  key.hidden = !familyScope;
  key.replaceChildren();
  if (familyScope) data.profiles.forEach((person, i) => {
    const swatch = element("i");
    swatch.style.background = personColours[i % personColours.length];
    const tag = element("span"); tag.append(swatch, person.name); key.append(tag);
  });
  // Mood and calm-corner minutes for the chosen day.
  const dayKey = localKey(days[selectedDay - 1].date);
  const extras = [];
  const feelings = profiles.filter(person => person.moods?.[dayKey]).map(person => (familyScope ? person.name + " " : "") + moodFace[person.moods[dayKey]] + " " + moodName[person.moods[dayKey]].toLowerCase());
  if (feelings.length) extras.push("Feeling: " + feelings.join(" · "));
  const calmMinutes = profiles.reduce((sum, person) => sum + (Number(person.calm?.[dayKey]) || 0), 0);
  if (calmMinutes) extras.push("Calm corner: " + calmMinutes + " min");
  byId("detail-extra").textContent = extras.join("   ·   ");
  renderMoodSummary(profiles, days.map(d => localKey(d.date)));
  renderHeatmap(profiles);
  renderBadges(p);
  renderRecords(p);
  renderAlbum(p);
  byId("diary").textContent = familyScope ? "" : diaryFor(p, dayKey);
}
function renderMoodSummary(profiles, keys) {
  const box = byId("mood-summary");
  box.replaceChildren();
  const tally = new Map();
  for (const person of profiles) for (const key of keys) { const mood = person.moods?.[key]; if (mood) tally.set(mood, (tally.get(mood) || 0) + 1); }
  if (!tally.size) { box.append(element("p", "muted", "No check-ins yet this month. Tap a face on the Day screen.")); return; }
  for (const [id, face, label] of moods) {
    if (!tally.get(id)) continue;
    const stat = element("span", "mood-stat");
    const icon = element("span", "face", face);
    icon.setAttribute("aria-hidden", "true");
    stat.append(icon, label + " × " + tally.get(id));
    box.append(stat);
  }
}
// A year at a glance, one square per day, like a garden of good habits.
function renderHeatmap(profiles) {
  const map = byId("heatmap");
  map.replaceChildren();
  const today = todayKey();
  const end = dayFromKey(today);
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 364, 12);
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  const counts = [];
  for (let key = localKey(start); key <= today; key = shiftKey(key, 1)) {
    counts.push([key, profiles.reduce((sum, person) => sum + Object.keys(person.days[key] || {}).length, 0)]);
  }
  const top = Math.max(1, ...counts.map(([, n]) => n));
  let total = 0, active = 0;
  for (const [key, n] of counts) {
    total += n; if (n) active++;
    const cell = element("span", "heat" + (key === today ? " today" : ""));
    cell.dataset.level = n ? String(Math.min(4, Math.ceil(4 * n / top))) : "0";
    cell.title = dayFormat.format(dayFromKey(key)) + ": " + plural(n, "task");
    cell.onclick = () => { const date = dayFromKey(key); month = firstOfMonth(date); selectedDay = date.getDate(); renderMonth(); byId("chart-month").scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "center" }); };
    map.append(cell);
  }
  byId("year-summary").textContent = plural(total, "task") + " on " + plural(active, "day");
  map.setAttribute("aria-label", "Last 12 months: " + plural(total, "task") + " completed on " + plural(active, "day") + ".");
}
function changeMonth(offset) {
  const next = new Date(month.getFullYear(), month.getMonth() + offset, 1, 12);
  if (next > firstOfMonth(familyNow())) return;
  month = next; selectedDay = null; renderMonth();
}
byId("prev-month").onclick = () => changeMonth(-1);
byId("next-month").onclick = () => changeMonth(1);
byId("plot").addEventListener("keydown", e => {
  const col = e.target.closest(".day-col");
  if (!col) return;
  const cols = [...byId("plot").querySelectorAll(".day-col:not(:disabled)")];
  const at = cols.indexOf(col);
  const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: cols.length - 1 }[e.key];
  if (next === undefined || !cols[next]) return;
  e.preventDefault();
  cols[next].click();
});
byId("detail-day").onchange = e => { selectedDay = Number(e.currentTarget.value); renderMonth(); };
byId("scope-person").onclick = () => { familyScope = false; renderMonth(); };
byId("scope-family").onclick = () => { familyScope = true; renderMonth(); };
