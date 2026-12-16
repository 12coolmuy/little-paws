/* ---------- Day ---------- */
const petLines = [
  "{sound}! {pet} leans into your hand.", "{pet} rolls over for a belly rub.",
  "{pet} gives you a slow blink. That means “I love you”.", "{pet} bumps your hand with a happy head.",
  "{pet} does a happy wiggle.", "{pet} {purrs}."
];
const playLines = ["{pet} chases the yarn ball!", "Pounce! {pet} caught the yarn.", "{pet} bats the yarn across the rug."];
let lastLine = -1;
function pickLine(lines, p) {
  let i = Math.floor(Math.random() * lines.length);
  if (i === lastLine) i = (i + 1) % lines.length;
  lastLine = i;
  return petText(lines[i], p);
}
function idleMessage(p, count) {
  if (welcomeBack.has(p.id) && !welcomeDismissed.has(p.id)) return p.pet + " is so happy to see you again!";
  const env = currentEnv;
  if (env.night) return "Shh… " + p.pet + " is dreaming about " + petWord(p, "dream") + ".";
  if (count) return p.pet + " is " + petWord(p, "purring") + " with pride.";
  if (env.part === "dawn") return p.pet + " is stretching after a long sleep.";
  if (env.part === "evening") return p.pet + " is watching the sunset.";
  if (env.hour >= 12) return p.pet + " is napping in the sun.";
  return p.pet + " is watching " + { winter: "the snowflakes", spring: "the blossom petals", summer: "the birds", autumn: "the falling leaves" }[env.season] + ".";
}
function resetPet() { petReaction = ""; clearTimeout(reactionTimer); }
function reactPet(message, effect = "pet") {
  resetPet(); petReaction = message;
  const scene = scenes.get(byId("day-cat"));
  const now = performance.now();
  if (scene) {
    if (effect === "pet") {
      scene.purrUntil = now + 1900; emit(scene, "heart", 4);
      if (Math.random() < .35) { scene.meowUntil = now + 550; playSound("meow"); } else playSound("purr");
    } else if (effect === "play") {
      scene.playAt = now; scene.pounced = false; playSound("play");
    } else {
      scene.happyUntil = now + 2400; scene.hopAt = now;
      emit(scene, "heart", effect === "heart" ? 3 : 5);
      if (effect === "coin") { emit(scene, "coin"); emit(scene, "sparkle", 8); }
      if (effect === "level") emit(scene, "sparkle", 14);
    }
  }
  reactionTimer = setTimeout(() => { resetPet(); if (view === "day" && activeProfile()) renderPet(activeProfile()); }, effect === "play" ? PLAY_MS + 400 : 2600);
}
const currentPart = () => { const hour = familyNow().getHours(); return hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"; };
function renderClock(p) {
  const now = familyNow();
  const hour = now.getHours();
  byId("greeting").textContent = hour < 5 ? "Still awake, " + p.name + "?"
    : (hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : hour < 22 ? "Good evening" : "Good night") + ", " + p.name;
  byId("today-label").textContent = capitalize(todayFormat.format(now)) + " · " + timeFormat.format(now);
  byId("season-text").textContent = currentEnv.label;
  byId("season-chip").dataset.season = currentEnv.season;
  if (!petReaction) byId("pet-message").textContent = idleMessage(p, Object.keys(p.days[todayKey()] || {}).length);
}
function renderPet(p) {
  if (!p) return;
  const total = totalHearts(p);
  const level = 1 + Math.floor(total / HEARTS_PER_LEVEL);
  const part = total % HEARTS_PER_LEVEL;
  const count = Object.keys(p.days[todayKey()] || {}).length;
  byId("day-pet-name").textContent = p.pet;
  byId("pet-level").textContent = "Level " + level;
  byId("pet-message").textContent = petReaction || idleMessage(p, count);
  byId("heart-meter").replaceChildren();
  for (let i = 0; i < HEARTS_PER_LEVEL; i++) {
    byId("heart-meter").append(element("span", i < part ? "" : "heart-off", i < part ? "♥" : "♡"));
  }
  byId("heart-count").textContent = part + " of 5 hearts to the next level";
  const next = roomUnlocks.find(([lv]) => lv > level);
  byId("next-unlock").textContent = next ? "Level " + next[0] + " unlocks " + next[1] + "." : "Every room treasure is unlocked!";
  byId("day-coins").textContent = coinsText(balance(p));
  byId("pet-button-label").textContent = "Pet your " + petWord(p, "noun");
  byId("trick-button").textContent = unlockedTricks(p).length ? "✨ Tricks" : "✨ Tricks (level " + trickList[0][1] + ")";
  setScene(byId("day-cat"), { room: p.room || {}, coat: p.coat, species: p.species, aura: activeAura(p), eyeColour: p.eyes, level, wearing: p.wallet.wearing, blush: count > 0, canSleep: true,
    napping: false, birthday: isBirthday(p), label: outfitLabel(p) });
}
const repeatTags = { once: "Today only", weekdays: "School days", weekends: "Weekends" };
// A friendly picture for each task, chosen from words in its name.
const taskIcons = [
  [/\bdog|\bpupp/i, "🐶"], [/fish/i, "🐟"], [/\bcat\b|kitten/i, "🐱"], [/teeth|tooth/i, "🦷"],
  [/medicine|medication|\bpills?\b|vitamin/i, "💊"], [/\bdrink|water bottle|hydrat/i, "💧"], [/\bbag\b|backpack|pack my/i, "🎒"], [/get dressed|\bdress(ed)?\b|clothes|uniform/i, "👕"],
  [/homework|school|study|writ|math|spelling|lesson/i, "✏️"], [/\bread|book|story/i, "📖"],
  [/water|plant|garden|flower/i, "🌱"], [/music|piano|guitar|violin|practi|\bsing/i, "🎵"],
  [/draw|paint|\bart\b|colou?r/i, "🎨"], [/dish|kitchen|cook|table|lunch|dinner|breakfast|bak/i, "🍽️"],
  [/bath|shower|wash/i, "🛁"], [/fruit|vegetable|\beat\b|apple/i, "🍎"], [/laundry|clothes|dress|sock/i, "👕"],
  [/trash|rubbish|\bbin\b|recycl/i, "🗑️"], [/toy|tidy|clean|room|vacuum|sweep/i, "🧸"], [/\bbed|sleep|\bnap/i, "🛏️"],
  [/walk|\brun|bike|cycl|sport|exercise|football|soccer|swim|jog|outside/i, "👟"], [/feed|\bpet/i, "🥣"],
  [/hug|thank|kind|help/i, "💛"], [/call|grandma|grandpa|granny/i, "☎️"]
];
const iconFor = title => (taskIcons.find(([pattern]) => pattern.test(title)) || [null, "🐾"])[1];
// A task can have its own picture, which helps children who can't read yet.
const taskIcon = task => task.icon || iconFor(task.title);
const taskPictures = ["🦷", "🧸", "📖", "✏️", "🎒", "🛏️", "🛁", "👕", "🍽️", "🌱", "🐟", "🐶", "🎵", "🎨", "👟", "💊", "💧", "🧹", "🍎", "🥣", "🐾", "⭐"];
function taskRow(p, task, logged, day, popId, nextId) {
  const checked = Object.hasOwn(logged, task.id);
  const li = element("li", (checked ? "done" : "") + (task.id === popId ? " pop" : "") + (task.id === nextId ? " next-up" : ""));
  const label = element("label");
  const input = element("input", "check-input");
  input.type = "checkbox"; input.checked = checked; input.id = "check-" + task.id;
  const words = element("span", "task-text");
  words.append(element("span", "task-title", task.title));
  if (task.historical) words.append(element("small", "muted", " · archived"));
  else {
    if (task.id === nextId) words.append(element("span", "task-tag next-tag", "Next"));
    if (repeatTags[task.repeat]) words.append(element("span", "task-tag", repeatTags[task.repeat]));
    if (task.minutes) words.append(element("span", "task-tag time", "⏱ " + task.minutes + " min"));
    if (task.steps?.length) words.append(element("span", "task-tag steps", stepsDoneFor(p, day, task.id).length + "/" + task.steps.length + " steps"));
    if (task.verify) words.append(element("span", "task-tag check", p.verified?.[day]?.[task.id] ? "✓ Checked" : "👀 Grown-up checks"));
    if (task.then) { const treat = element("span", "task-tag then", "🎁 Then"); treat.title = "Then: " + task.then; words.append(treat); }
  }
  const icon = element("span", "task-icon", taskIcon(task));
  icon.setAttribute("aria-hidden", "true");
  label.append(input, element("span", "box"), icon, words); li.append(label);
  input.onchange = () => toggleTask(p.id, task, input.checked, day);
  if (!task.historical) {
    if (!checked) {
      const play = button("remove focus-play", "▶");
      play.setAttribute("aria-label", "Focus on “" + task.title + "”"); play.title = "Focus on this task";
      play.onclick = () => openFocus(p.id, task.id);
      li.append(play);
    }
    const edit = button("remove edit-task", "✎");
    edit.setAttribute("aria-label", "Edit task “" + task.title + "”"); edit.title = "Edit task";
    edit.onclick = () => openTaskDialog(p.id, task);
    const remove = button("remove", "×");
    remove.setAttribute("aria-label", "Remove task “" + task.title + "”"); remove.title = "Remove task";
    remove.onclick = () => {
      taskToArchive = { profileId: p.id, taskId: task.id };
      byId("archive-title").textContent = "Remove “" + task.title + "”?";
      byId("archive-dialog").showModal();
    };
    li.append(edit, remove);
  }
  return li;
}
function renderTasks(p, popId) {
  const day = todayKey();
  const logged = p.days[day] || {};
  const tasks = tasksDue(p, day);
  const earnedToday = Object.hasOwn(p.wallet.earnedDays, day);
  byId("reward-note").className = "reward-note" + (earnedToday ? " earned" : "");
  byId("reward-text").textContent = earnedToday ? "You earned today’s coin!" :
    (tasks.length ? "Finish all of today’s tasks to earn a coin." : "Add a task, then finish it to earn a coin.");
  const visibleIds = new Set(tasks.map(t => t.id));
  for (const [id, title] of Object.entries(logged)) {
    if (!visibleIds.has(id)) tasks.push({ id, title, historical: true });
  }
  const list = byId("task-list");
  list.replaceChildren();
  const count = Object.keys(logged).length;
  byId("done-label").textContent = count + " of " + tasks.length;
  byId("task-progress").style.width = (tasks.length ? 100 * count / tasks.length : 0) + "%";
  byId("tasks-empty").hidden = tasks.length > 0;
  // Routines: tasks are grouped into morning, afternoon and evening, and the current part of the day is marked.
  const partOf = task => (!task.historical && partsOfDay[task.when] ? task.when : "any");
  const groups = ["morning", "afternoon", "evening", "any"].map(part => [part, tasks.filter(task => partOf(task) === part)]).filter(([, items]) => items.length);
  const grouped = groups.length > 1 || (groups[0] && groups[0][0] !== "any");
  const now = currentPart();
  // "Next" marks the first unfinished task for this part of the day, so there's always one clear thing to do.
  const unfinished = groups.flatMap(([, items]) => items).filter(task => !task.historical && !Object.hasOwn(logged, task.id));
  const nextId = (unfinished.find(task => partOf(task) === now) || unfinished[0])?.id;
  byId("focus-start").disabled = !unfinished.length;
  for (const [part, items] of groups) {
    if (grouped) {
      const head = element("h3", "task-group-head", partsOfDay[part]);
      if (part === now) head.append(element("span", "now", "Now"));
      const done = items.filter(task => Object.hasOwn(logged, task.id)).length;
      head.append(element("span", "count", done + "/" + items.length));
      list.append(head);
    }
    const ul = element("ul", "task-ul");
    for (const task of items) ul.append(taskRow(p, task, logged, day, popId, nextId));
    list.append(ul);
  }
}
async function toggleTask(profileId, task, marked, day) {
  if (day !== todayKey()) { refreshDate(); return; }
  const outcome = await changeFamily(db => {
    const owner = db.profiles.find(person => person.id === profileId);
    if (!owner) return null;
    const result = { awarded: false, dailyCoin: false, levelBefore: levelOf(owner), badgesBefore: earnedBadges(owner) };
    const entries = owner.days[day] || {};
    if (marked && !Object.hasOwn(entries, task.id) && owner.tasks.some(t => t.id === task.id)) {
      entries[task.id] = task.title; result.awarded = true;
    } else if (!marked) delete entries[task.id];
    if (Object.keys(entries).length) owner.days[day] = entries;
    else delete owner.days[day];
    if (result.awarded) result.dailyCoin = awardDailyCoin(owner, day);
    if (result.dailyCoin) result.sticker = awardSticker(owner, day, "coin"); // Every coin day adds a sticker to the album.
    result.levelAfter = levelOf(owner);
    result.badgesAfter = earnedBadges(owner);
    return result;
  });
  if (!outcome) { render(); return; }
  if (activeId !== profileId || view !== "day") return;
  const { awarded, dailyCoin, levelBefore, levelAfter } = outcome;
  const pet = activeProfile().pet, sound = petWord(activeProfile(), "sound");
  const unlock = roomUnlocks.find(([lv]) => lv === levelAfter);
  if (dailyCoin) reactPet(sound + "! A heart and a coin!", "coin");
  else if (awarded && levelAfter > levelBefore) reactPet("Level up! " + pet + " is so proud of you.", "level");
  else if (awarded) reactPet(sound + "! +1 heart", "heart");
  else resetPet();
  render(awarded ? task.id : "");
  (byId("check-" + task.id) || byId("task-add")).focus({preventScroll:true});
  if (dailyCoin) {
    playSound("coin"); bump("day-wallet"); confettiBurst(byId("day-cat"));
    toast("+1 coin! Every task is done for today.");
    const sticker = stickerById[outcome.sticker];
    if (sticker) toast("New sticker for your album: " + sticker.emoji + " " + sticker.name + "!");
  }
  if (awarded && levelAfter > levelBefore) {
    setTimeout(() => playSound("level"), dailyCoin ? 450 : 0);
    if (!dailyCoin) confettiBurst(byId("day-cat"), 60);
    toast("Level " + levelAfter + "!" + (unlock ? " " + pet + " found " + unlock[1] + "." : ""));
  } else if (awarded && !dailyCoin) playSound("check");
  if (!marked) playSound("uncheck");
  announceBadges(outcome.badgesBefore, outcome.badgesAfter, byId("day-cat"));
}
function renderWeek(p) {
  const list = byId("week-strip");
  list.replaceChildren();
  const now = familyNow(), today = todayKey();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7, 12);
  let total = 0;
  for (let i = 0; i < 7; i++) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12);
    const key = localKey(date);
    const count = Object.keys(p.days[key] || {}).length;
    const coin = Object.hasOwn(p.wallet.earnedDays, key);
    const future = key > today;
    total += count;
    const li = element("li", key === today ? "today" : "");
    const day = button("week-day", "");
    day.disabled = future;
    day.append(element("span", "wd", weekdayFormat.format(date)), element("span", "dn", String(date.getDate())),
      element("span", "mark " + (future ? "later" : coin ? "coin-mark" : count ? "some" : "none"), !coin && count ? String(count) : ""));
    day.setAttribute("aria-label", todayFormat.format(date) + (future ? ", coming up" : ": " + plural(count, "task") + (coin ? ", coin earned" : "")));
    day.onclick = () => { month = firstOfMonth(date); selectedDay = date.getDate(); familyScope = false; switchView("month"); };
    li.append(day); list.append(li);
  }
  byId("week-summary").textContent = plural(total, "task") + " this week";
  // Everyone's checkmarks count toward one shared family goal.
  const weekKeys = Array.from({ length: 7 }, (_, i) => shiftKey(localKey(start), i));
  const goal = 14 * data.profiles.length;
  const together = data.profiles.reduce((sum, person) => sum + weekKeys.reduce((n, key) => n + Object.keys(person.days[key] || {}).length, 0), 0);
  const reached = together >= goal;
  byId("team-goal").classList.toggle("reached", reached);
  byId("team-text").textContent = reached ? "Goal reached! " + together + " tasks together" : together + " of " + goal + " tasks together";
  byId("team-fill").style.width = Math.min(100, 100 * together / goal) + "%";
  const weekId = weekKeys[0];
  if (teamSeen.week === weekId && teamSeen.count < goal && reached) {
    toast("Family goal reached! Every pet is throwing a party.");
    setTimeout(() => confettiBurst(byId("team-goal"), 120), 200);
  }
  teamSeen = { week: weekId, count: together };
}
let teamSeen = { week: "", count: 0 };
function renderCelebration(p) {
  const birthday = isBirthday(p);
  const text = birthday ? "Happy birthday, " + p.name + "! " + p.pet + " baked you a cake." : currentEnv.holiday;
  byId("celebration").hidden = !text;
  byId("celebration-text").textContent = text;
  const key = (birthday ? "birthday:" + p.id : "holiday") + ":" + todayKey();
  if (text && !celebrated.has(key)) { celebrated.add(key); setTimeout(() => confettiBurst(byId("day-cat"), 110), 500); }
}
function renderDay(p, popId) {
  noteVisit(p);
  renderClock(p);
  const streak = streakOf(p);
  byId("streak-text").textContent = streak ? streak + "-day streak" : "Finish today to start a streak";
  byId("streak-chip").classList.toggle("cold", !streak);
  renderCountdowns(); renderWeekReview(p);
  renderWelcome(p); renderCelebration(p); renderInbox(p); renderPet(p); renderQuest(p); renderGoal(p); renderTasks(p, popId); renderCheckin(p); renderWeek(p);
}
byId("pet-button").onclick = () => {
  const p = activeProfile();
  reactPet(currentEnv.night ? p.pet + " wakes up, yawns and " + petWord(p, "purrs") + " sleepily." : pickLine(petLines, p), "pet");
  renderPet(p);
};
byId("play-button").onclick = () => {
  const p = activeProfile();
  reactPet(pickLine(playLines, p), "play");
  renderPet(p);
};
byId("day-cat").addEventListener("click", () => byId("pet-button").click());
let editingTaskId = "";
function openTaskDialog(ownerId, task) {
  taskOwner = ownerId; editingTaskId = task?.id || "";
  byId("task-form").reset(); byId("task-name").setCustomValidity("");
  byId("task-heading").textContent = task ? "Edit task" : "New task";
  byId("task-submit").textContent = task ? "Save" : "Add";
  if (task) {
    byId("task-name").value = task.title;
    byId("task-form").elements.repeat.value = Object.hasOwn(repeatTags, task.repeat) || task.repeat === "daily" ? task.repeat : "once";
    byId("task-form").elements.when.value = partsOfDay[task.when] ? task.when : "any";
  }
  const pictures = byId("icon-choices");
  if (!pictures.children.length) {
    for (const choice of ["auto", ...taskPictures]) {
      const label = element("label", choice === "auto" ? "auto" : "");
      const input = element("input");
      input.type = "radio"; input.name = "icon"; input.value = choice;
      input.setAttribute("aria-label", choice === "auto" ? "Choose a picture automatically" : "Picture " + choice);
      label.append(input, element("span", "", choice === "auto" ? "Auto" : choice));
      pictures.append(label);
    }
  }
  byId("task-form").elements.icon.value = task?.icon && taskPictures.includes(task.icon) ? task.icon : "auto";
  byId("task-minutes").value = task?.minutes || "";
  byId("task-steps").value = (task?.steps || []).join("\n");
  byId("task-verify").checked = !!task?.verify;
  byId("task-then").value = task?.then || "";
  byId("task-more").open = !!(task && (task.icon || task.minutes || task.steps?.length || task.verify || task.then));
  byId("task-dialog").showModal(); byId("task-name").focus();
}
byId("task-add").onclick = () => openTaskDialog(activeId);
byId("task-name").oninput = e => e.target.setCustomValidity("");
byId("task-form").onsubmit = async e => {
  e.preventDefault();
  const title = validText(byId("task-name"));
  if (!title) return;
  const repeat = e.currentTarget.elements.repeat.value;
  const when = partsOfDay[e.currentTarget.elements.when.value] ? e.currentTarget.elements.when.value : "any";
  const ownerId = taskOwner, taskId = editingTaskId || newId(), day = todayKey(), editing = editingTaskId;
  const form = e.currentTarget;
  const picture = form.elements.icon?.value;
  const minutes = Math.round(Number(byId("task-minutes").value));
  const extras = {
    icon: picture && picture !== "auto" ? picture : "",
    minutes: minutes >= 1 && minutes <= 60 ? minutes : 0,
    steps: byId("task-steps").value.split(/\r?\n/).map(step => step.trim()).filter(Boolean).slice(0, 8).map(step => step.slice(0, 60)),
    verify: byId("task-verify").checked,
    then: byId("task-then").value.trim().slice(0, 50)
  };
  // Optional extras are only stored when used, so simple tasks stay simple.
  const applyExtras = (task, owner) => {
    for (const key of ["icon", "minutes", "verify", "then"]) { if (extras[key]) task[key] = extras[key]; else delete task[key]; }
    if (JSON.stringify(task.steps || []) !== JSON.stringify(extras.steps)) delete owner.stepsDone?.[day]?.[task.id];
    if (extras.steps.length) task.steps = extras.steps; else delete task.steps;
  };
  byId("task-dialog").close();
  const dailyCoin = await changeFamily(db => {
    const owner = db.profiles.find(p => p.id === ownerId);
    if (!owner) return false;
    const task = editing && owner.tasks.find(t => t.id === taskId);
    if (task) {
      // Earlier days keep the name they were checked under; today follows the new name.
      task.title = title;
      if (repeat === "once" && task.repeat !== "once") task.start = day;
      task.repeat = repeat;
      task.when = when;
      applyExtras(task, owner);
      if (owner.days[day] && Object.hasOwn(owner.days[day], taskId)) owner.days[day][taskId] = title;
      return awardDailyCoin(owner, day);
    }
    const created = { id: taskId, title, repeat, start: day, when };
    applyExtras(created, owner);
    owner.tasks.push(created);
    return false;
  });
  editingTaskId = "";
  render(); (byId("check-" + taskId) || byId("task-add")).focus({preventScroll:true});
  if (dailyCoin) { playSound("coin"); toast("+1 coin! Every task is done for today."); confettiBurst(byId("day-cat")); }
};
// Stroking the kitten with the mouse makes it purr.
let strokeDistance = 0, lastStroke = null, lastPurrSound = 0;
byId("day-cat").addEventListener("pointermove", e => {
  const canvas = byId("day-cat"), r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * 192, y = (e.clientY - r.top) / r.height * 108;
  if (x < 59 || x > 135 || y < 30 || y > 96) { lastStroke = null; return; }
  if (lastStroke) strokeDistance += Math.hypot(x - lastStroke.x, y - lastStroke.y);
  lastStroke = { x, y };
  if (strokeDistance < 90) return;
  strokeDistance = 0;
  const scene = scenes.get(canvas), now = performance.now();
  if (!scene) return;
  scene.purrUntil = now + 1400;
  emit(scene, "heart", 1);
  if (now - lastPurrSound > 1500) { lastPurrSound = now; playSound("purr"); }
  const p = activeProfile();
  if (p && !petReaction) byId("pet-message").textContent = p.pet + " loves being stroked. " + petWord(p, "sound") + "…";
});
byId("day-cat").addEventListener("pointerleave", () => { lastStroke = null; strokeDistance = 0; });
byId("archive-yes").onclick = async () => {
  const target = taskToArchive;
  if (!target) return;
  taskToArchive = null; byId("archive-dialog").close();
  await changeFamily(db => {
    const p = db.profiles.find(person => person.id === target.profileId);
    if (p) {
      p.tasks = p.tasks.filter(t => t.id !== target.taskId);
      awardDailyCoin(p, todayKey());
    }
  });
  render(); byId("task-add").focus({preventScroll:true});
};
