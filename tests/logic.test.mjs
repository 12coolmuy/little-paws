// Logic tests for Little Paws. Run with `npm test` (Node 20+, no dependencies).
// They load the plain functions from src/js without a browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = file => readFileSync(join(root, "src/js", file), "utf8");
// Pull one top-level `function name(...) {...}` out of a source file.
function extract(source, name) {
  const start = source.indexOf("function " + name + "(");
  assert.ok(start >= 0, "missing function " + name);
  let depth = 0;
  for (let i = source.indexOf("{", start); i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}" && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error("unbalanced " + name);
}
const progress = read("030-progress.js"), shop = read("120-shop.js"), dayExtras = read("114-day-extras.js");
const badgeBlock = progress.slice(progress.indexOf("const badgeList = ["), progress.indexOf("\n];", progress.indexOf("const badgeList = [")) + 3);
const app = new Function(`
  ${read("010-data.js")}
  const data = { profiles: [] };
  ${read("015-content.js")}
  ${read("016-species.js")}
  ${read("017-room.js")}
  ${read("018-boxes.js")}
  const totalHearts = profile => Object.values(profile.days).reduce((total, day) => total + Object.keys(day).length, 0);
  const levelOf = profile => 1 + Math.floor(totalHearts(profile) / HEARTS_PER_LEVEL);
  ${["streakOf", "bestStreakOf", "profileStats", "earnedBadges"].map(name => extract(progress, name)).join("\n")}
  ${badgeBlock}
  ${extract(shop, "useShopItem")}
  ${extract(dayExtras, "nextBirthday")}
  const setZone = zone => { familyTimeZone = zone; };
  return { coats, eyeColours, shopItems, threadColours, slotList, sym, tasksDue, awardDailyCoin, balance, migrateProfile, migrateFamily,
    newWallet, useShopItem, ownsItem, useRoomItem, nextBirthday, speciesInfo, speciesOf, petText, exclusiveThings, openMysteryBox, boxChances, boxTypes, rarityInfo, keyInfo, luckOf, luckyNext, boxSets, activeAura, decorItems, roomSpots, spotOrder, placeInfo, roomKinds, decorLayout, spotRect, placeDecor, moveDecor, putAwayDecor, resetDecor, shuffleDecor, ownsRoomThing, awardSticker, questFor, questList, stickerList, routinePacks, roomItems, streakOf, bestStreakOf, earnedBadges, todayKey, localKey, shiftKey, setZone, defaultRewards };
`)();

const day = "2028-03-03"; // a Friday
const profileWith = (tasks, extra = {}) => ({ id: "p", name: "Alex", pet: "Peaches", coat: "ginger", role: "child", tasks, days: {}, wallet: app.newWallet(), ...extra });
const daily = (id, start = day) => ({ id, title: "Task " + id, start, repeat: "daily" });

test("a coin needs every due task, only once per day", () => {
  const p = profileWith([daily("a"), daily("b"), daily("c")]);
  const check = id => { (p.days[day] ??= {})[id] = "x"; return app.awardDailyCoin(p, day); };
  assert.equal(check("a"), false);
  assert.equal(check("b"), false);
  assert.equal(check("c"), true);
  assert.equal(app.balance(p), 1);
  delete p.days[day].c;
  assert.equal(check("c"), false, "redoing the last task cannot earn a second coin");
  p.tasks.push(daily("d"));
  assert.equal(app.awardDailyCoin(p, day), false);
  assert.equal(app.balance(p), 1, "adding a task keeps the coin");
});

test("an empty checklist earns nothing", () => {
  const p = profileWith([]);
  assert.equal(app.awardDailyCoin(p, day), false);
  assert.equal(app.balance(p), 0);
});

test("school-day and weekend tasks follow the calendar", () => {
  const p = profileWith([{ id: "s", title: "Homework", start: "2028-03-01", repeat: "weekdays" }, { id: "w", title: "Bike ride", start: "2028-03-01", repeat: "weekends" }]);
  assert.deepEqual(app.tasksDue(p, "2028-03-03").map(t => t.id), ["s"]);
  assert.deepEqual(app.tasksDue(p, "2028-03-04").map(t => t.id), ["w"]);
  assert.deepEqual(app.tasksDue(p, "2028-02-28"), [], "nothing is due before a task starts");
});

