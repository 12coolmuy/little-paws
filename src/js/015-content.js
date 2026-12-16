/* ---------- Extra content: stickers, daily quests, ready-made routines, room makeovers and tricks ---------- */
const stickerList = [
  ["fish", "🐟", "Fish"], ["rainbow", "🌈", "Rainbow"], ["butterfly", "🦋", "Butterfly"], ["strawberry", "🍓", "Strawberry"], ["rocket", "🚀", "Rocket"],
  ["cactus", "🌵", "Cactus"], ["donut", "🍩", "Donut"], ["unicorn", "🦄", "Unicorn"], ["octopus", "🐙", "Octopus"], ["sunflower", "🌻", "Sunflower"],
  ["balloon", "🎈", "Balloon"], ["bee", "🐝", "Bee"], ["watermelon", "🍉", "Watermelon"], ["dino", "🦖", "Dinosaur"], ["moon", "🌙", "Moon"],
  ["star", "⭐", "Star"], ["clover", "🍀", "Clover"], ["turtle", "🐢", "Turtle"], ["cupcake", "🧁", "Cupcake"], ["guitar", "🎸", "Guitar"],
  ["fox", "🦊", "Fox"], ["whale", "🐳", "Whale"], ["mushroom", "🍄", "Mushroom"], ["owl", "🦉", "Owl"], ["pizza", "🍕", "Pizza"],
  ["ladybird", "🐞", "Ladybird"], ["wave", "🌊", "Wave"], ["palette", "🎨", "Paints"], ["teddy", "🧸", "Teddy"], ["crown", "👑", "Crown"]
];
const stickerById = Object.fromEntries(stickerList.map(([id, emoji, name]) => [id, { emoji, name }]));
function hashText(text) {
  let h = 2166136261;
  for (const ch of text) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
// A sticker is picked from the ones still missing, the same way on every device, so sync never doubles it.
function awardSticker(profile, day, source) {
  if (!isRecord(profile.stickers)) profile.stickers = {};
  const missing = stickerList.filter(([id]) => !profile.stickers[id]);
  if (!missing.length) return null;
  const [id] = missing[hashText(profile.id + day + source) % missing.length];
  profile.stickers[id] = day;
  return id;
}
// Daily sparkle quests: [id, text, done(profile, day), makes sense today (optional)].
const questList = [
  ["focus", "Finish a task in focus mode", (p, d) => (p.focusLog?.[d]?.tasks || 0) >= 1],
  ["beat", "Beat the clock in focus mode", (p, d) => (p.focusLog?.[d]?.beaten || 0) >= 1],
  ["wiggle", "Do a wiggle break", (p, d) => (Number(p.breaks?.[d]) || 0) >= 1],
  ["mood", "Tell your pet how you feel", (p, d) => !!p.moods?.[d]],
  ["three", "Tick off 3 tasks", (p, d) => Object.keys(p.days[d] || {}).length >= 3, (p, d) => tasksDue(p, d).length >= 3],
  ["morning", "Finish all your morning tasks", (p, d) => { const due = tasksDue(p, d).filter(t => t.when === "morning"); return due.length > 0 && due.every(t => Object.hasOwn(p.days[d] || {}, t.id)); },
    (p, d) => tasksDue(p, d).some(t => t.when === "morning")],
  ["calm", "Spend 3 minutes in the calm corner", (p, d) => (Number(p.calm?.[d]) || 0) >= 3],
  ["cheer", "Send someone a high-five", (p, d) => (Number(p.sentDays?.[d]) || 0) >= 1, () => data.profiles.length > 1],
  ["all", "Finish every task today", (p, d) => Object.hasOwn(p.wallet.earnedDays, d), (p, d) => tasksDue(p, d).length > 0]
];
function questFor(profile, day) {
  const options = questList.filter(quest => !quest[3] || quest[3](profile, day));
  return options[hashText(profile.id + day) % options.length];
}
const routinePacks = [
  { id: "morning", name: "Morning routine", emoji: "🌅", tasks: [
    { title: "Wake up and stretch", when: "morning", minutes: 2, icon: "⭐" },
    { title: "Get dressed", when: "morning", minutes: 5, steps: ["Pants and socks", "Top", "Shoes"] },
    { title: "Eat breakfast", when: "morning", minutes: 15, icon: "🍽️" },
    { title: "Brush my teeth", when: "morning", minutes: 2, steps: ["Toothpaste on the brush", "Top teeth", "Bottom teeth", "Rinse"] },
    { title: "Pack my school bag", when: "morning", minutes: 5, repeat: "weekdays", steps: ["Books", "Pencil case", "Water bottle", "Lunch"] }] },
  { id: "school", name: "After school", emoji: "🎒", tasks: [
    { title: "Snack and a drink of water", when: "afternoon", minutes: 10, repeat: "weekdays", icon: "🍎" },
    { title: "Homework", when: "afternoon", minutes: 20, repeat: "weekdays", steps: ["Read the task", "Do the work", "Check my answers"], then: "Play time!" },
    { title: "Unpack my school bag", when: "afternoon", minutes: 5, repeat: "weekdays", icon: "🎒" },
    { title: "Play outside", when: "afternoon", minutes: 30, icon: "👟" }] },
  { id: "bedtime", name: "Bedtime", emoji: "🌙", tasks: [
    { title: "Bath or shower", when: "evening", minutes: 15 },
    { title: "Pyjamas on", when: "evening", minutes: 5, icon: "👕" },
    { title: "Brush my teeth before bed", when: "evening", minutes: 2, icon: "🦷" },
    { title: "Read a story", when: "evening", minutes: 10, icon: "📖" },
    { title: "Lights out and a cuddle", when: "evening", minutes: 2, icon: "🛏️" }] },
  { id: "tidy", name: "Tidy-up time", emoji: "🧹", tasks: [
    { title: "Toys back in their homes", when: "evening", minutes: 5, icon: "🧸" },
    { title: "Clothes in the laundry basket", when: "evening", minutes: 3, icon: "👕" },
    { title: "Clear my desk", when: "evening", minutes: 5, icon: "✏️" }] },
  { id: "pet", name: "Pet care", emoji: "🐾", tasks: [
    { title: "Feed my pet", when: "morning", minutes: 3, icon: "🥣" },
    { title: "Fresh water for my pet", when: "morning", minutes: 2, icon: "💧" },
    { title: "Play with my pet", when: "afternoon", minutes: 10, icon: "🐾" }] },
  { id: "healthy", name: "Healthy habits", emoji: "💪", tasks: [
    { title: "Drink a glass of water", when: "any", minutes: 1, icon: "💧" },
    { title: "Eat a piece of fruit", when: "any", minutes: 5, icon: "🍎" },
    { title: "Move my body for 20 minutes", when: "afternoon", minutes: 20, icon: "👟" }] }
];
// Tricks unlock as the kitten levels up: [id, level, name].
const trickList = [["dance", 3, "dances"], ["spin", 5, "spins around"], ["jump", 7, "does a super jump"], ["roll", 9, "rolls over"]];
