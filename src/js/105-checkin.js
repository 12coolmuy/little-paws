/* ---------- Mood check-in and family high-fives ---------- */
const moods = [["great", "😄", "Great"], ["good", "🙂", "Good"], ["okay", "😐", "Okay"], ["sad", "😢", "Sad"], ["grumpy", "😠", "Grumpy"]];
const moodFace = Object.fromEntries(moods.map(([id, face]) => [id, face]));
const moodName = Object.fromEntries(moods.map(([id, , label]) => [id, label]));
const moodReplies = {
  great: "{pet} does a happy little dance with you!",
  good: "{pet} {purrs}. Good days are the best days.",
  okay: "{pet} curls up next to you. Okay is perfectly okay.",
  sad: "{pet} snuggles close. It’s alright to feel sad. Maybe tell someone you love?",
  grumpy: "{pet} gives you a little space, then a gentle head-bump. A few deep breaths can help."
};
function renderCheckin(p) {
  const mood = p.moods?.[todayKey()];
  const box = byId("mood-buttons");
  box.replaceChildren();
  for (const [id, face, label] of moods) {
    const choice = button("mood", "");
    choice.dataset.mood = id;
    choice.setAttribute("aria-pressed", String(mood === id));
    const icon = element("span", "face", face);
    icon.setAttribute("aria-hidden", "true");
    choice.append(icon, label);
    choice.onclick = () => setMood(p.id, id);
    box.append(choice);
  }
  byId("mood-reply").textContent = mood ? petText(moodReplies[mood], p) : "Tap a face to tell " + p.pet + " how today feels.";
  // Big feelings get a calming suggestion; good feelings get a nudge towards focus mode.
  const help = byId("mood-help");
  help.replaceChildren();
  const offer = (label, action) => { const choice = button("secondary small", label); choice.onclick = action; help.append(choice); };
  const today = todayKey();
  if (mood === "sad" || mood === "grumpy" || mood === "okay") {
    offer("Breathe with " + p.pet, () => { calmMode = "breathe"; switchView("calm"); });
    offer("Pop some bubbles", () => { calmMode = "pop"; switchView("calm"); });
    offer("Wiggle break", () => { calmMode = "move"; switchView("calm"); });
  } else if (mood && tasksDue(p, today).some(t => !Object.hasOwn(p.days[today] || {}, t.id))) {
    offer("▶ Ready to focus?", () => openFocus(p.id));
  }
  byId("highfive-button").hidden = data.profiles.length < 2;
}
async function setMood(profileId, mood) {
  const day = todayKey();
  const result = await changeFamily(db => {
    const owner = db.profiles.find(p => p.id === profileId);
    if (!owner) return null;
    const before = earnedBadges(owner);
    if (!isRecord(owner.moods)) owner.moods = {};
    owner.moods[day] = mood;
    return { before, after: earnedBadges(owner) };
  });
  if (!result) return;
  render();
  byId("mood-buttons").querySelector(`[data-mood="${mood}"]`)?.focus({ preventScroll: true });
  const scene = scenes.get(byId("day-cat"));
  if (scene) {
    if (mood === "great" || mood === "good") { scene.hopAt = performance.now(); emit(scene, "heart", 3); }
    else { scene.purrUntil = performance.now() + 1800; emit(scene, "heart", 2); }
  }
  playSound(mood === "sad" || mood === "grumpy" ? "purr" : "check");
  announceBadges(result.before, result.after, byId("day-cat"));
}
const highFiveMessages = ["Great job today!", "Thanks for helping!", "You’re awesome!", "Proud of you!", "Keep going, you’ve got this!"];
function renderInbox(p) {
  const box = byId("inbox");
  box.replaceChildren();
  const unseen = (p.inbox || []).filter(note => !note.seen).slice(-3);
  for (const note of unseen) {
    const from = data.profiles.find(person => person.id === note.from);
    // The inbox holds high-fives, notes from grown-ups and (for grown-ups) requests for help.
    const kind = note.type === "help" ? "help" : note.type === "note" ? "note" : "highfive";
    const row = element("div", "highfive fresh " + kind);
    row.setAttribute("role", "status");
    const hand = element("span", "hand", { help: "🙋", note: "📌", highfive: "✋" }[kind]);
    hand.setAttribute("aria-hidden", "true");
    const name = from ? from.name : kind === "note" ? "A grown-up" : "Someone in your family";
    const words = element("p", "", kind === "help" ? name + " needs help with “" + note.text + "”" : kind === "note" ? "A note from " + (from ? from.name : "a grown-up") : name + " sent you a high-five!");
    if (kind !== "help") words.append(element("small", "", "“" + note.text + "”"));
    const answer = button("secondary small", kind === "help" ? "On my way!" : kind === "note" ? "Got it" : "Thanks!");
    answer.onclick = () => (kind === "help" && note.help ? resolveHelp(note.from, note.help) : markHighFiveSeen(p.id, note.id));
    row.append(hand, words, answer);
    box.append(row);
  }
  const newest = unseen.filter(note => !note.type).pop();
  if (newest && !celebrated.has("highfive:" + newest.id) && !byId("who-dialog").open) {
    celebrated.add("highfive:" + newest.id);
    setTimeout(() => { playSound("highfive"); confettiBurst(box, 60); }, 400);
  }
}
async function markHighFiveSeen(profileId, noteId) {
  await changeFamily(db => {
    const note = db.profiles.find(p => p.id === profileId)?.inbox?.find(n => n.id === noteId);
    if (note) note.seen = true;
  });
  render();
  byId("task-add").focus({ preventScroll: true });
}
byId("highfive-button").onclick = () => openHighFive();
function openHighFive(preselectId) {
  const p = activeProfile();
  const people = byId("highfive-people"), messages = byId("highfive-messages");
  people.replaceChildren(); messages.replaceChildren();
  data.profiles.filter(person => person.id !== p.id).forEach((person, i) => {
    const label = element("label", "choice");
    const input = element("input");
    input.type = "radio"; input.name = "to"; input.value = person.id; input.checked = preselectId ? person.id === preselectId : i === 0;
    label.append(input, element("span", "", person.name));
    people.append(label);
  });
  highFiveMessages.forEach((text, i) => {
    const label = element("label", "choice");
    const input = element("input");
    input.type = "radio"; input.name = "message"; input.value = text; input.checked = i === 0;
    label.append(input, element("span", "", text));
    messages.append(label);
  });
  if (!people.querySelector("input:checked")) people.querySelector("input")?.click();
  byId("highfive-custom").value = "";
  byId("highfive-dialog").showModal();
}
byId("highfive-form").onsubmit = async e => {
  e.preventDefault();
  const form = e.currentTarget;
  const to = form.querySelector('input[name="to"]:checked')?.value;
  const text = (byId("highfive-custom").value.trim() || form.querySelector('input[name="message"]:checked')?.value || highFiveMessages[0]).slice(0, 80);
  const fromId = activeId, day = todayKey();
  byId("highfive-dialog").close();
  if (!to) return;
  const result = await changeFamily(db => {
    const target = db.profiles.find(person => person.id === to), sender = db.profiles.find(person => person.id === fromId);
    if (!target || !sender) return null;
    const before = earnedBadges(sender);
    if (!Array.isArray(target.inbox)) target.inbox = [];
    target.inbox.push({ id: newId(), from: fromId, text, day, seen: false });
    if (target.inbox.length > 30) target.inbox = target.inbox.slice(-30);
    sender.highFivesSent = (Number(sender.highFivesSent) || 0) + 1;
    if (!isRecord(sender.sentDays)) sender.sentDays = {};
    for (const key of Object.keys(sender.sentDays)) if (key < shiftKey(day, -14)) delete sender.sentDays[key];
    sender.sentDays[day] = (Number(sender.sentDays[day]) || 0) + 1;
    return { name: target.name, before, after: earnedBadges(sender) };
  });
  if (!result) return;
  render();
  toast("High-five sent to " + result.name + "!");
  playSound("highfive");
  confettiBurst(byId("highfive-button"), 40);
  announceBadges(result.before, result.after, byId("day-cat"));
};
