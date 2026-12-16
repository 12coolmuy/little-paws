/* ---------- Day extras: sparkle quest, savings goal, countdowns, week in review, tricks and photos ---------- */
const questClaims = new Set();
function renderQuest(p) {
  const day = todayKey(), quest = questFor(p, day), claimed = !!p.quests?.[day], complete = quest[2](p, day);
  const line = byId("quest-line");
  const star = element("span", "quest-star", claimed ? "🌟" : "✨");
  star.setAttribute("aria-hidden", "true");
  line.replaceChildren(star, element("span", "", "Sparkle quest: " + quest[1]), element("strong", "quest-state", claimed ? "Done! Sticker found" : complete ? "Done!" : ""));
  line.classList.toggle("done", claimed || complete);
  if (complete && !claimed && !questClaims.has(p.id + day) && !byId("who-dialog").open) claimQuest(p.id, day, quest[0]);
}
async function claimQuest(profileId, day, questId) {
  questClaims.add(profileId + day);
  try {
    const outcome = await changeFamily(db => {
      const owner = db.profiles.find(person => person.id === profileId);
      if (!owner || owner.quests?.[day]) return null; // Already rewarded, perhaps on another device.
      const before = earnedBadges(owner);
      if (!isRecord(owner.quests)) owner.quests = {};
      owner.quests[day] = questId;
      const sticker = awardSticker(owner, day, "quest");
      return { sticker, before, after: earnedBadges(owner) };
    });
    if (!outcome) return;
    render();
    const sticker = stickerById[outcome.sticker];
    toast("🌟 Sparkle quest done!" + (sticker ? " New sticker: " + sticker.emoji + " " + sticker.name + "." : ""));
    playSound("level");
    confettiBurst(byId("quest-line"), 60);
    announceBadges(outcome.before, outcome.after, byId("day-cat"));
  } finally { questClaims.delete(profileId + day); }
}
// A savings goal turns "I want it now" into a visible plan.
function goalTarget(p) {
  const [type, id] = String(p.goal || "").split(":");
  if (type === "item" && shopItems[id]) return { name: shopItems[id].name, price: shopItems[id].price, owned: ownsItem(p, id), view: "shop" };
  if (type === "item" && (decorItems[id] || roomItems[id])) {
    const item = decorItems[id] || roomItems[id];
    return { name: item.name, price: item.price, owned: ownsRoomThing(p, id), view: "room" };
  }
  const reward = type === "reward" && (Array.isArray(data.rewards) ? data.rewards : []).find(r => r.id === id);
  return reward ? { name: reward.title, price: reward.price, owned: false, view: "rewards" } : null;
}
function renderGoal(p) {
  const box = byId("goal-line"), goal = goalTarget(p);
  box.hidden = !goal || goal.owned;
  if (box.hidden) return;
  const coins = Math.max(0, balance(p)), ready = coins >= goal.price;
  const bar = element("span", "save-bar goal-bar"), fill = element("i");
  fill.style.width = Math.min(100, 100 * coins / goal.price) + "%";
  bar.append(fill);
  box.replaceChildren(element("span", "goal-text", ready ? "🎉 You have enough coins for " + goal.name + "!" : "🎯 Saving for " + goal.name + ": " + coins + " of " + goal.price + " coins"), bar);
  if (ready) {
    const go = button("secondary small", goal.view === "shop" ? "Go to the shop" : goal.view === "room" ? "Decorate the room" : "Go to rewards");
    go.onclick = () => (goal.view === "room" ? openDesigner(p.id) : switchView(goal.view));
    box.append(go);
  }
}
async function toggleGoal(profileId, goal) {
  await changeFamily(db => {
    const owner = db.profiles.find(person => person.id === profileId);
    if (!owner) return;
    if (owner.goal === goal) delete owner.goal; else owner.goal = goal;
  });
  render();
}
// Countdowns: family events plus everyone's next birthday.
function nextBirthday(birthday, today) {
  const [, month, day] = birthday.split("-");
  for (const year of [Number(today.slice(0, 4)), Number(today.slice(0, 4)) + 1]) {
    const leap = new Date(year, 1, 29).getDate() === 29;
    const key = year + "-" + (month + "-" + day === "02-29" && !leap ? "02-28" : month + "-" + day);
    if (key >= today) return key;
  }
  return "";
}
function upcomingEvents(limit = 3) {
  const today = todayKey(), start = dayFromKey(today);
  const list = (Array.isArray(data.events) ? data.events : []).filter(event => event.date >= today).map(event => ({ ...event, emoji: event.emoji || "📅" }));
  for (const p of data.profiles) {
    if (typeof p.birthday === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.birthday)) list.push({ title: p.name + "’s birthday", emoji: "🎂", date: nextBirthday(p.birthday, today) });
  }
  return list.map(event => ({ ...event, days: Math.round((dayFromKey(event.date) - start) / 86400000) }))
    .filter(event => event.days >= 0 && event.days <= 120).sort((a, b) => a.days - b.days).slice(0, limit);
}
function renderCountdowns() {
  const box = byId("countdowns");
  box.replaceChildren();
  for (const event of upcomingEvents()) {
    const when = event.days === 0 ? "is today!" : event.days === 1 ? "is tomorrow!" : "in " + event.days + " days";
    box.append(element("span", "chip countdown", event.emoji + " " + event.title + " " + when));
  }
}
// At the start of each week, a friendly look back at the last one.
function renderWeekReview(p) {
  const box = byId("week-review"), weekday = (familyNow().getDay() + 6) % 7;
  const thisMonday = shiftKey(todayKey(), -weekday), lastMonday = shiftKey(thisMonday, -7);
  const keys = Array.from({ length: 7 }, (_, i) => shiftKey(lastMonday, i));
  const count = key => Object.keys(p.days[key] || {}).length;
  const tasks = keys.reduce((sum, key) => sum + count(key), 0);
  box.hidden = weekday > 2 || !tasks || settings.reviewSeen?.[p.id] === thisMonday;
  if (box.hidden) return;
  const best = keys.reduce((a, b) => (count(b) > count(a) ? b : a));
  const tally = {};
  for (const key of keys) { const mood = p.moods?.[key]; if (mood) tally[mood] = (tally[mood] || 0) + 1; }
  const topMood = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0];
  const focusTasks = keys.reduce((sum, key) => sum + (p.focusLog?.[key]?.tasks || 0), 0);
  const stickers = Object.values(p.stickers || {}).filter(day => keys.includes(day)).length;
  const parts = [plural(tasks, "task"), plural(keys.filter(key => Object.hasOwn(p.wallet.earnedDays, key)).length, "coin"), "best day " + weekdayFormat.format(dayFromKey(best))];
  if (focusTasks) parts.push(focusTasks + " in focus mode");
  if (stickers) parts.push(plural(stickers, "new sticker"));
  if (topMood) parts.push("mostly " + moodFace[topMood]);
  const close = button("close", "×");
  close.setAttribute("aria-label", "Dismiss last week’s summary");
  close.onclick = () => { settings.reviewSeen = { ...(settings.reviewSeen || {}), [p.id]: thisMonday }; saveSettings(); render(); };
  box.replaceChildren(element("span", "", "🗓️ Last week: " + parts.join(" · ")), close);
}
// Tricks unlock as the kitten levels up.
const unlockedTricks = p => trickList.filter(([, level]) => levelOf(p) >= level);
function sayPet(message, ms = 2600) {
  resetPet();
  petReaction = message;
  reactionTimer = setTimeout(() => { resetPet(); if (view === "day" && activeProfile()) renderPet(activeProfile()); }, ms);
}
byId("trick-button").onclick = () => {
  const p = activeProfile(), tricks = unlockedTricks(p);
  if (!tricks.length) { toast("Tricks unlock at level " + trickList[0][1] + ". Keep going!"); return; }
  const scene = scenes.get(byId("day-cat"));
  const index = ((scene?.trickIndex ?? -1) + 1) % tricks.length;
  const [id, , action] = tricks[index];
  if (scene) { Object.assign(scene, { trick: id, trickAt: performance.now(), trickIndex: index, happyUntil: performance.now() + 1800 }); emit(scene, "sparkle", 10); }
  sayPet(p.pet + " " + action + "! ✨");
  playSound("play");
  renderPet(p);
};
// A framed photo of the kitten to keep or share.
byId("photo-button").onclick = () => {
  const p = activeProfile(), source = byId("day-cat");
  const scale = 5, pad = 28, width = 192 * scale + pad * 2, height = 108 * scale + pad * 2 + 74;
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fffdf6"; ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, pad, pad, 192 * scale, 108 * scale);
  ctx.textAlign = "center";
  ctx.fillStyle = "#332832"; ctx.font = "800 34px Nunito, 'Trebuchet MS', sans-serif";
  ctx.fillText(p.pet + " · Level " + levelOf(p), width / 2, 108 * scale + pad + 50);
  ctx.fillStyle = "#6b5e66"; ctx.font = "22px Nunito, 'Trebuchet MS', sans-serif";
  ctx.fillText(p.name + "’s " + petWord(p, "noun") + " · " + dayFormat.format(familyNow()) + " · Little Paws", width / 2, 108 * scale + pad + 84);
  canvas.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob), link = element("a");
    link.href = url;
    link.download = (p.pet.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "pet") + "-" + todayKey() + ".png";
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast("📸 Photo saved to your downloads!");
    playSound("check");
  }, "image/png");
};
