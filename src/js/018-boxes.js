/* ---------- Mystery boxes: swap coins for a surprise exclusive ---------- */
// Exclusives can't be bought directly. A box never repeats something you already have,
// the chances are always shown, and a grown-up can switch boxes off. Coins are only ever earned with tasks.
const rarityInfo = {
  common: { name: "Common", colour: "#6f9f60" },
  rare: { name: "Rare", colour: "#4f86bd" },
  epic: { name: "Epic", colour: "#8a63b0" },
  legendary: { name: "Legendary", colour: "#c9932e" }
};
const rarityOrder = ["legendary", "epic", "rare", "common"];
// odds are weights per rarity. colours: [box, edge, ribbon, mark].
const boxTypes = {
  "box-paw": { name: "Paw box", price: 3, odds: { common: 60, rare: 30, epic: 8, legendary: 2 }, colours: ["#f3b6c5", "#c97f94", "#fffaf0", "#c97f94"] },
  "box-star": { name: "Star box", price: 7, odds: { common: 10, rare: 40, epic: 35, legendary: 15 }, colours: ["#8f6fa8", "#5e4378", "#f5c542", "#f5c542"] }
};

// Exclusive furs.
Object.assign(coats, {
  "coat-mint": { label: "Mint", name: "Pistachio", main: "#bfe3cf", shade: "#8fc4a9", light: "#eef9f2", pattern: "tabby", eyes: "green", exclusive: true, rarity: "common" },
  "coat-candy": { label: "Cotton candy", name: "Candy", main: "#fbe3ea", shade: "#ecc2d0", light: "#ffffff", patchA: "#f4a6c0", patchB: "#9cc8ee", pattern: "calico", eyes: "blue", exclusive: true, rarity: "rare" },
  "coat-golden": { label: "Golden", name: "Goldie", main: "#f0c75e", shade: "#d9a63e", light: "#fff0b8", spots: "#fffbe6", pattern: "spotted", eyes: "amber", exclusive: true, rarity: "epic" },
  "coat-galaxy": { label: "Galaxy", name: "Cosmo", main: "#2f3766", shade: "#232a52", light: "#4b5590", spots: "#fff3b0", pattern: "spotted", ink: "#14162b", eyes: "amber", exclusive: true, rarity: "legendary" }
});
// Exclusive outfits. They reuse the shapes of shop items, so they fit every animal.
const RAINBOW_THREADS = ["c", "O", "Y", "g", "b", "q", "l"];
const exclusiveOutfit = (name, base, rarity, pixels, extra = {}) => ({ name, slot: shopItems[base].slot, price: 0, exclusive: true, rarity,
  origin: shopItems[base].origin, ...(shopItems[base].layer ? { layer: shopItems[base].layer } : {}), ...(shopItems[base].iconColumns ? { iconColumns: shopItems[base].iconColumns } : {}), pixels, ...extra });