test("the shop charges once, wears one item per slot and takes off for free", () => {
  const p = profileWith([], { wallet: { earnedDays: { a: true, b: true, c: true }, purchases: {}, wearing: {}, redeemed: {} } });
  app.useShopItem(p, "bow", "buy");
  assert.equal(app.balance(p), 2);
  assert.equal(p.wallet.wearing.head, "bow");
  app.useShopItem(p, "bow", "remove");
  assert.equal(p.wallet.wearing.head, undefined);
  app.useShopItem(p, "bow", "wear");
  assert.equal(app.balance(p), 2, "wearing again is free");
  app.useShopItem(p, "clip", "buy");
  assert.equal(p.wallet.wearing.head, "clip", "a new hat replaces the old one");
  app.useShopItem(p, "scarf", "buy");
  assert.deepEqual(p.wallet.wearing, { head: "clip", neck: "scarf" });
  assert.equal(app.balance(p), 0);
  app.useShopItem(p, "sweater", "buy");
  assert.equal(p.wallet.purchases.sweater, undefined, "cannot buy without coins");
});

test("real-world rewards come out of the same wallet", () => {
  const p = profileWith([], { wallet: { earnedDays: { a: true, b: true, c: true, d: true }, purchases: { bow: 1 }, wearing: {}, redeemed: { r1: { price: 2, status: "waiting" } } } });
  assert.equal(app.balance(p), 1);
});

test("old saves are upgraded without losing anything", () => {
  const old = { id: "o", name: "Sasha", pet: "Ryzhik", coat: "ginger", role: "child",
    tasks: [{ id: "a", title: "Почистить зубы", start: "2026-11-01", repeat: "daily" }],
    days: { "2026-11-02": { a: "Почистить зубы" } } };
  app.migrateProfile(old, "2026-11-02");
  assert.equal(old.tasks[0].title, "Brush my teeth");
  assert.equal(old.days["2026-11-02"].a, "Brush my teeth");
  assert.equal(app.balance(old), 1, "a finished checklist on upgrade day is credited");
  const twoSlot = profileWith([], { wallet: { earnedDays: {}, purchases: { bow: 1, sweater: 2 }, wearing: { accessory: "bow", clothing: "sweater" } } });
  app.migrateProfile(twoSlot, day);
  assert.deepEqual(twoSlot.wallet.wearing, { head: "bow", body: "sweater" }, "outfits move into the new slots");
  const family = { version: 1, profiles: [twoSlot] };
  app.migrateFamily(family);
  assert.equal(family.rewards.length, app.defaultRewards.length, "families get starter rewards");
});

test("streaks skip days with nothing scheduled", () => {
  const p = profileWith([{ id: "s", title: "Homework", start: "2026-01-01", repeat: "weekdays" }]);
  // Thursday and Friday earned, the weekend had nothing due, Monday earned (all in the past).
  for (const key of ["2026-03-05", "2026-03-06", "2026-03-09"]) p.wallet.earnedDays[key] = true;
  assert.equal(app.bestStreakOf(p), 3);
});

test("leap years and month lengths come from the calendar", () => {
  const days = (y, m) => new Date(y, m, 0, 12).getDate();
  assert.deepEqual([days(2028, 2), days(2026, 2), days(2100, 2), days(2000, 2), days(2028, 4)], [29, 28, 28, 29, 30]);
  assert.equal(app.shiftKey("2028-02-28", 1), "2028-02-29");
  assert.equal(app.shiftKey("2028-02-29", 1), "2028-03-01");
});

test("a synced family counts days in its own time zone", () => {
  // UTC+14 and UTC-11 are 25 hours apart, so they are always on different dates.
  app.setZone("Pacific/Kiritimati");
  const east = app.todayKey();
  app.setZone("Pacific/Pago_Pago");
  const west = app.todayKey();
  app.setZone("");
  assert.equal(app.shiftKey(west, 1), east);
});

