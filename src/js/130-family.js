/* ---------- Family ---------- */
function renderFamilyList() {
  const list = byId("family-list");
  list.replaceChildren();
  for (const p of data.profiles) {
    const row = element("div", "person");
    const pick = button("person-pick", "");
    pick.setAttribute("aria-current", String(activeId === p.id));
    const face = element("canvas", "avatar");
    face.width = 32; face.height = 26; face.setAttribute("aria-hidden", "true");
    drawPortrait(face, p.coat, p.eyes, p.wallet.wearing, p.species);
    const text = element("span");
    text.append(element("span", "person-name", p.name), element("small", "", roleNames[p.role] + " · " + p.pet + " · Level " + levelOf(p) + " · " + coinsText(balance(p))));
    pick.append(face, text);
    pick.onclick = () => {
      selectProfile(p.id); familyScope = false; selectedDay = null; resetPet(); tryOn = "";
      byId("family-dialog").close(); render(); byId("family-button").focus();
    };
    const edit = button("edit-person", "Edit");
    edit.setAttribute("aria-label", "Edit profile for " + p.name);
    edit.onclick = () => { byId("family-dialog").close(); startProfile(p.id); };
    row.append(pick, edit); list.append(row);
  }
}
byId("family-button").onclick = () => { renderFamilyList(); byId("family-dialog").showModal(); };
// Backups are plain JSON files, so progress can move to another computer or survive a cleared browser.
let pendingRestore = null;
byId("backup-save").onclick = () => {
  const backup = { app: "Little Paws", saved: new Date().toISOString(), version: data.version, profiles: data.profiles, rewards: data.rewards };
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
  const link = element("a");
  link.href = url; link.download = "little-paws-backup-" + todayKey() + ".json";
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast("Backup saved to your downloads.");
};
async function chooseBackup(e) {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!validFamily(parsed) || !parsed.profiles.length) throw new Error("not a backup");
    // A shared family account is only ever filled from a backup while it is still empty.
    if (cloud.active && data.profiles.length) {
      toast("Your family account already has profiles, so a backup can’t replace them.");
      return;
    }
    pendingRestore = parsed;
    const when = parsed.saved && !Number.isNaN(Date.parse(parsed.saved)) ? " from " + dayFormat.format(new Date(parsed.saved)) : "";
    byId("restore-text").textContent = "The backup" + when + " has " + parsed.profiles.map(p => p.name).join(", ") + ". "
      + (data.profiles.length ? "It will replace the " + plural(data.profiles.length, "profile") + " saved in this browser." : "Restore it here?");
    for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
    byId("restore-dialog").showModal();
  } catch {
    toast("That file isn’t a Little Paws backup.");
  }
}
byId("backup-file").onchange = chooseBackup;
byId("setup-backup-file").onchange = chooseBackup;
byId("restore-yes").onclick = async () => {
  if (!await askPin("Restoring a backup replaces the family, so it needs a grown-up.")) return;
  const backup = pendingRestore;
  pendingRestore = null;
  byId("restore-dialog").close();
  if (!backup) return;
  const done = await changeFamily(db => {
    if (cloud.active && db.profiles.length) return false;
    db.profiles = backup.profiles;
    if (Array.isArray(backup.rewards)) db.rewards = backup.rewards;
    migrateFamily(db);
    return true;
  });
  if (!done) { toast("Your family account already has profiles, so the backup wasn’t used."); return; }
  selectProfile(data.profiles[0].id); view = "day"; familyScope = false; selectedDay = null; resetPet();
  render(); toast("Welcome back, " + data.profiles.map(p => p.name).join(" & ") + "!");
};
byId("new-person").onclick = () => { byId("family-dialog").close(); startProfile(); };
for (const close of document.querySelectorAll("[data-close]")) close.onclick = () => close.closest("dialog").close();
