/* ---------- Shop ---------- */
let shopFilter = "all";
const outfitIds = profile => slotList.map(([slot]) => profile.wallet.wearing[slot]).filter(id => shopItems[id]);
const outfitNames = profile => outfitIds(profile).map(id => shopItems[id].name);
function outfitLabel(profile) {
  const items = outfitNames(profile);
  const list = items.length > 1 ? items.slice(0, -1).join(", ") + " and " + items[items.length - 1] : items[0];
  return profile.pet + (items.length ? " wearing " + list : " resting on the rug");
}
function useShopItem(profile, id, action) {
  const item = shopItems[id];
  const wallet = profile.wallet;
  const owned = ownsItem(profile, id);
  if (action === "buy") {
    if (owned) return item.name + " is already in your wardrobe.";
    if (item.earn) return "Earn the badge to unlock the " + item.name.toLowerCase() + ".";
    if (item.exclusive) return "The " + item.name.toLowerCase() + " only comes from a mystery box.";
    if (balance(profile) < item.price) return "Save a few more coins for this item.";
    wallet.purchases[id] = item.price;
    wallet.wearing[item.slot] = id;
    return item.name + " is yours! " + profile.pet + " is wearing it.";
  }
  if (!owned) return "Buy this item to wear it.";
  if (action === "wear") {
    wallet.wearing[item.slot] = id;
    return profile.pet + " is wearing the " + item.name.toLowerCase() + ".";
  }
  if (wallet.wearing[item.slot] === id) delete wallet.wearing[item.slot];
  return item.name + " is in your wardrobe.";
}
function renderShopPreview(profile) {
  const wearing = { ...profile.wallet.wearing };
  const trial = shopItems[tryOn];
  if (trial) wearing[trial.slot] = tryOn;
  const names = outfitNames(profile);
  byId("shop-outfit").textContent = names.length ? names.join(" + ") : "Just fur and whiskers";
  byId("try-note").textContent = trial && profile.wallet.wearing[trial.slot] !== tryOn ? "Trying on: " + trial.name : "";
  const canvas = byId("shop-cat");
  canvas.setAttribute("aria-label", trial ? profile.pet + " trying on the " + trial.name.toLowerCase() : outfitLabel(profile));
  setScene(canvas, { room: profile.room || {}, coat: profile.coat, species: profile.species, aura: activeAura(profile), eyeColour: profile.eyes, level: levelOf(profile), wearing, blush: true, canSleep: false, napping: false, birthday: false, label: "" });
}
function setTryOn(id) {
  if (tryOn === id) return;
  tryOn = id;
  for (const row of document.querySelectorAll(".shop-item")) row.classList.toggle("trying", row.dataset.id === id);
  const p = activeProfile();
  if (p && view === "shop") renderShopPreview(p);
}
byId("shop-cat").addEventListener("click", () => {
  const scene = scenes.get(byId("shop-cat"));
  if (scene) { scene.purrUntil = performance.now() + 1500; emit(scene, "heart", 3); playSound("purr"); }
});
// Shop actions all share one path so badges, sounds and the preview stay in step.
async function shopAction(profileId, change, effect, focusId) {
  const outcome = await changeFamily(db => {
    const owner = db.profiles.find(p => p.id === profileId);
    if (!owner) return null;
    const before = earnedBadges(owner);
    const message = change(owner);
    return { message, before, after: earnedBadges(owner) };
  });
  if (!outcome) { render(); return; }
  if (view === "shop" && activeId === profileId) {
    tryOn = "";
    render();
    byId("shop-message").textContent = outcome.message;
    (byId(focusId) || byId("outfit-random")).focus({ preventScroll: true });
    const scene = scenes.get(byId("shop-cat"));
    if (scene && effect !== "remove") { scene.happyUntil = performance.now() + 1800; scene.hopAt = performance.now(); emit(scene, "sparkle", effect === "buy" ? 14 : 6); }
    if (effect === "buy") { playSound("buy"); bump("shop-wallet"); confettiBurst(byId("shop-cat"), 70); }
    else playSound(effect === "remove" ? "uncheck" : "check");
  }
  announceBadges(outcome.before, outcome.after, byId("shop-cat"));
  return outcome;
}
function renderOutfitSlots(profile) {
  const list = byId("outfit-slots");
  list.replaceChildren();
  for (const [slot, label] of slotList) {
    const id = profile.wallet.wearing[slot];
    const li = element("li");
    li.append(element("span", "slot-name", label), element("span", "slot-item" + (shopItems[id] ? "" : " empty"), shopItems[id] ? shopItems[id].name : "Nothing yet"));
    if (shopItems[id]) {
      const off = button("secondary slot-off", "Take off");
      off.id = "slot-off-" + slot;
      off.setAttribute("aria-label", "Take off the " + shopItems[id].name.toLowerCase());
      off.onclick = () => shopAction(profile.id, owner => useShopItem(owner, id, "remove"), "remove", "slot-off-" + slot);
      li.append(off);
    }
    list.append(li);
  }
  const owned = Object.keys(shopItems).filter(item => ownsItem(profile, item));
  byId("outfit-random").disabled = owned.length < 2;
  byId("outfit-clear").disabled = !outfitIds(profile).length;
}
byId("outfit-clear").onclick = () => {
  const p = activeProfile();
  shopAction(p.id, owner => { owner.wallet.wearing = {}; return owner.pet + " is back to just fur and whiskers."; }, "remove", "outfit-random");
};
byId("outfit-random").onclick = () => {
  const p = activeProfile();
  shopAction(p.id, owner => {
    const before = JSON.stringify(owner.wallet.wearing);
    for (let attempt = 0; attempt < 6; attempt++) {
      const wearing = {};
      for (const [slot] of slotList) {
        const choices = Object.keys(shopItems).filter(id => shopItems[id].slot === slot && ownsItem(owner, id));
        if (choices.length && Math.random() < .75) wearing[slot] = choices[Math.floor(Math.random() * choices.length)];
      }
      owner.wallet.wearing = wearing;
      if (JSON.stringify(wearing) !== before && Object.keys(wearing).length) break;
    }
    return "Ta-da! " + owner.pet + " tried a surprise outfit.";
  }, "wear", "outfit-random");
};
function renderShopFilters(profile) {
  const box = byId("shop-filters");
  box.replaceChildren();
  const owned = id => ownsItem(profile, id);
  const entries = [["all", "All", Object.keys(shopItems).filter(id => !shopItems[id].exclusive).length], ...slotList.map(([slot, , label]) => [slot, label, Object.values(shopItems).filter(item => item.slot === slot && !item.exclusive).length]),
    ["exclusive", "Exclusives", exclusiveThings().length], ["owned", "My wardrobe", Object.keys(shopItems).filter(owned).length]];
  for (const [id, label, count] of entries) {
    const chip = button("filter", label);
    chip.dataset.filter = id;
    chip.setAttribute("aria-pressed", String(shopFilter === id));
    chip.append(element("span", "count", String(count)));
    chip.onclick = () => { shopFilter = id; tryOn = ""; renderShop(activeProfile()); byId("shop-filters").querySelector(`[data-filter="${id}"]`).focus(); };
    box.append(chip);
  }
}
function renderShop(profile) {
  const coins = balance(profile);
  byId("shop-coins").textContent = coinsText(coins);
  byId("shop-pet-name").textContent = profile.pet;
  const regular = Object.keys(shopItems).filter(id => !shopItems[id].exclusive);
  byId("wardrobe-count").textContent = "Wardrobe " + regular.filter(id => ownsItem(profile, id)).length + " of " + regular.length;
  renderShopPreview(profile);
  renderOutfitSlots(profile);
  renderShopFilters(profile);
  const list = byId("shop-items");
  list.replaceChildren();
  if (shopFilter === "all" || shopFilter === "exclusive") list.append(boxCard(profile, coins));
  if (shopFilter === "exclusive") { renderExclusives(list, profile, coins); return; }
  const groups = slotList.filter(([slot]) => shopFilter === "all" || shopFilter === "owned" || shopFilter === slot);
  let shown = 0;
  for (const [slot, , title] of groups) {
    const items = Object.entries(shopItems).filter(([id, item]) => item.slot === slot && (shopFilter !== "owned" || ownsItem(profile, id)) && (!item.exclusive || ownsItem(profile, id)))
      .sort((a, b) => a[1].price - b[1].price || a[1].name.localeCompare(b[1].name));
    if (!items.length) continue;
    if (groups.length > 1) list.append(element("h2", "shop-category", title));
    const group = element("div", "shop-list");
    for (const [id, item] of items) group.append(shopRow(profile, id, item, coins));
    list.append(group);
    shown += items.length;
  }
  if (!shown) list.append(element("p", "muted empty-note", "Nothing in the wardrobe yet. Finish a day of tasks to earn your first coin!"));
}
function shopRow(profile, id, item, coins) {
  const owned = ownsItem(profile, id);
  const wearing = profile.wallet.wearing[item.slot] === id;
  const badge = item.earn && badgeList.find(b => b.id === item.earn);
  const action = owned ? (wearing ? "remove" : "wear") : "buy";
  const row = element("div", "shop-item" + (owned ? " owned" : "") + (tryOn === id ? " trying" : ""));
  row.dataset.id = id;
  const icon = element("canvas", "item-icon");
  icon.width = 64; icon.height = 64; icon.setAttribute("aria-hidden", "true");
  drawItemIcon(icon, id);
  const info = element("div");
  const shortfall = item.price - coins;
  const boxOnly = item.exclusive && !owned;
  const price = owned ? (wearing ? "Wearing" : "In wardrobe") : badge ? "Unlock with the “" + badge.name + "” badge" : boxOnly ? "🎁 Mystery box only" : coinsText(item.price);
  const title = element("span", "shop-title", item.name);
  if (item.rarity) title.append(rarityTag(item.rarity));
  else if (badge) title.append(element("span", "new-tag badge-tag", "BADGE"));
  else if (item.isNew && !owned) title.append(element("span", "new-tag", "NEW"));
  info.append(title, element("span", "item-meta", price));
  if (!owned && !badge && !boxOnly && shortfall > 0) {
    const bar = element("span", "save-bar"), fill = element("i");
    fill.style.width = Math.max(0, 100 * coins / item.price) + "%";
    bar.append(fill); bar.title = coins + " of " + item.price + " coins saved";
    info.append(bar);
  }
  if (!owned && !badge && !boxOnly && (shortfall > 0 || profile.goal === "item:" + id)) info.append(goalButton(profile, "item:" + id, item.name));
  const label = owned ? (wearing ? "Take off" : "Wear") : badge ? "Locked" : boxOnly ? "Box exclusive" : (shortfall > 0 ? "Need " + shortfall + " more" : "Buy & wear");
  const control = button(owned ? "secondary" : "primary", label);
  control.id = "shop-" + id;
  control.disabled = !owned && (!!badge || boxOnly || shortfall > 0);
  control.setAttribute("aria-label", label + " · " + item.name + " · " + price);
  control.onclick = async () => {
    control.disabled = true;
    const outcome = await shopAction(profile.id, owner => {
      const message = useShopItem(owner, id, action);
      if (owner.goal === "item:" + id && ownsItem(owner, id)) delete owner.goal;
      return message;
    }, action, "shop-" + id);
    if (outcome && action === "buy" && outcome.message.includes("is yours")) toast(item.name + " is in " + profile.pet + "’s wardrobe!");
  };
  attachTryOn(row, id);
  row.append(icon, info, control);
  return row;
}
// Pointing at an item (or tapping its picture) previews it before buying.
function attachTryOn(row, id) {
  row.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") setTryOn(id); });
  row.addEventListener("pointerleave", e => { if (e.pointerType !== "touch" && tryOn === id) setTryOn(""); });
  row.addEventListener("focusin", () => setTryOn(id));
  row.addEventListener("focusout", e => { if (!row.contains(e.relatedTarget) && tryOn === id) setTryOn(""); });
  let pressedWith = "";
  row.addEventListener("pointerdown", e => { pressedWith = e.pointerType; });
  row.addEventListener("click", e => {
    if (e.target.closest("button") || pressedWith === "mouse") return;
    setTryOn(tryOn === id ? "" : id);
  });
}
function goalButton(profile, goal, name) {
  const mine = profile.goal === goal;
  const pick = button("goal-pick", mine ? "🎯 My goal" : "🎯 Save for this");
  pick.setAttribute("aria-pressed", String(mine));
  pick.setAttribute("aria-label", (mine ? "Stop saving for " : "Save up for ") + name);
  pick.onclick = () => toggleGoal(profile.id, goal);
  return pick;
}