test("every pixel in every item uses a defined colour and rows line up", () => {
  const slots = new Set(app.slotList.map(([slot]) => slot));
  for (const [id, item] of Object.entries(app.shopItems)) {
    assert.ok(slots.has(item.slot), id + " has a known slot");
    assert.ok(item.name && (item.price >= 1 || item.earn || (item.exclusive && item.rarity)), id + " has a name and a price, a badge or a mystery box to find it in");
    for (const art of [item.pixels, item.behind?.pixels, item.icon].filter(Boolean)) {
      const width = art[0].length;
      for (const row of art) {
        assert.equal(row.length, width, id + " rows are the same width");
        for (const ch of row) assert.ok(ch === "." || app.threadColours[ch], id + " uses colour " + ch);
      }
    }
  }
  assert.equal(Object.values(app.shopItems).filter(item => !item.exclusive).length, 64, "64 things in the shop");
  assert.equal(Object.values(app.shopItems).filter(item => item.exclusive).length, 13, "13 outfits from mystery boxes");
  assert.ok(app.slotList.some(([slot]) => slot === "paw"), "there is a slot for things held in a paw");
});

test("mirrored pixel art is symmetrical", () => {
  assert.deepEqual(app.sym(["ab."]), ["ab.ba"]);
  assert.deepEqual(app.sym(["ab"], false), ["abba"]);
});

test("every coat has the colours its pattern needs", () => {
  const needs = { calico: ["patchA", "patchB"], tortie: ["patchA", "patchB"], points: ["point"], spotted: ["spots"] };
  for (const [id, coat] of Object.entries(app.coats)) {
    for (const key of ["main", "shade", "light", "label", "name", ...(needs[coat.pattern] || [])]) assert.ok(coat[key], id + " has " + key);
    if (coat.eyes) assert.ok(app.eyeColours[coat.eyes], id + " eye colour exists");
  }
  assert.equal(Object.keys(app.coats).filter(id => !app.coats[id].exclusive).length, 12, "12 coats to pick from");
  assert.equal(Object.keys(app.coats).filter(id => app.coats[id].exclusive).length, 4, "4 furs from mystery boxes");
});

test("badges unlock from progress", () => {
  const p = profileWith([daily("a")], { moods: {}, calm: {} });
  p.days[day] = { a: "Task a" };
  app.awardDailyCoin(p, day);
  const badges = app.earnedBadges(p);
  assert.ok(badges.has("first-task") && badges.has("first-coin"));
  assert.ok(!badges.has("tasks-25"));
});

test("badge items unlock with focus habits, not coins", () => {
  const p = profileWith([], { wallet: { earnedDays: { a: true, b: true, c: true }, purchases: {}, wearing: {}, redeemed: {} } });
  assert.equal(app.ownsItem(p, "thinkingcap"), false);
  app.useShopItem(p, "thinkingcap", "buy");
  assert.equal(app.balance(p), 3, "badge items cannot be bought");
  app.useShopItem(p, "thinkingcap", "wear");
  assert.equal(p.wallet.wearing.head, undefined, "and cannot be worn before the badge");
  p.focusLog = { [day]: { tasks: 5, minutes: 30, beaten: 2 } };
  assert.ok(app.earnedBadges(p).has("focus-5"));
  assert.equal(app.ownsItem(p, "thinkingcap"), true);
  app.useShopItem(p, "thinkingcap", "wear");
  assert.equal(p.wallet.wearing.head, "thinkingcap");
  assert.equal(app.balance(p), 3, "unlocking costs nothing");
});

test("wiggle breaks and beating the clock count towards badges", () => {
  const p = profileWith([], { breaks: { a: 3, b: 2 }, focusLog: { a: { tasks: 2, minutes: 9, beaten: 5 } } });
  const badges = app.earnedBadges(p);
  assert.ok(badges.has("move-5") && badges.has("beat-5"));
  assert.ok(!badges.has("focus-5"));
});

test("stickers are never doubled and every coin day can add one", () => {
  const p = profileWith([]);
  const first = app.awardSticker(p, day, "coin");
  assert.ok(first, "a sticker is awarded");
  const again = app.awardSticker(p, day, "quest");
  assert.notEqual(again, first, "the next sticker is a different one");
  const twin = profileWith([]);
  assert.equal(app.awardSticker(twin, day, "coin"), first, "the same day picks the same sticker on every device");
  for (let i = 0; i < 40; i++) app.awardSticker(p, "2028-01-" + String(i + 1).padStart(2, "0"), "coin");
  assert.equal(Object.keys(p.stickers).length, app.stickerList.length, "the album fills up and stops");
  assert.equal(app.awardSticker(p, day, "coin"), null);
});

