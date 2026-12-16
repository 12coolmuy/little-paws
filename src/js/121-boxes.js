/* ---------- Mystery boxes in the shop ---------- */
const foundCount = profile => exclusiveThings().filter(thing => ownsExclusive(profile, thing.id)).length;
const percent = chance => (chance > 0 && chance < .01 ? "<1%" : Math.round(chance * 100) + "%");
const rarityTag = rarity => element("span", "new-tag rarity-" + rarity, rarityInfo[rarity].name.toUpperCase());
// Reveal jingles: the rarer the find, the bigger the tune.
Object.assign(sounds, {
  charge() { tone(260, 0, .7, "triangle", .045, 880); },
  revealCommon() { [659, 784, 988].forEach((f, i) => tone(f, i * .08, .3, "triangle", .07)); },
  revealRare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .07, .32, "triangle", .07)); },
  revealEpic() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .07, .3, "square", .035)); [1319, 1568, 2093].forEach((f, i) => tone(f, .32 + i * .09, .5, "sine", .06)); },
  revealLegendary() {
    [523, 523, 523].forEach((f, i) => tone(f, i * .12, .1, "square", .04)); tone(698, .38, .5, "square", .045);
    [880, 1047, 1319, 1760].forEach((f, i) => tone(f, .8 + i * .08, .7, "triangle", .06)); tone(2093, 1.15, 1.1, "sine", .05);
  }
});
// A gift box in pixels. The Paw box has a paw print, the Star box a star.
function drawBoxIcon(canvas, boxId) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const R = pen(ctx), [body, edge, ribbon, mark] = boxTypes[boxId].colours;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / 32, canvas.height / 32);
  R(edge, 5, 13, 22, 16); R(body, 6, 14, 20, 14); R(ribbon, 14, 14, 4, 14);
  R(edge, 3, 8, 26, 6); R(body, 4, 9, 24, 4); R(ribbon, 14, 8, 4, 6);
  R(ribbon, 9, 4, 5, 4); R(ribbon, 18, 4, 5, 4); R(edge, 15, 6, 2, 2); R(edge, 10, 5, 2, 2); R(edge, 20, 5, 2, 2);
  if (boxId === "box-paw") { R(mark, 8, 21, 4, 3); R(mark, 7, 18, 1, 2); R(mark, 9, 17, 1, 2); R(mark, 11, 17, 1, 2); R(mark, 12, 18, 1, 2); }
  else { R(mark, 9, 17, 1, 5); R(mark, 7, 19, 5, 1); R(mark, 8, 18, 3, 3); R(mark, 21, 21, 1, 1); R(mark, 23, 17, 1, 1); }
  ctx.restore();
}
// The prize: an outfit, a fur (shown on the pet), or a room thing.
function drawPrizeIcon(canvas, kind, id, p) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  if (kind === "wear") drawItemIcon(canvas, id);
  else if (kind === "decor") drawDecorIcon(canvas, id, p ? levelOf(p) : 1);
  else if (kind === "style") drawRoomIcon(canvas, id);
  else {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(0, 8 + 2 * (speciesInfo[speciesOf(p)].lift || 0));
    ctx.scale(2, 2);
    drawKitten(ctx, id, { eyes: "happy", tail: 0, level: 1, species: speciesOf(p), wearing: {} });
    ctx.restore();
  }
}
function thingKind(id) { return exclusiveThings().find(thing => thing.id === id); }
function boxCard(profile, coins) {
  const card = element("section", "box-card");
  const head = element("div", "row wrap section-head");
  head.append(element("h2", "", "🎁 Mystery boxes"), element("span", "muted", "Found " + foundCount(profile) + " of " + exclusiveThings().length + " exclusives"));
  card.append(head);
  if (data.boxesOff) {
    card.append(element("p", "muted", "Mystery boxes are switched off by a grown-up. Exclusives you already found are still yours."));
    return card;
  }
  card.append(element("p", "muted small-text", "Each box holds an exclusive you can’t buy anywhere else. No repeats: every box gives you something new."));
  const left = exclusiveThings().length - foundCount(profile), keys = keyInfo(profile), luck = luckOf(profile);
  // Keys come from finishing every task, so the way to more boxes is doing tasks.
  const perks = element("div", "box-perks");
  const keyBox = element("div", "box-perk");
  const keyBar = element("span", "save-bar"), keyFill = element("i");
  keyFill.style.width = (keys.progress / KEY_DAYS * 100) + "%";
  keyBar.append(keyFill);
  keyBox.append(element("strong", "", "🔑 " + plural(keys.available, "free key")),
    element("span", "muted small-text", keys.progress + " of " + KEY_DAYS + " full task days to your next key"), keyBar);
  const luckBox = element("div", "box-perk");
  const stars = element("span", "lucky-stars", "★".repeat(luck) + "☆".repeat(LUCK_MAX - luck));
  stars.setAttribute("aria-label", luck + " of " + LUCK_MAX + " lucky stars");
  const lucky = luckyNext(profile);
  luckBox.append(element("strong", "", "Lucky stars "), stars,
    element("span", "muted small-text", lucky ? "✨ Your next box is guaranteed Epic or better!" : "Every box without an Epic adds a star. At " + LUCK_MAX + " stars your next box is Epic or better."));
  luckBox.classList.toggle("lucky", lucky);
  perks.append(keyBox, luckBox);
  card.append(perks);
  const row = element("div", "box-row");
  for (const [id, box] of Object.entries(boxTypes)) {
    const tile = element("div", "box-tile" + (lucky ? " lucky" : ""));
    const icon = element("canvas", "box-icon");
    icon.width = 64; icon.height = 64; icon.setAttribute("aria-hidden", "true");
    drawBoxIcon(icon, id);
    const odds = left ? Object.entries(boxChances(profile, id)).map(([rarity, chance]) => rarityInfo[rarity].name + " " + percent(chance)).join(" · ") : "Every exclusive is found!";
    const shortfall = box.price - coins;
    const open = button("primary", !left ? "All found!" : shortfall > 0 ? "Need " + shortfall + " more" : "Open for " + coinsText(box.price));
    open.id = "open-" + id;
    open.disabled = !left || shortfall > 0;
    open.setAttribute("aria-label", open.textContent + " · " + box.name + " · chances: " + odds);
    open.onclick = () => openBox(id, open);
    tile.append(icon, element("strong", "", box.name), element("span", "item-meta", coinsText(box.price)), element("p", "box-odds", odds), open);
    if (id === "box-paw" && keys.available && left) {
      const free = button("secondary key-open", "🔑 Open free with a key");
      free.id = "open-box-key";
      free.onclick = () => openBox(id, free, true);
      tile.append(free);
    }
    row.append(tile);
  }
  card.append(row);
  return card;
}
// The "Exclusives" filter: sets first, then everything a box can hold, grouped by rarity.
function renderExclusives(list, profile, coins) {
  list.append(element("h2", "shop-category", "Sets"));
  const sets = element("div", "set-list");
  for (const set of boxSets) sets.append(setCard(profile, set));
  list.append(sets);
  const things = exclusiveThings();
  for (const rarity of rarityOrder) {
    const group = things.filter(thing => thing.rarity === rarity);
    const title = element("h2", "shop-category", rarityInfo[rarity].name + " ");
    title.append(element("span", "muted", group.filter(thing => ownsExclusive(profile, thing.id)).length + " of " + group.length));
    list.append(title);
    const rows = element("div", "shop-list");
    for (const thing of group) rows.append(thing.kind === "wear" ? shopRow(profile, thing.id, shopItems[thing.id], coins) : exclusiveRow(profile, thing));
    list.append(rows);
  }
}
// A set shows its pieces (found ones in colour) and the aura it unlocks.
function setCard(profile, set) {
  const done = setDone(profile, set), using = profile.aura === set.id && done;
  const card = element("div", "set-card" + (done ? " done" : ""));
  const found = set.items.filter(id => ownsExclusive(profile, id)).length;
  const head = element("div", "set-head");
  head.append(element("strong", "", set.name), element("span", "muted small-text", found + " of " + set.items.length));
  const pieces = element("div", "set-pieces");
  for (const id of set.items) {
    const thing = thingKind(id), piece = element("canvas", "set-piece" + (ownsExclusive(profile, id) ? "" : " missing"));
    piece.width = 64; piece.height = 64;
    piece.title = thing.name + (ownsExclusive(profile, id) ? "" : " (not found yet)");
    piece.setAttribute("aria-hidden", "true");
    drawPrizeIcon(piece, thing.kind, id, profile);
    pieces.append(piece);
  }
  const reward = element("p", "small-text set-reward", (done ? "✨ Unlocked: " : "Finish it to unlock: ") + set.aura + " around your pet");
  card.append(head, pieces, reward);
  if (done) {
    const toggle = button(using ? "secondary small" : "primary small", using ? "Turn sparkles off" : "✨ Use these sparkles");
    toggle.id = "aura-" + set.id;
    toggle.onclick = () => shopAction(profile.id, owner => {
      if (owner.aura === set.id) { delete owner.aura; return "Sparkles off."; }
      owner.aura = set.id;
      return set.aura + " are sparkling around " + owner.pet + "!";
    }, "wear", toggle.id);
    card.append(toggle);
  }
  return card;
}
// Furs and room things from boxes: use them here once found.
function exclusiveRow(profile, thing) {
  const owned = ownsExclusive(profile, thing.id), coat = thing.kind === "coat", using = coat && profile.coat === thing.id;
  const row = element("div", "shop-item" + (owned ? " owned" : ""));
  row.dataset.id = thing.id;
  const icon = element("canvas", "item-icon");
  icon.width = 64; icon.height = 64; icon.setAttribute("aria-hidden", "true");
  drawPrizeIcon(icon, thing.kind, thing.id, profile);
  const info = element("div"), title = element("span", "shop-title", thing.name);
  title.append(rarityTag(thing.rarity));
  const meta = owned ? (using ? "Your pet has this fur" : coat ? "Yours" : "Yours · for your room") : "🎁 Mystery box only";
  info.append(title, element("span", "item-meta", meta));
  const label = !owned ? "Box exclusive" : coat ? (using ? "In use" : "Use this fur") : "Decorate";
  const control = button(owned && !using ? "primary" : "secondary", label);
  control.id = "shop-" + thing.id;
  control.disabled = !owned || using;
  control.setAttribute("aria-label", label + " · " + thing.name + " · " + meta);
  control.onclick = () => {
    if (coat) shopAction(profile.id, owner => { owner.coat = thing.id; return owner.pet + " has " + thing.name.toLowerCase() + " now!"; }, "wear", control.id);
    else openDesigner(profile.id, designerSpotFor(thing));
  };
  row.append(icon, info, control);
  return row;
}
const designerSpotFor = thing => (thing.kind === "decor" ? { spot: spotOrder.find(spot => roomSpots[spot].place === decorItems[thing.id].place) } : { tab: "style" });
// Opening a box: the coins (or key) are spent inside one family change, so two devices can't spend them twice.
let boxBusy = false, prize = null;
async function openBox(boxId, control, key = false) {
  const p = activeProfile();
  if (!p || boxBusy) return;
  boxBusy = true;
  control.disabled = true;
  try {
    const outcome = await changeFamily(db => {
      const owner = db.profiles.find(person => person.id === p.id);
      if (!owner) return null;
      if (db.boxesOff) return { message: "Mystery boxes are switched off." };
      const before = earnedBadges(owner);
      return { ...openMysteryBox(owner, boxId, Math.random, { key }), before, after: earnedBadges(owner) };
    });
    render();
    if (!outcome) return;
    if (!outcome.prize) { toast(outcome.message); return; }
    playSound(key ? "chime" : "buy");
    if (!key) bump("shop-wallet");
    revealPrize(outcome);
  } finally { boxBusy = false; }
}
const revealTitles = { legendary: "WOW, LEGENDARY!", epic: "Epic find!", rare: "A rare find!", common: "Surprise!" };
const burstColours = { legendary: ["#f5c542", "#fff0b8", "#ffffff", "#f28f3b"], epic: ["#b48ee0", "#f3b6c5", "#ffffff"], rare: ["#6aa8e0", "#bfe3f0", "#ffffff"], common: ["#9cd18a", "#fff3b0"] };
// Sparks that fly out of the box (skipped when motion is turned down).
function burst(rarity) {
  const layer = byId("box-burst");
  layer.replaceChildren();
  if (motionOff()) return;
  const colours = burstColours[rarity], count = { legendary: 28, epic: 20, rare: 14, common: 10 }[rarity];
  for (let i = 0; i < count; i++) {
    const spark = element("i"), angle = (i / count) * Math.PI * 2 + Math.random() * .4, distance = 70 + Math.random() * (rarity === "legendary" ? 80 : 50);
    spark.style.setProperty("--dx", Math.round(Math.cos(angle) * distance) + "px");
    spark.style.setProperty("--dy", Math.round(Math.sin(angle) * distance) + "px");
    spark.style.setProperty("--c", colours[i % colours.length]);
    spark.style.animationDelay = Math.round(Math.random() * 120) + "ms";
    layer.append(spark);
  }
}
function revealPrize(outcome) {
  prize = outcome;
  const dialog = byId("box-dialog"), stage = byId("box-stage"), p = activeProfile();
  byId("box-title").textContent = outcome.lucky ? "Lucky stars are full…" : "Opening the " + boxTypes[outcome.box].name.toLowerCase() + "…";
  for (const id of ["box-rarity", "box-prize", "box-note"]) byId(id).textContent = "";
  byId("box-actions").hidden = true;
  byId("box-burst").replaceChildren();
  stage.className = "box-stage";
  drawBoxIcon(byId("box-canvas"), outcome.box);
  dialog.showModal();
  const still = () => !dialog.open || prize !== outcome;
  const reveal = () => {
    if (still()) return;
    drawPrizeIcon(byId("box-canvas"), outcome.kind, outcome.prize, p);
    stage.className = "box-stage revealed rarity-" + outcome.rarity;
    burst(outcome.rarity);
    byId("box-title").textContent = revealTitles[outcome.rarity];
    byId("box-rarity").textContent = rarityInfo[outcome.rarity].name;
    byId("box-rarity").className = "box-rarity rarity-" + outcome.rarity;
    byId("box-prize").textContent = "You found the " + outcome.name + "!";
    const set = boxSets.find(s => s.id === outcome.setDone);
    byId("box-note").textContent = set ? "🎉 You finished the " + set.name + "! " + set.aura + " are unlocked in Exclusives."
      : outcome.lucky ? "⭐ Your lucky stars paid off!" : outcome.key ? "🔑 Opened with a free key." : "";
    byId("box-use").textContent = { wear: "Wear it now", coat: "Try this fur", decor: "Put it in my room", style: "Use it in my room" }[outcome.kind];
    byId("box-actions").hidden = false;
    byId("box-use").focus();
    playSound("reveal" + outcome.rarity[0].toUpperCase() + outcome.rarity.slice(1));
    if (outcome.rarity === "legendary" || outcome.rarity === "epic") navigator.vibrate?.(outcome.rarity === "legendary" ? [40, 60, 40, 60, 120] : [40, 60, 80]);
  };
  // The box wiggles, then glows in the colour of what's inside, then pops open.
  if (motionOff()) { reveal(); return; }
  stage.classList.add("shaking");
  playSound("tick");
  setTimeout(() => {
    if (still()) return;
    stage.className = "box-stage charging rarity-" + outcome.rarity;
    playSound("charge");
    setTimeout(reveal, 700);
  }, 1000);
}
byId("box-use").onclick = () => {
  const outcome = prize, p = activeProfile();
  byId("box-dialog").close();
  if (!outcome || !p) return;
  if (outcome.kind === "wear") shopAction(p.id, owner => useShopItem(owner, outcome.prize, "wear"), "wear", "shop-" + outcome.prize);
  else if (outcome.kind === "coat") shopAction(p.id, owner => { owner.coat = outcome.prize; return owner.pet + " has " + outcome.name.toLowerCase() + " now!"; }, "wear", "");
  else openDesigner(p.id, designerSpotFor({ id: outcome.prize, kind: outcome.kind }));
};
byId("box-close").onclick = () => byId("box-dialog").close();
byId("box-dialog").addEventListener("close", () => {
  byId("box-burst").replaceChildren();
  if (!prize) return;
  const done = prize;
  prize = null;
  confettiBurst(byId("shop-cat"), done.rarity === "legendary" ? 140 : done.rarity === "epic" ? 90 : 60);
  announceBadges(done.before, done.after, byId("shop-cat"));
});