Object.assign(shopItems, {
  "ex-bubble-bow": exclusiveOutfit("Bubblegum bow", "bow", "common", recolour(shopItems.bow.pixels, { p: "b", r: "P" })),
  "ex-sunflower-crown": exclusiveOutfit("Sunflower crown", "crown", "common", recolour(shopItems.crown.pixels, { d: "Y", Y: "o" })),
  "ex-candy-scarf": exclusiveOutfit("Candy cane scarf", "scarf", "common", recolour(shopItems.scarf.pixels, { c: "d", C: "c", e: "c" })),
  "ex-rainbow-pop": exclusiveOutfit("Rainbow lollipop", "lollipop", "common",
    heldStick(["..........xxx.", ".........xYPbx", ".........xgdYx", ".........xPbgx", "..........xxx.", "..........d..."], "d")),
  "ex-ice-crown": exclusiveOutfit("Ice crown", "goldcrown", "rare", recolour(shopItems.goldcrown.pixels, { Y: "b", r: "h", b: "B", o: "B" })),
  "ex-frost-wings": exclusiveOutfit("Frost wings", "fairy", "rare", recolour(shopItems.fairy.pixels, { z: "b", v: "h" })),
  "ex-rainbow-tutu": exclusiveOutfit("Rainbow tutu", "tutu", "rare", shopItems.tutu.pixels.map((row, i) => row.replace(/p/g, ["p", "b", "Y", "g", "p"][i]).replace(/P/g, "c"))),
  "ex-pearls": exclusiveOutfit("Pearl necklace", "necklace", "rare", recolour(shopItems.necklace.pixels, { v: "d", p: "b" })),
  "ex-galaxy-cape": exclusiveOutfit("Galaxy cape", "cape", "epic", recolour(shopItems.cape.pixels, { q: "n", Q: "k", Y: "w" })),
  "ex-crystal-wand": exclusiveOutfit("Crystal wand", "wand", "epic",
    heldStick([".............h", "..........b...", ".........bhb..", "........bhhhb.", ".........bhb..", ".........b.b.."], "s")),
  "ex-gold-armour": exclusiveOutfit("Golden armour", "sweater", "epic", recolour(shopItems.sweater.pixels, { m: "Y", t: "o", W: "w" })),
  "ex-phoenix-wings": exclusiveOutfit("Phoenix wings", "dragon", "legendary", recolour(shopItems.dragon.pixels, { G: "O", g: "Y", x: "C" })),
  "ex-rainbow-halo": exclusiveOutfit("Rainbow halo", "halo", "legendary", shopItems.halo.pixels.map(row => [...row].map((ch, i) => (ch === "Y" ? RAINBOW_THREADS[i % 7] : ch)).join("")))
});
// Exclusive room things.
Object.assign(decorItems, {
  "deco-treasure": { name: "Treasure chest", place: "small", price: 0, exclusive: true, rarity: "rare", w: 20, h: 14,
    draw(R, x, y, o) {
      R("#7a4a2a", x + 1, y, 18, 3); R("#9c6a3a", x + 2, y + 1, 16, 1);
      R("#e2a92e", x + 1, y + 3, 18, 3); R("#f5c542", x + 2, y + 3, 16, 2); R("#ffe08a", x + 4, y + 3, 3, 1); R("#ffe08a", x + 12, y + 4, 2, 1);
      R("#5e3a22", x, y + 5, 20, 2); R("#7a4a2a", x + 1, y + 7, 18, 7); R("#9c6a3a", x + 2, y + 8, 16, 5);
      R("#e2a92e", x + 1, y + 10, 18, 1); R("#e2a92e", x + 9, y + 7, 2, 7); R("#f5c542", x + 8, y + 9, 4, 3); R("#5e3a22", x + 9, y + 10, 2, 1);
      if (o.t && Math.sin(o.s * 3) > .5) { R("#ffffff", x + 5, y + 2, 1, 1); R("#ffffff", x + 4, y + 3, 3, 1); R("#ffffff", x + 5, y + 4, 1, 1); }
    } },
  "deco-disco": { name: "Disco ball", place: "ceiling", price: 0, exclusive: true, rarity: "epic", w: 12, h: 12,
    draw(R, x, y, o) {
      R("#8a8a96", x + 5, y, 1, 3);
      R("#6b7380", x + 3, y + 3, 6, 9); R("#6b7380", x + 2, y + 4, 8, 7); R("#6b7380", x + 1, y + 5, 10, 5);
      const turn = Math.floor(o.s * 4);
      for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) {
        if ((tx === 0 || tx === 3) && (ty === 0 || ty === 3)) continue;
        const shine = (tx + ty + turn) % 4 === 0 ? "#ffffff" : (tx + ty) % 2 ? "#cfd6e2" : "#aeb6c2";
        R(shine, x + 2 + tx * 2, y + 4 + ty * 2, 2, 2);
      }
    },
    lit(R, x, y, o) {
      const turn = Math.floor(o.s * 4), colours = ["#f3b6c5", "#9cc8ee", "#fff3b0", "#bfe6c6"];
      for (let i = 0; i < 4; i++) R(colours[(i + turn) % 4], x + 2 + ((i * 3 + turn) % 8), y + 4 + ((i * 5 + turn) % 7), 2, 2);
    } }
});
Object.assign(roomItems, {
  "wall-galaxy": { name: "Galaxy wallpaper", kind: "wall", price: 0, exclusive: true, rarity: "epic", colours: ["#3b2a5c", "#33244f", "#47336b"], stars: true, galaxy: true }
});

/* Free keys, lucky stars and sets.
   Keys: every KEY_DAYS days with all tasks done earns a key that opens a Paw box for free, so the way to more boxes is doing tasks.
   Lucky stars: each box without an Epic or Legendary adds a star. With LUCK_MAX stars the next box is guaranteed Epic or better.
   Sets: finding every piece of a set unlocks a sparkle aura around your pet. */