test("daily quests are fair: the same all day, and only ones that make sense", () => {
  const p = profileWith([daily("a"), daily("b")]);
  const quest = app.questFor(p, day);
  assert.equal(app.questFor(p, day), quest, "the quest stays the same all day");
  for (let i = 1; i <= 28; i++) {
    const key = "2028-02-" + String(i).padStart(2, "0");
    const id = app.questFor(p, key)[0];
    assert.notEqual(id, "three", "no 'tick off 3' quest with only two tasks");
    assert.notEqual(id, "cheer", "no high-five quest in a one-person family");
  }
  const three = app.questList.find(q => q[0] === "three");
  p.days[day] = { a: "A", b: "B" };
  assert.equal(three[2](p, day), false);
});

test("room makeovers cost coins once and can be swapped back for free", () => {
  const p = profileWith([], { wallet: { earnedDays: { a: true, b: true, c: true }, purchases: {}, wearing: {}, redeemed: {} } });
  app.useRoomItem(p, "wall-mint", "buy");
  assert.equal(p.room.wall, "wall-mint");
  assert.equal(app.balance(p), 0);
  app.useRoomItem(p, "wall-mint", "remove");
  assert.equal(p.room.wall, undefined);
  app.useRoomItem(p, "wall-mint", "use");
  assert.equal(p.room.wall, "wall-mint");
  assert.equal(app.balance(p), 0, "using it again is free");
  app.useRoomItem(p, "rug-rainbow", "buy");
  assert.equal(p.room.rug, undefined, "can't buy without coins");
});

test("birthday countdowns handle leap days", () => {
  assert.equal(app.nextBirthday("2016-02-29", "2027-01-10"), "2027-02-28");
  assert.equal(app.nextBirthday("2016-02-29", "2028-01-10"), "2028-02-29");
  assert.equal(app.nextBirthday("2018-05-04", "2026-11-27"), "2027-05-04");
  assert.equal(app.nextBirthday("2018-11-27", "2026-11-27"), "2026-11-27", "today counts");
});

test("ready-made routines are complete", () => {
  for (const pack of app.routinePacks) {
    assert.ok(pack.name && pack.emoji && pack.tasks.length >= 3, pack.id);
    for (const task of pack.tasks) {
      assert.ok(task.title.length <= 80, task.title);
      assert.ok(["morning", "afternoon", "evening", "any"].includes(task.when), task.title);
      assert.ok(!task.repeat || ["daily", "weekdays", "weekends"].includes(task.repeat), task.title);
    }
  }
});

const coinsFor = n => ({ earnedDays: Object.fromEntries(Array.from({ length: n }, (_, i) => ["2027-01-" + String(i + 1).padStart(2, "0"), true])), purchases: {}, wearing: {}, redeemed: {} });

test("the room starts with a picture and a plant, and the goldfish bowl arrives at level 6", () => {
  const p = profileWith([]);
  assert.deepEqual(app.decorLayout(p.room, 1), { "wall-right": "deco-picture", "floor-right": "deco-plant" });
  assert.equal(app.decorLayout(p.room, 6).sill, "deco-goldfish");
  assert.equal(app.ownsRoomThing(p, "deco-goldfish"), false);
  assert.match(app.placeDecor(p, "sill", "deco-goldfish"), /level 6/);
  for (let i = 0; i < 25; i++) p.days["2027-02-" + String(i + 1).padStart(2, "0")] = { x: "x" };
  assert.equal(app.ownsRoomThing(p, "deco-goldfish"), true, "level 6 unlocks it for free");
});

