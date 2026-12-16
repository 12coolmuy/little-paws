/* ---------- Visits, streaks and birthdays ---------- */
const welcomeBack = new Map(); // profile id -> last date seen before a missed day (this session only)
const welcomeDismissed = new Set();
const celebrated = new Set();
function yesterdayKey() {
  const now = familyNow();
  return localKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12));
}
function lastSeenDay(profile) {
  if (typeof profile.lastSeen === "string") return profile.lastSeen;
  // Older saves did not record visits, so use the latest day with a checkmark.
  const marked = Object.keys(profile.days).filter(key => Object.keys(profile.days[key]).length).sort();
  return marked[marked.length - 1] || "";
}
function noteVisit(profile) {
  const today = todayKey();
  if (profile.lastSeen === today) return;
  const seen = lastSeenDay(profile);
  if (seen && seen < yesterdayKey() && !welcomeDismissed.has(profile.id)) welcomeBack.set(profile.id, seen);
  const id = profile.id;
  profile.lastSeen = today;
  changeFamily(db => {
    const owner = db.profiles.find(p => p.id === id);
    if (owner) owner.lastSeen = today;
  });
}
function renderWelcome(p) {
  const seen = welcomeBack.get(p.id);
  const box = byId("welcome-back");
  box.hidden = !seen || welcomeDismissed.has(p.id);
  if (box.hidden) return;
  const [y, m, d] = seen.split("-").map(Number);
  byId("welcome-back-text").textContent = "Welcome back, " + p.name + "! " + p.pet + " missed you. Last visit: "
    + dayFormat.format(new Date(y, m - 1, d, 12)) + ". Earlier checkmarks are safe in the chart.";
}
byId("welcome-back-close").onclick = () => {
  welcomeDismissed.add(activeId); welcomeBack.delete(activeId); render(); byId("task-add").focus({preventScroll:true});
};
// Days with nothing scheduled (say, a weekend with only school-day tasks) don't break a streak.
function streakOf(profile) {
  const earned = profile.wallet.earnedDays;
  const first = Object.keys(earned).sort()[0];
  if (!first) return 0;
  let key = todayKey(), count = 0;
  if (!Object.hasOwn(earned, key)) key = shiftKey(key, -1);
  while (key >= first) {
    if (Object.hasOwn(earned, key)) count++;
    else if (tasksDue(profile, key).length) break;
    key = shiftKey(key, -1);
  }
  return count;
}
function bestStreakOf(profile) {
  const earned = profile.wallet.earnedDays;
  const first = Object.keys(earned).sort()[0];
  if (!first) return 0;
  const end = todayKey();
  let best = 0, run = 0;
  for (let key = first; key <= end; key = shiftKey(key, 1)) {
    if (Object.hasOwn(earned, key)) best = Math.max(best, ++run);
    else if (key !== end && tasksDue(profile, key).length) run = 0;
  }
  return best;
}
const badgeList = [
  { id: "first-task", name: "First paw", text: "Complete your first task", icon: "♥", tier: "", test: s => s.tasks >= 1 },
  { id: "first-coin", name: "Shiny coin", text: "Finish every task in a day", icon: "●", tier: "gold", test: s => s.coins >= 1 },
  { id: "streak-3", name: "On a roll", text: "Reach a 3-day streak", icon: "3", tier: "", test: s => s.best >= 3 },
  { id: "weekend", name: "Weekend hero", text: "Earn a coin on a weekend", icon: "☀", tier: "", test: s => s.weekend },
  { id: "dressed", name: "Dressed up", text: "Wear three things from the shop at once", icon: "♛", tier: "purple", test: s => s.outfit >= 3 },
  { id: "feelings", name: "Feelings friend", text: "Share how you feel on 5 days", icon: "☺", tier: "green", test: s => s.moodDays >= 5 },
  { id: "calm", name: "Calm cat", text: "Spend time in the calm corner on 3 days", icon: "☾", tier: "green", test: s => s.calmDays >= 3 },
  { id: "treat", name: "Treat yourself", text: "Swap coins for a real reward", icon: "✦", tier: "purple", test: s => s.redeemed >= 1 },
  { id: "team", name: "Team player", text: "Send 3 high-fives to your family", icon: "✋", tier: "green", test: s => s.highFives >= 3 },
  { id: "focus-5", name: "Focus champ", text: "Finish 5 tasks in focus mode (unlocks the Thinking cap)", icon: "◎", tier: "gold", test: s => s.focusTasks >= 5 },
  { id: "beat-5", name: "Beat the clock", text: "Finish 5 tasks before the focus timer runs out", icon: "⚡", tier: "purple", test: s => s.beaten >= 5 },
  { id: "move-5", name: "Wiggle champ", text: "Do 5 wiggle breaks", icon: "✱", tier: "green", test: s => s.breaks >= 5 },
  { id: "quests-5", name: "Quest hero", text: "Finish 5 sparkle quests", icon: "✨", tier: "purple", test: s => s.quests >= 5 },
  { id: "stickers-15", name: "Sticker star", text: "Find 15 stickers for your album", icon: "✪", tier: "gold", test: s => s.stickers >= 15 },
  { id: "set-1", name: "Set collector", text: "Finish a mystery box set", icon: "❖", tier: "purple", test: s => s.sets >= 1 },
  { id: "boxes-5", name: "Treasure hunter", text: "Find 5 mystery box exclusives", icon: "✦", tier: "gold", test: s => s.exclusives >= 5 },
  { id: "room-5", name: "Cosy home", text: "Collect 5 things for your pet’s room", icon: "⌂", tier: "purple", test: s => s.roomThings >= 5 },
  { id: "tasks-25", name: "Busy paws", text: "Complete 25 tasks", icon: "25", tier: "silver", test: s => s.tasks >= 25 },
  { id: "level-5", name: "Growing up", text: "Help your pet reach level 5", icon: "5", tier: "silver", test: s => s.level >= 5 },
  { id: "streak-7", name: "Week of wonders", text: "Reach a 7-day streak (unlocks the Golden trophy)", icon: "7", tier: "gold", test: s => s.best >= 7 },
  { id: "perfect-week", name: "Perfect week", text: "Earn a coin every day from Monday to Sunday", icon: "★", tier: "gold", test: s => s.perfectWeek },
  { id: "fashion", name: "Fashionista", text: "Own 5 things from the shop", icon: "✿", tier: "purple", test: s => s.owned >= 5 },
  { id: "tasks-100", name: "Task champion", text: "Complete 100 tasks", icon: "100", tier: "gold", test: s => s.tasks >= 100 },
  { id: "collector", name: "Collector", text: "Own 15 things from the shop", icon: "15", tier: "gold", test: s => s.owned >= 15 },
  { id: "level-10", name: "Legendary pet", text: "Help your pet reach level 10", icon: "10", tier: "gold", test: s => s.level >= 10 }
];
function profileStats(profile) {
  const earned = Object.keys(profile.wallet.earnedDays);
  const earnedSet = new Set(earned);
  return {
    tasks: totalHearts(profile), coins: earned.length, best: bestStreakOf(profile), level: levelOf(profile),
    owned: Object.keys(profile.wallet.purchases).filter(id => shopItems[id]).length,
    outfit: Object.values(profile.wallet.wearing).filter(id => shopItems[id]).length,
    moodDays: Object.keys(profile.moods || {}).length, calmDays: Object.keys(profile.calm || {}).length,
    redeemed: Object.keys(profile.wallet.redeemed || {}).length, highFives: Number(profile.highFivesSent) || 0,
    focusTasks: Object.values(profile.focusLog || {}).reduce((sum, entry) => sum + (Number(entry.tasks) || 0), 0),
    beaten: Object.values(profile.focusLog || {}).reduce((sum, entry) => sum + (Number(entry.beaten) || 0), 0),
    breaks: Object.values(profile.breaks || {}).reduce((sum, count) => sum + (Number(count) || 0), 0),
    stickers: Object.keys(profile.stickers || {}).length, quests: Object.keys(profile.quests || {}).length,
    roomThings: Object.keys(profile.wallet?.purchases || {}).filter(id => decorItems[id] || roomItems[id]).length,
    exclusives: exclusiveThings().filter(thing => Object.hasOwn(profile.wallet?.purchases || {}, thing.id)).length,
    sets: boxSets.filter(set => set.items.every(id => Object.hasOwn(profile.wallet?.purchases || {}, id))).length,
    weekend: earned.some(key => [0, 6].includes(weekdayOf(key))),
    perfectWeek: earned.some(key => weekdayOf(key) === 1 && [1, 2, 3, 4, 5, 6].every(n => earnedSet.has(shiftKey(key, n))))
  };
}
function earnedBadges(profile) {
  const stats = profileStats(profile);
  return new Set(badgeList.filter(badge => badge.test(stats)).map(badge => badge.id));
}
function announceBadges(before, after, from) {
  const fresh = badgeList.filter(badge => after.has(badge.id) && !before.has(badge.id));
  for (const badge of fresh) toast("New badge: " + badge.name + "! " + badge.text + ".");
  if (fresh.length) { setTimeout(() => playSound("level"), 300); confettiBurst(from, 50); }
}
function isBirthday(profile, date = familyNow()) {
  if (typeof profile.birthday !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(profile.birthday)) return false;
  let monthDay = profile.birthday.slice(5);
  const leapYear = new Date(date.getFullYear(), 1, 29).getDate() === 29;
  if (monthDay === "02-29" && !leapYear) monthDay = "02-28";
  return monthDay === localKey(date).slice(5);
}
