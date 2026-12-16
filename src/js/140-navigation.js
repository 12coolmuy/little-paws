/* ---------- Navigation ---------- */
const views = ["setup", "day", "month", "shop", "rewards", "calm", "play", "parents"];
function switchView(next) {
  if (next !== "play") stopPlay();
  view = next;
  tryOn = "";
  byId("shop-message").textContent = "";
  resetPet();
  render();
}
let shownView = "";
for (const name of ["day", "month", "shop", "rewards", "calm", "play"]) byId(name + "-tab").onclick = () => switchView(name);
// The grown-ups page asks for the parent PIN when one is set.
async function openParents() {
  if (!await askPin("The grown-ups page is for parents.")) return;
  switchView("parents");
  byId("parents-tab").focus();
}
byId("parents-tab").onclick = openParents;
document.addEventListener("keydown", e => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || view === "setup" || !byId("focus-mode").hidden || designer || playRunning()) return;
  if (e.target.closest?.("input, select, textarea, [contenteditable]") || document.querySelector("dialog[open]")) return;
  const key = e.key.toLowerCase();
  const tabs = { d: "day", m: "month", s: "shop", r: "rewards", c: "calm", a: "play" };
  if (tabs[key]) { switchView(tabs[key]); byId(tabs[key] + "-tab").focus(); }
  else if (key === "g") openParents();
  else if (key === "f") openFocus(activeId);
  else if (key === "o") openDesigner(activeId);
  else if (key === "p" && view === "day") byId("pet-button").click();
  else if (key === "y" && view === "day") byId("play-button").click();
  else if (key === "n" && view === "day") byId("task-add").click();
  else return;
  e.preventDefault();
});
function render(popId = "") {
  // Lists are rebuilt on every render, so put keyboard focus back where it was.
  const focusedId = document.activeElement?.id;
  if (!activeProfile() && data.profiles.length) selectProfile(data.profiles[0].id);
  const p = activeProfile();
  if (!p) view = "setup";
  for (const section of views) byId(section + "-view").hidden = view !== section;
  // A new screen starts at the top; refreshes of the same screen keep your place.
  if (shownView && shownView !== view) window.scrollTo({ top: 0, behavior: "auto" });
  shownView = view;
  byId("tabs").hidden = view === "setup";
  byId("family-button").hidden = view === "setup";
  byId("shortcuts").hidden = view === "setup";
  byId("setup-cancel").hidden = !p;
  byId("setup-restore").hidden = !!p;
  renderSound();
  renderSyncChip();
  if (view === "setup") { renderPreview(); return; }
  byId("family-label").textContent = p.name;
  byId("family-button").setAttribute("aria-label", "Family. Current profile: " + p.name);
  drawPortrait(byId("family-avatar"), p.coat, p.eyes, p.wallet.wearing, p.species);
  for (const name of views.slice(1)) byId(name + "-tab").setAttribute("aria-pressed", String(view === name));
  renderRewardsBadge();
  renderParentsBadge();
  if (view === "day") renderDay(p, popId);
  else if (view === "month") renderMonth();
  else if (view === "shop") renderShop(p);
  else if (view === "rewards") renderRewards(p);
  else if (view === "parents") renderParents();
  else if (view === "play") renderPlay(p);
  else renderCalm(p);
  if (designer) renderDesigner();
  if (focusedId && document.activeElement === document.body) byId(focusedId)?.focus({ preventScroll: true });
}