test("decorations cost coins once, sit in one spot at a time, and can be moved, swapped or put away", () => {
  const p = profileWith([], { wallet: coinsFor(8) });
  app.placeDecor(p, "floor-left", "deco-cat-tree");
  assert.equal(app.balance(p), 1, "the cat tree costs 7");
  assert.equal(app.decorLayout(p.room, 1)["floor-left"], "deco-cat-tree");
  app.placeDecor(p, "floor-right", "deco-cat-tree");
  let layout = app.decorLayout(p.room, 1);
  assert.equal(app.balance(p), 1, "moving is free");
  assert.equal(layout["floor-right"], "deco-cat-tree");
  assert.equal(layout["floor-left"], undefined, "it left its old spot");
  assert.ok(!Object.values(layout).includes("deco-plant"), "the plant it replaced was put away");
  app.placeDecor(p, "floor-left", "deco-plant");
  app.moveDecor(p, "floor-left", "floor-right");
  layout = app.decorLayout(p.room, 1);
  assert.equal(layout["floor-right"], "deco-plant");
  assert.equal(layout["floor-left"], "deco-cat-tree", "dropping on a full spot swaps");
  app.putAwayDecor(p, "floor-left");
  layout = app.decorLayout(p.room, 1);
  assert.equal(layout["floor-left"], undefined);
  assert.equal(layout["floor-right"], "deco-plant");
  app.putAwayDecor(p, "floor-right");
  assert.equal(app.decorLayout(p.room, 1)["floor-right"], undefined, "a starter thing stays away once put away");
  assert.match(app.placeDecor(p, "sill", "deco-cat-tree"), /doesn’t fit/);
  assert.match(app.placeDecor(p, "floor-left", "deco-fish-tank"), /Save a few more coins/);
  assert.equal(app.balance(p), 1);
  app.resetDecor(p);
  assert.deepEqual(app.decorLayout(p.room, 1), { "wall-right": "deco-picture", "floor-right": "deco-plant" });
  assert.ok(app.ownsRoomThing(p, "deco-cat-tree"), "starting over keeps what you bought");
});

test("a surprise layout only uses things you own, each once, in spots that fit", () => {
  const p = profileWith([], { wallet: { ...coinsFor(0), purchases: { "deco-clock": 3, "deco-teddy": 3, "deco-bunting": 3 } } });
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  app.shuffleDecor(p, random);
  const layout = app.decorLayout(p.room, 1), placed = Object.values(layout);
  assert.equal(new Set(placed).size, placed.length);
  for (const [spot, id] of Object.entries(layout)) {
    assert.equal(app.decorItems[id].place, app.roomSpots[spot].place, spot);
    assert.ok(app.ownsRoomThing(p, id), id);
  }
  assert.deepEqual(new Set(placed), new Set(["deco-picture", "deco-plant", "deco-clock", "deco-teddy", "deco-bunting"]));
});

test("walls, floors, rugs, curtains and lamps are bought once and swapped freely", () => {
  const p = profileWith([], { wallet: coinsFor(10) });
  app.useRoomItem(p, "lamp-lava", "buy");
  app.useRoomItem(p, "curtains-pink", "buy");
  assert.equal(app.balance(p), 1);
  assert.deepEqual(p.room, { lamp: "lamp-lava", "curtains": "curtains-pink" });
  app.useRoomItem(p, "curtains-pink", "remove");
  assert.equal(p.room.curtains, undefined);
  app.useRoomItem(p, "curtains-pink", "use");
  assert.equal(p.room.curtains, "curtains-pink");
  assert.equal(app.balance(p), 1, "using it again is free");
});

test("every room thing fits its spots and the room picture", () => {
  for (const [id, item] of Object.entries(app.decorItems)) {
    const [maxW, maxH] = app.placeInfo[item.place].max;
    assert.ok(item.w <= maxW && item.h <= maxH, id + " is too big for its spots");
    assert.ok(typeof item.draw === "function" && item.name && (item.price > 0 || item.starter || item.unlockLevel || item.exclusive), id);
    for (const spot of app.spotOrder.filter(s => app.roomSpots[s].place === item.place)) {
      const [x, y, w, h] = app.spotRect(spot, id);
      assert.ok(x >= 0 && y >= 0 && x + w <= 192 && y + h <= 108, id + " sticks out of " + spot);
    }
  }
  for (const [id, item] of Object.entries(app.roomItems)) {
    assert.ok(app.roomKinds.some(([kind]) => kind === item.kind) && (item.price > 0 || item.exclusive), id);
    assert.ok(item.kind === "lamp" ? typeof item.draw === "function" && typeof item.lit === "function" && item.glow.length === 3 : item.colours.length >= 3, id);
  }
});

