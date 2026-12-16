/* ---------- Personal bests, the sticker album and the kitten's diary ---------- */
const sumOf = (record, pick = value => value) => Object.values(record || {}).reduce((sum, value) => sum + (Number(pick(value)) || 0), 0);
function renderRecords(p) {
  byId("records-heading").textContent = p.name + "’s personal bests";
  let bestDay = "", bestCount = 0;
  for (const [key, marks] of Object.entries(p.days)) {
    const count = Object.keys(marks).length;
    if (count > bestCount || (count === bestCount && key > bestDay)) { bestCount = count; bestDay = key; }
  }
  const rows = [
    ["🔥", "Longest streak", plural(bestStreakOf(p), "day")],
    ["🏅", "Most tasks in one day", bestCount ? bestCount + " · " + shortDayFormat.format(dayFromKey(bestDay)) : "Not yet"],
    ["✅", "Tasks done", String(totalHearts(p))],
    ["🪙", "Coins earned", String(Object.keys(p.wallet.earnedDays).length)],
    ["⏱️", "Focus mode tasks", String(sumOf(p.focusLog, entry => entry.tasks))],
    ["🌙", "Calm minutes", String(sumOf(p.calm))],
    ["⭐", "Stickers found", Object.keys(p.stickers || {}).length + " of " + stickerList.length]
  ];
  const box = byId("records");
  box.replaceChildren();
  for (const [icon, label, value] of rows) {
    const item = element("div", "record"), symbol = element("span", "record-icon", icon), words = element("span");
    symbol.setAttribute("aria-hidden", "true");
    words.append(element("strong", "", value), element("small", "", label));
    item.append(symbol, words);
    box.append(item);
  }
}
function renderAlbum(p) {
  const owned = p.stickers || {};
  byId("album-heading").textContent = p.name + "’s sticker album";
  byId("album-summary").textContent = Object.keys(owned).length + " of " + stickerList.length + " found";
  const box = byId("album");
  box.replaceChildren();
  for (const [id, emoji, name] of stickerList) {
    const got = !!owned[id];
    const slot = element("span", "sticker" + (got ? "" : " missing"), got ? emoji : "?");
    slot.setAttribute("role", "img");
    slot.setAttribute("aria-label", got ? name + " sticker" : "Sticker still to find");
    slot.title = got ? name + " · found " + dayFormat.format(dayFromKey(owned[id])) : "Still to find: earn coins and finish sparkle quests";
    box.append(slot);
  }
}
const joinWords = list => (list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1]);
// The kitten writes a little diary entry about each day, from what the family did.
function diaryFor(p, key) {
  const marks = Object.values(p.days[key] || {});
  const mood = p.moods?.[key], focusLog = p.focusLog?.[key], calm = Number(p.calm?.[key]) || 0;
  const found = Object.entries(p.stickers || {}).filter(([, day]) => day === key).map(([id]) => stickerById[id]).filter(Boolean);
  if (!marks.length && !mood && !calm && !focusLog?.tasks) return "";
  const lines = ["Dear diary,"];
  if (marks.length) {
    const named = marks.slice(0, 3).map(title => "“" + title + "”");
    if (marks.length > 3) named.push(plural(marks.length - 3, "more thing"));
    lines.push("today " + p.name + " finished " + joinWords(named) + ".");
  } else lines.push("today was a quiet day.");
  if (mood) lines.push(p.name + " felt " + moodName[mood].toLowerCase() + " " + moodFace[mood] + ".");
  if (focusLog?.tasks) lines.push("We did " + plural(focusLog.tasks, "task") + " together in focus mode" + (focusLog.beaten ? " and beat the clock " + focusLog.beaten + "×!" : "."));
  if (calm) lines.push("We relaxed in the calm corner for " + plural(calm, "minute") + ".");
  if (Object.hasOwn(p.wallet.earnedDays, key)) lines.push(p.name + " earned a coin!");
  if (found.length) lines.push("We found " + joinWords(found.map(s => "the " + s.name.toLowerCase() + " sticker " + s.emoji)) + ".");
  lines.push(petWord(p, "sound") + ", " + p.pet + " 🐾");
  return lines.join(" ");
}
