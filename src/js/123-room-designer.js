/* ---------- Room designer: kids decorate their kitten's room ---------- */
// Tap a spot in the room, then pick something for it. Things can also be dragged from spot to spot.
let designer = null;
const designerTabs = ["decor", "style"];
const pct = (value, total) => (value / total * 100).toFixed(3) + "%";
const designerProfile = () => (designer ? data.profiles.find(person => person.id === designer.profileId) : null);
function openDesigner(profileId = activeId, options = {}) {
  const p = data.profiles.find(person => person.id === profileId);
  if (!p || designer) return;
  const layout = decorLayout(p.room, levelOf(p));
  const firstEmpty = ["floor-left", "front-left", "front-right", "wall-high", "ceiling", "wall-far", "sill"].find(spot => !layout[spot]);
  designer = { profileId, spot: options.spot || firstEmpty || "floor-left", tab: options.tab || "decor", preview: null, drag: null, dragged: false, returnFocus: document.activeElement };
  byId("room-mode").hidden = false;
  document.querySelector(".app").inert = true;
  byId("room-note").textContent = "";
  renderDesigner();
  byId("spot-layer").querySelector(`[data-spot="${designer.spot}"]`)?.focus({ preventScroll: true });
}
function closeDesigner() {
  if (!designer) return;
  endDrag();
  const returnTo = designer.returnFocus;
  designer = null;
  byId("room-mode").hidden = true;
  document.querySelector(".app").inert = false;
  render();
  (returnTo?.isConnected ? returnTo : byId("decorate-button"))?.focus({ preventScroll: true });
}
// The room as it would look with the thing being tried on.
function designerRoom(p) {
  const room = { ...(isRecord(p.room) ? p.room : {}) }, preview = designer.preview;
  if (preview?.kind) { if (preview.id) room[preview.kind] = preview.id; else delete room[preview.kind]; }
  else if (preview?.spot) room.spots = spotsWith(room, levelOf(p), preview.spot, preview.id);
  return room;
}
function paintDesignerRoom(p) {
  setScene(byId("room-cat"), { room: designerRoom(p), coat: p.coat, species: p.species, aura: activeAura(p), eyeColour: p.eyes, level: levelOf(p), wearing: p.wallet.wearing, blush: true,
    canSleep: false, napping: false, birthday: isBirthday(p), label: p.pet + "’s room" });
  const preview = designer.preview;
  const name = !preview ? "" : preview.kind ? (preview.id ? roomItems[preview.id].name : roomKinds.find(([kind]) => kind === preview.kind)[2]) : decorItems[preview.id]?.name || "";
  byId("room-try").textContent = name ? "Trying: " + name : "";
}
function renderDesigner() {
  const p = designerProfile();
  if (!p) { closeDesigner(); return; }
  // Lists are rebuilt on every change, so keep keyboard focus where it was.
  const focused = document.activeElement, focusedId = focused?.id, focusedSpot = focused?.dataset?.spot;
  const focusedCard = focused?.closest?.(".decor-card")?.dataset.id, onGoal = focused?.classList?.contains("goal-pick");
  const coins = balance(p), level = levelOf(p);
  byId("room-title").textContent = "Decorate " + p.pet + "’s room";
  byId("room-coins").textContent = coinsText(coins);
  const everything = [...Object.keys(decorItems), ...Object.keys(roomItems)];
  byId("room-count").textContent = "Room things " + everything.filter(id => ownsRoomThing(p, id)).length + " of " + everything.length;
  paintDesignerRoom(p);
  renderSpots(decorLayout(p.room, level));
  for (const tab of designerTabs) byId("room-tab-" + tab).setAttribute("aria-pressed", String(designer.tab === tab));
  if (designer.tab === "decor") renderDecorList(p, coins, level); else renderStyleList(p, coins);
  if (!focused?.isConnected) {
    const again = focusedSpot ? byId("spot-layer").querySelector(`[data-spot="${focusedSpot}"]`)
      : focusedId ? byId(focusedId)
      : focusedCard && onGoal ? byId("room-items").querySelector(`.decor-card[data-id="${focusedCard}"] .goal-pick`) : null;
    again?.focus({ preventScroll: true });
  }
}
// Invisible buttons over each spot in the room picture. Empty spots show a dashed outline and a plus.
function renderSpots(layout) {
  const layer = byId("spot-layer");
  layer.replaceChildren();
  for (const spot of spotOrder) {
    const id = layout[spot], [x, y, w, h] = spotRect(spot, id);
    const choice = button("spot " + (id ? "filled" : "empty"), id ? "" : "+");
    choice.dataset.spot = spot;
    Object.assign(choice.style, { left: pct(x - 1, 192), top: pct(Math.max(0, y - 1), 108), width: pct(w + 2, 192), height: pct(h + 2, 108) });
    choice.setAttribute("aria-pressed", String(designer.spot === spot));
    choice.setAttribute("aria-label", roomSpots[spot].name + ": " + (id ? decorItems[id].name : "empty"));
    choice.title = roomSpots[spot].name + (id ? " · " + decorItems[id].name : "");
    choice.onclick = () => { if (designer.dragged) return; chooseSpot(spot); };
    if (id) attachDrag(choice, spot, id);
    layer.append(choice);
  }
}
function chooseSpot(spot) {
  designer.spot = spot;
  designer.tab = "decor";
  designer.preview = null;
  renderDesigner();
  showListTop();
}
// Bring the start of the list into view (on phones the room stays pinned above it).
function showListTop() {
  const list = byId("room-catalogue"), stage = byId("room-stage");
  list.scrollTop = 0;
  const pinned = getComputedStyle(stage).display === "contents" ? stage.querySelector(".room-canvas-wrap") : stage;
  if (getComputedStyle(pinned).position !== "sticky") return;
  const gap = list.getBoundingClientRect().top - pinned.getBoundingClientRect().bottom;
  if (gap < 0) byId("room-mode").scrollBy({ top: gap - 8 });
}
function savingsBits(p, id, price, coins, info) {
  if (price - coins > 0) {
    const bar = element("span", "save-bar"), fill = element("i");
    fill.style.width = Math.max(0, 100 * coins / price) + "%";
    bar.append(fill); bar.title = coins + " of " + price + " coins saved";
    info.append(bar);
  }
  if (price - coins > 0 || p.goal === "item:" + id) info.append(goalButton(p, "item:" + id, (decorItems[id] || roomItems[id]).name));
}
function renderDecorList(p, coins, level) {
  const spot = designer.spot, where = roomSpots[spot], layout = decorLayout(p.room, level), here = layout[spot];
  byId("room-list-title").textContent = where.name;
  byId("room-list-hint").textContent = placeInfo[where.place].hint + ". Point at one to try it in the room.";
  const list = byId("room-items");
  list.replaceChildren();
  const rank = id => (id === here ? 0 : ownsRoomThing(p, id) ? 1 : decorItems[id].exclusive ? 3 : 2);
  const ids = Object.keys(decorItems).filter(id => decorItems[id].place === where.place).sort((a, b) =>
    rank(a) - rank(b) || decorItems[a].price - decorItems[b].price || decorItems[a].name.localeCompare(decorItems[b].name));
  for (const id of ids) list.append(decorCard(p, id, layout, coins, level));
}
function decorCard(p, id, layout, coins, level) {
  const item = decorItems[id], spot = designer.spot, here = layout[spot] === id;
  const at = spotOrder.find(other => layout[other] === id);
  const owned = ownsRoomThing(p, id), locked = item.unlockLevel > level, boxOnly = item.exclusive && !owned, shortfall = item.price - coins;
  const card = element("div", "decor-card" + (here ? " here" : "") + (owned ? " owned" : ""));
  card.dataset.id = id;
  const icon = element("canvas", "item-icon");
  icon.width = 64; icon.height = 64; icon.setAttribute("aria-hidden", "true");
  drawDecorIcon(icon, id, level);
  const info = element("div", "decor-info");
  const meta = here ? "In this spot" : at ? "In the room · " + roomSpots[at].name : owned ? (item.price || item.exclusive ? "Yours" : "Free") : locked ? "Unlocks at level " + item.unlockLevel : boxOnly ? "🎁 Mystery box only" : coinsText(item.price);
  const title = element("span", "shop-title", item.name);
  if (item.rarity) title.append(rarityTag(item.rarity));
  info.append(title, element("span", "item-meta", meta));
  if (!owned && !locked && !boxOnly) savingsBits(p, id, item.price, coins, info);
  const label = here ? "Put away" : owned ? (at ? "Move here" : "Put it here") : locked ? "Level " + item.unlockLevel : boxOnly ? "Box exclusive" : shortfall > 0 ? "Need " + shortfall + " more" : "Buy & place";
  const control = button(here ? "secondary" : "primary", label);
  control.id = "decor-" + id;
  control.disabled = !here && !owned && (locked || boxOnly || shortfall > 0);
  control.setAttribute("aria-label", label + " · " + item.name + " · " + meta);
  control.onclick = () => {
    control.disabled = true;
    if (here) designerChange(owner => putAwayDecor(owner, spot), "remove", control.id);
    else designerChange(owner => placeDecor(owner, spot, id), owned ? "place" : "buy", control.id);
  };
  if (!here) attachRoomPreview(card, { spot, id });
  card.append(icon, info, control);
  return card;
}
function renderStyleList(p, coins) {
  byId("room-list-title").textContent = "Walls and floor";
  byId("room-list-hint").textContent = "Wallpaper, floors, rugs, curtains and lamps. Point at one to try it in the room.";
  const list = byId("room-items");
  list.replaceChildren();
  for (const [kind, title, classicName] of roomKinds) {
    list.append(element("h4", "decor-group", title));
    list.append(styleCard(p, kind, "", classicName, coins));
    Object.entries(roomItems).filter(([id, item]) => item.kind === kind && (!item.exclusive || Object.hasOwn(p.wallet.purchases, id))).sort((a, b) => a[1].price - b[1].price || a[1].name.localeCompare(b[1].name))
      .forEach(([id, item]) => list.append(styleCard(p, kind, id, item.name, coins)));
  }
}
function styleCard(p, kind, id, name, coins) {
  const item = roomItems[id], current = roomItems[p.room?.[kind]]?.kind === kind ? p.room[kind] : "";
  const using = current === id, owned = !id || Object.hasOwn(p.wallet.purchases, id), shortfall = id && !owned ? item.price - coins : 0;
  const card = element("div", "decor-card" + (using ? " here" : "") + (owned ? " owned" : ""));
  card.dataset.id = id || "classic-" + kind;
  const icon = element("canvas", "item-icon");
  icon.width = 64; icon.height = 64; icon.setAttribute("aria-hidden", "true");
  drawRoomIcon(icon, id, kind);
  const info = element("div", "decor-info");
  const meta = using ? "In use" : owned ? (id ? "Yours" : "Free") : coinsText(item.price);
  const title = element("span", "shop-title", name);
  if (item?.rarity) title.append(rarityTag(item.rarity));
  info.append(title, element("span", "item-meta", meta));
  if (!owned) savingsBits(p, id, item.price, coins, info);
  const label = using ? "In use" : owned ? "Use" : shortfall > 0 ? "Need " + shortfall + " more" : "Buy & use";
  const control = button(using ? "secondary" : "primary", label);
  control.id = "style-" + (id || "classic-" + kind);
  control.disabled = using || shortfall > 0;
  control.setAttribute("aria-label", label + " · " + name + " · " + meta);
  control.onclick = () => {
    control.disabled = true;
    designerChange(owner => (id ? useRoomItem(owner, id, owned ? "use" : "buy") : useClassic(owner, kind)), owned ? "place" : "buy", control.id);
  };
  if (!using) attachRoomPreview(card, { kind, id });
  card.append(icon, info, control);
  return card;
}
// Pointing at a card (or tapping its picture) tries it in the room before buying.
function attachRoomPreview(card, preview) {
  const same = () => designer?.preview && designer.preview.kind === preview.kind && designer.preview.spot === preview.spot && designer.preview.id === preview.id;
  const set = value => {
    if (!designer) return;
    designer.preview = value;
    for (const other of byId("room-items").children) other.classList.toggle("trying", !!value && other === card);
    const p = designerProfile();
    if (p) paintDesignerRoom(p);
  };
  card.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") set(preview); });
  card.addEventListener("pointerleave", e => { if (e.pointerType !== "touch" && same()) set(null); });
  card.addEventListener("focusin", () => set(preview));
  card.addEventListener("focusout", e => { if (!card.contains(e.relatedTarget) && same()) set(null); });
  let pressedWith = "";
  card.addEventListener("pointerdown", e => { pressedWith = e.pointerType; });
  card.addEventListener("click", e => {
    if (e.target.closest("button") || pressedWith === "mouse") return;
    set(same() ? null : preview);
  });
}
// Every change goes through changeFamily, so coins are spent once even with two devices.
async function designerChange(change, effect, focusId = "") {
  const p = designerProfile();
  if (!p) return;
  const outcome = await changeFamily(db => {
    const owner = db.profiles.find(person => person.id === p.id);
    if (!owner) return null;
    const before = earnedBadges(owner);
    const message = change(owner);
    // A savings goal is done once the thing is yours.
    const [type, goalId] = String(owner.goal || "").split(":");
    if (type === "item" && (decorItems[goalId] || roomItems[goalId]) && ownsRoomThing(owner, goalId)) delete owner.goal;
    return { message, before, after: earnedBadges(owner) };
  });
  if (!designer) return;
  designer.preview = null;
  render();
  // The button that was pressed was disabled while saving, so give it keyboard focus back (or the spot, after a drag).
  (focusId ? byId(focusId) : byId("spot-layer").querySelector(`[data-spot="${designer.spot}"]`))?.focus({ preventScroll: true });
  if (!outcome) return;
  byId("room-note").textContent = outcome.message || "";
  const scene = scenes.get(byId("room-cat"));
  if (scene && effect !== "remove") { scene.happyUntil = performance.now() + 1500; scene.hopAt = performance.now(); emit(scene, "sparkle", effect === "buy" ? 14 : 6); }
  playSound(effect === "buy" ? "buy" : effect === "remove" ? "uncheck" : "check");
  if (effect === "buy") bump("room-wallet");
  announceBadges(outcome.before, outcome.after, byId("room-cat"));
}
/* Drag and drop: pick up a decoration in the room and drop it on another spot of the same kind. */
function attachDrag(choice, spot, id) {
  choice.addEventListener("pointerdown", e => {
    if (!designer || e.button > 0) return;
    designer.drag = { spot, id, x: e.clientX, y: e.clientY, pointerId: e.pointerId, active: false, target: "" };
    try { choice.setPointerCapture(e.pointerId); } catch { /* Dragging still works without capture. */ }
  });
  choice.addEventListener("pointermove", e => {
    const drag = designer?.drag;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      drag.active = true;
      startDrag(drag);
    }
    const ghost = byId("drag-ghost");
    ghost.style.left = e.clientX + "px";
    ghost.style.top = e.clientY + "px";
    drag.target = dropSpotAt(e.clientX, e.clientY, drag);
    for (const other of byId("spot-layer").children) other.classList.toggle("drop-target", other.dataset.spot === drag.target && drag.target !== drag.spot);
  });
  const finish = e => {
    const drag = designer?.drag;
    if (!drag || drag.pointerId !== e.pointerId) return;
    endDrag();
    if (!drag.active) return;
    // The click that follows a drag should not also pick the spot.
    designer.dragged = true;
    setTimeout(() => { if (designer) designer.dragged = false; });
    if (e.type === "pointerup" && drag.target && drag.target !== drag.spot) {
      designer.spot = drag.target;
      designerChange(owner => moveDecor(owner, drag.spot, drag.target), "place");
    }
  };
  choice.addEventListener("pointerup", finish);
  choice.addEventListener("pointercancel", finish);
}
function startDrag(drag) {
  const ghost = byId("drag-ghost");
  drawDecorIcon(ghost, drag.id, levelOf(designerProfile()));
  ghost.hidden = false;
  byId("spot-layer").classList.add("dragging");
  const place = roomSpots[drag.spot].place;
  for (const other of byId("spot-layer").children) other.classList.toggle("drop-ok", roomSpots[other.dataset.spot].place === place && other.dataset.spot !== drag.spot);
}
function endDrag() {
  if (!designer?.drag) return;
  designer.drag = null;
  byId("drag-ghost").hidden = true;
  byId("spot-layer").classList.remove("dragging");
  for (const other of byId("spot-layer").children) other.classList.remove("drop-ok", "drop-target");
}
// The nearest spot of the same kind under the pointer, measured in room pixels.
function dropSpotAt(clientX, clientY, drag) {
  const r = byId("room-cat").getBoundingClientRect();
  if (!r.width) return "";
  const x = (clientX - r.left) / r.width * 192, y = (clientY - r.top) / r.height * 108, place = roomSpots[drag.spot].place;
  let best = "", bestDistance = 24;
  for (const spot of spotOrder) {
    if (roomSpots[spot].place !== place) continue;
    const [sx, sy, w, h] = spotRect(spot, drag.id);
    const distance = Math.hypot(Math.max(sx - x, 0, x - sx - w), Math.max(sy - y, 0, y - sy - h));
    if (distance < bestDistance) { best = spot; bestDistance = distance; }
  }
  return best;
}
for (const tab of designerTabs) {
  byId("room-tab-" + tab).onclick = () => {
    if (!designer) return;
    designer.tab = tab;
    designer.preview = null;
    renderDesigner();
    showListTop();
  };
}
byId("room-close").onclick = closeDesigner;
byId("room-done").onclick = closeDesigner;
byId("room-shuffle").onclick = () => designerChange(owner => shuffleDecor(owner), "place", "room-shuffle");
byId("room-reset").onclick = async () => {
  if (!designer || !await confirmBox("Start over?", "Every decoration goes back to where it started. You keep everything you bought.", "Start over")) return;
  designerChange(owner => resetDecor(owner), "remove", "room-reset");
};
byId("room-mode").addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  e.preventDefault();
  if (designer?.drag) endDrag(); else closeDesigner();
});
// Petting works here too.
byId("room-cat").addEventListener("click", () => {
  const scene = scenes.get(byId("room-cat"));
  if (scene) { scene.purrUntil = performance.now() + 1500; emit(scene, "heart", 3); playSound("purr"); }
});
byId("decorate-button").onclick = () => openDesigner(activeId);
byId("shop-decorate").onclick = () => openDesigner(activeId);