test("collecting 5 room things earns the Cosy home badge", () => {
  const p = profileWith([], { wallet: { ...coinsFor(0), purchases: { "deco-clock": 3, "deco-teddy": 3, "deco-bunting": 3, "wall-mint": 3 } } });
  assert.ok(!app.earnedBadges(p).has("room-5"));
  p.wallet.purchases["floor-cherry"] = 4;
  assert.ok(app.earnedBadges(p).has("room-5"));
});

test("every animal has its own words, and unknown animals become kittens", () => {
  for (const [id, kind] of Object.entries(app.speciesInfo)) {
    for (const key of ["name", "noun", "sound", "purrs", "purring", "dream"]) assert.ok(kind[key], id + " needs " + key);
  }
  assert.equal(app.speciesOf({}), "cat");
  assert.equal(app.speciesOf({ species: "unicorn" }), "cat");
  assert.equal(app.petText("{sound}! {pet} {purrs}.", { pet: "Biscuit", species: "dog" }), "Woof! Biscuit wags its tail.");
  const p = profileWith([], { species: "griffin" });
  app.migrateProfile(p, day);
  assert.equal(p.species, undefined, "an unknown animal is cleaned up");
  const q = profileWith([], { species: "dragon" });
  app.migrateProfile(q, day);
  assert.equal(q.species, "dragon");
});

test("there are 20 exclusives, each with a rarity, and none can be bought directly", () => {
  const things = app.exclusiveThings();
  assert.equal(things.length, 20);
  assert.equal(new Set(things.map(thing => thing.id)).size, 20, "ids are unique");
  for (const thing of things) assert.ok(app.rarityInfo[thing.rarity], thing.id);
  for (const rarity of Object.keys(app.rarityInfo)) assert.ok(things.some(thing => thing.rarity === rarity), "some " + rarity + " things");
  const rich = profileWith([], { wallet: coinsFor(50) });
  assert.match(app.useShopItem(rich, "ex-rainbow-halo", "buy"), /mystery box/);
  assert.match(app.placeDecor(rich, "ceiling", "deco-disco"), /mystery box/);
  assert.match(app.useRoomItem(rich, "wall-galaxy", "buy"), /mystery box/);
  assert.equal(app.balance(rich), 50, "nothing was spent");
  for (const thing of things.filter(t => t.kind === "wear")) {
    const item = app.shopItems[thing.id];
    assert.ok(app.slotList.some(([slot]) => slot === item.slot) && item.pixels.length && item.origin.length === 2, thing.id);
  }
});

test("mystery boxes cost their price once, never repeat, and stop when everything is found", () => {
  const p = profileWith([], { wallet: coinsFor(200) });
  let seed = 3;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const found = new Set();
  let spent = 0;
  for (let i = 0; i < 20; i++) {
    const box = i % 2 ? "box-star" : "box-paw", result = app.openMysteryBox(p, box, random);
    assert.ok(result.prize && !found.has(result.prize), "box " + i + " gives something new");
    found.add(result.prize);
    spent += app.boxTypes[box].price;
    assert.equal(app.balance(p), 200 - spent, "the price is spent exactly once");
  }
  assert.equal(found.size, 20);
  const done = app.openMysteryBox(p, "box-paw", random);
  assert.equal(done.prize, undefined);
  assert.match(done.message, /every exclusive/);
  assert.equal(app.balance(p), 200 - spent, "a finished collection costs nothing");
});

test("box chances add up, drop finished rarities, and a box needs enough coins", () => {
  const p = profileWith([], { wallet: coinsFor(2) });
  for (const box of Object.keys(app.boxTypes)) {
    const chances = app.boxChances(p, box), total = Object.values(chances).reduce((sum, c) => sum + c, 0);
    assert.ok(Math.abs(total - 1) < 1e-9, box);
  }
  assert.match(app.openMysteryBox(p, "box-paw").message, /Save a few more coins/);
  for (const thing of app.exclusiveThings().filter(t => t.rarity === "legendary")) p.wallet.purchases[thing.id] = 7;
  const chances = app.boxChances(p, "box-star");
  assert.equal(chances.legendary, undefined, "all legendaries found, so they drop out");
  assert.ok(Math.abs(Object.values(chances).reduce((sum, c) => sum + c, 0) - 1) < 1e-9);
});