const KEY_DAYS = 5, LUCK_MAX = 4;
const boxSets = [
  { id: "galaxy", name: "Galaxy set", aura: "Shooting stars", items: ["ex-galaxy-cape", "coat-galaxy", "wall-galaxy", "deco-disco"] },
  { id: "rainbow", name: "Rainbow set", aura: "Rainbow sparkles", items: ["ex-rainbow-halo", "ex-rainbow-tutu", "ex-rainbow-pop"] },
  { id: "frost", name: "Frost set", aura: "Snowflakes", items: ["ex-ice-crown", "ex-frost-wings", "ex-pearls", "ex-crystal-wand"] },
  { id: "sweet", name: "Sweet set", aura: "Candy hearts", items: ["ex-bubble-bow", "ex-candy-scarf", "coat-candy", "coat-mint"] },
  { id: "golden", name: "Golden set", aura: "Golden glitter", items: ["ex-gold-armour", "coat-golden", "deco-treasure", "ex-phoenix-wings", "ex-sunflower-crown"] }
];
const earnedCount = profile => Object.keys(profile.wallet.earnedDays).length;
// Profiles from before keys existed start counting from now (with one welcome key if they've earned 5 coins).
const boxState = profile => (isRecord(profile.boxes) ? profile.boxes : { keyBase: Math.max(0, earnedCount(profile) - KEY_DAYS), keysUsed: 0, luck: 0 });
function keyInfo(profile) {
  const state = boxState(profile), days = Math.max(0, earnedCount(profile) - (Number(state.keyBase) || 0));
  const earned = Math.floor(days / KEY_DAYS), used = Number(state.keysUsed) || 0;
  return { earned, used, available: Math.max(0, earned - used), progress: days % KEY_DAYS };
}
const luckOf = profile => Math.min(LUCK_MAX, Number(boxState(profile).luck) || 0);
const setDone = (profile, set) => set.items.every(id => Object.hasOwn(profile.wallet.purchases, id));
// The aura shown around the pet: only from a finished set.
const activeAura = profile => { const set = boxSets.find(s => s.id === profile?.aura); return set && setDone(profile, set) ? set.id : ""; };

/* What's in the boxes, and opening one. */
function exclusiveThings() {
  const list = [];
  for (const [id, item] of Object.entries(shopItems)) if (item.exclusive) list.push({ id, kind: "wear", rarity: item.rarity, name: item.name });
  for (const [id, coat] of Object.entries(coats)) if (coat.exclusive) list.push({ id, kind: "coat", rarity: coat.rarity, name: coat.label + " fur" });
  for (const [id, item] of Object.entries(decorItems)) if (item.exclusive) list.push({ id, kind: "decor", rarity: item.rarity, name: item.name });
  for (const [id, item] of Object.entries(roomItems)) if (item.exclusive) list.push({ id, kind: "style", rarity: item.rarity, name: item.name });
  return list;
}
const ownsExclusive = (profile, id) => Object.hasOwn(profile.wallet.purchases, id);
// The chance of each rarity for this profile right now. Rarities that are all found drop out, so a box is never empty.
const isBig = rarity => rarity === "epic" || rarity === "legendary";
// True when the lucky stars guarantee an Epic or Legendary (and one is still there to find).
const luckyNext = profile => luckOf(profile) >= LUCK_MAX && exclusiveThings().some(thing => isBig(thing.rarity) && !ownsExclusive(profile, thing.id));
function boxChances(profile, boxId) {
  const box = boxTypes[boxId], left = exclusiveThings().filter(thing => !ownsExclusive(profile, thing.id)), lucky = luckyNext(profile);
  const open = rarityOrder.filter(rarity => left.some(thing => thing.rarity === rarity) && (!lucky || isBig(rarity)));
  const total = open.reduce((sum, rarity) => sum + box.odds[rarity], 0);
  return Object.fromEntries(open.map(rarity => [rarity, box.odds[rarity] / total]));
}
function openMysteryBox(profile, boxId, random = Math.random, { key = false } = {}) {
  const box = boxTypes[boxId];
  if (!box) return { message: "" };
  const left = exclusiveThings().filter(thing => !ownsExclusive(profile, thing.id));
  if (!left.length) return { message: "You’ve found every exclusive! 🏆" };
  if (key && (boxId !== "box-paw" || !keyInfo(profile).available)) return { message: "Keys open Paw boxes. Finish all your tasks for " + KEY_DAYS + " days to earn one." };
  if (!key && balance(profile) < box.price) return { message: "Save a few more coins for the " + box.name.toLowerCase() + "." };
  const lucky = luckyNext(profile), chances = boxChances(profile, boxId);
  let roll = random(), rarity = Object.keys(chances).pop();
  for (const [kind, chance] of Object.entries(chances)) { if (roll < chance) { rarity = kind; break; } roll -= chance; }
  const pool = left.filter(thing => thing.rarity === rarity);
  const prize = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
  // The price is stored against the prize, so coins are spent exactly once (a key costs no coins).
  const state = boxState(profile);
  profile.wallet.purchases[prize.id] = key ? 0 : box.price;
  profile.boxes = { keyBase: Number(state.keyBase) || 0, keysUsed: (Number(state.keysUsed) || 0) + (key ? 1 : 0), luck: isBig(rarity) ? 0 : Math.min(LUCK_MAX, luckOf(profile) + 1) };
  const set = boxSets.find(s => s.items.includes(prize.id));
  return { prize: prize.id, kind: prize.kind, rarity, name: prize.name, box: boxId, lucky, key,
    setDone: set && setDone(profile, set) ? set.id : "", message: "You found the " + prize.name.toLowerCase() + "!" };
}