test("finding 5 exclusives earns the Treasure hunter badge", () => {
  const p = profileWith([], { wallet: coinsFor(40) });
  for (let i = 0; i < 4; i++) app.openMysteryBox(p, "box-paw", () => .5);
  assert.ok(!app.earnedBadges(p).has("boxes-5"));
  app.openMysteryBox(p, "box-paw", () => .5);
  assert.ok(app.earnedBadges(p).has("boxes-5"));
});

test("finishing every task for 5 days earns a free key that opens a Paw box", () => {
  const p = profileWith([], { wallet: coinsFor(12), boxes: { keyBase: 0, keysUsed: 0, luck: 0 } });
  const info = app.keyInfo(p);
  assert.deepEqual([info.earned, info.available, info.progress], [2, 2, 2]);
  const result = app.openMysteryBox(p, "box-paw", () => .5, { key: true });
  assert.ok(result.prize && result.key);
  assert.equal(app.balance(p), 12, "a key costs no coins");
  assert.equal(app.keyInfo(p).available, 1);
  assert.match(app.openMysteryBox(p, "box-star", () => .5, { key: true }).message, /Keys open Paw boxes/);
  app.openMysteryBox(p, "box-paw", () => .5, { key: true });
  assert.match(app.openMysteryBox(p, "box-paw", () => .5, { key: true }).message, /Keys open Paw boxes/, "no keys left");
  assert.equal(app.balance(p), 12);
});

test("profiles from before keys start fresh, with a welcome key if they earned 5 coins", () => {
  const veteran = profileWith([], { wallet: coinsFor(12) });
  app.migrateProfile(veteran, day);
  assert.deepEqual(veteran.boxes, { keyBase: 7, keysUsed: 0, luck: 0 });
  assert.equal(app.keyInfo(veteran).available, 1);
  const newcomer = profileWith([], { wallet: coinsFor(3) });
  app.migrateProfile(newcomer, day);
  assert.equal(app.keyInfo(newcomer).available, 0);
  assert.equal(app.keyInfo(newcomer).progress, 3);
});

test("lucky stars guarantee an Epic or Legendary after 4 boxes without one", () => {
  const p = profileWith([], { wallet: coinsFor(60), boxes: { keyBase: 0, keysUsed: 0, luck: 0 } });
  const low = () => .999;
  for (let i = 0; i < 4; i++) assert.equal(app.openMysteryBox(p, "box-paw", low).rarity, "common");
  assert.equal(app.luckOf(p), 4);
  assert.ok(app.luckyNext(p));
  assert.deepEqual(Object.keys(app.boxChances(p, "box-paw")).sort(), ["epic", "legendary"], "the shown chances change too");
  const lucky = app.openMysteryBox(p, "box-paw", low);
  assert.ok(lucky.lucky && (lucky.rarity === "epic" || lucky.rarity === "legendary"));
  assert.equal(app.luckOf(p), 0, "the stars reset");
});

test("finishing a set unlocks its sparkle aura, and every exclusive is in exactly one set", () => {
  const p = profileWith([], { wallet: coinsFor(0) });
  const rainbow = app.boxSets.find(set => set.id === "rainbow");
  p.aura = "rainbow";
  assert.equal(app.activeAura(p), "", "no aura until the set is complete");
  for (const id of rainbow.items) p.wallet.purchases[id] = 3;
  assert.equal(app.activeAura(p), "rainbow");
  assert.ok(app.earnedBadges(p).has("set-1"));
  const all = app.boxSets.flatMap(set => set.items);
  assert.equal(new Set(all).size, all.length);
  assert.deepEqual(new Set(all), new Set(app.exclusiveThings().map(thing => thing.id)));
  const q = profileWith([], { wallet: coinsFor(10), boxes: { keyBase: 0, keysUsed: 0, luck: 0 } });
  for (const thing of app.exclusiveThings()) if (thing.id !== "ex-rainbow-pop") q.wallet.purchases[thing.id] = 0;
  const last = app.openMysteryBox(q, "box-paw", () => .5);
  assert.equal(last.prize, "ex-rainbow-pop");
  assert.equal(last.setDone, "rainbow", "the reveal says the set is finished");
});
