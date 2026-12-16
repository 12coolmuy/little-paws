/* ---------- Settings, parent PIN, reminders and confirmations ---------- */
// Device settings stay on this device; the parent PIN belongs to the family so it follows sync.
let settings = { theme: "auto", reminders: { on: false, time: "18:30" }, lastReminder: "", bigText: false, easyRead: false, calmVisuals: false, readAloud: false, askWho: true };
try { settings = { ...settings, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") }; } catch { /* Defaults. */ }
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* This tab keeps them. */ } }
function applyTheme() {
  const root = document.documentElement;
  if (settings.theme === "dark" || settings.theme === "light") root.dataset.theme = settings.theme; else delete root.dataset.theme;
  const dark = settings.theme === "dark" || (settings.theme !== "light" && matchMedia?.("(prefers-color-scheme: dark)").matches);
  document.querySelector('meta[name="theme-color"]').content = dark ? "#17141c" : "#fbf7ef";
  // Comfort settings: bigger text, easy-read letters and calm visuals (no confetti, fewer animations).
  root.classList.toggle("big-text", !!settings.bigText);
  root.classList.toggle("easy-read", !!settings.easyRead);
  root.classList.toggle("calm-visuals", !!settings.calmVisuals);
  calmVisualsOn = !!settings.calmVisuals;
}
applyTheme();
matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", applyTheme);
for (const choice of document.querySelectorAll("[data-theme-choice]")) {
  choice.onclick = () => { settings.theme = choice.dataset.themeChoice; saveSettings(); applyTheme(); renderSettings(); };
}
function renderSettings() {
  for (const choice of document.querySelectorAll("[data-theme-choice]")) choice.setAttribute("aria-pressed", String(settings.theme === choice.dataset.themeChoice));
  byId("sound-toggle").checked = soundOn;
  byId("reminder-toggle").checked = !!settings.reminders.on;
  byId("reminder-time").value = settings.reminders.time || "18:30";
  byId("reminder-time-row").hidden = !settings.reminders.on;
  for (const [id, key] of comfortToggles) byId(id).checked = key === "askWho" ? settings.askWho !== false : !!settings[key];
  byId("boxes-toggle").checked = !data.boxesOff;
  byId("play-lock-toggle").checked = !!data.playAfterTasks;
  const hasPin = !!data.parentPin?.hash;
  byId("pin-status").textContent = hasPin ? "A parent PIN is set. Rewards, removing profiles and restoring backups ask for it." : "No PIN set. Anyone can manage rewards and remove profiles.";
  byId("pin-set").textContent = hasPin ? "Change PIN" : "Set a PIN";
  byId("pin-clear").hidden = !hasPin;
  byId("about-text").textContent = "Little Paws · " + (cloud.active ? "Your family is synced with your family account." : "Your family is saved in this browser.") + " Made with love for families.";
  renderSyncPanel();
}
const comfortToggles = [["big-text-toggle", "bigText"], ["easy-read-toggle", "easyRead"], ["calm-visuals-toggle", "calmVisuals"], ["read-aloud-toggle", "readAloud"], ["ask-who-toggle", "askWho"]];
for (const [id, key] of comfortToggles) {
  byId(id).onchange = e => {
    settings[key] = e.currentTarget.checked;
    saveSettings();
    applyTheme();
    if (key === "calmVisuals") startAnimation();
  };
}
byId("settings-button").onclick = () => { renderSettings(); byId("settings-dialog").showModal(); };
byId("boxes-toggle").onchange = async e => {
  const toggle = e.currentTarget, on = toggle.checked;
  if (!await askPin("Changing mystery boxes needs a grown-up.")) { toggle.checked = !on; return; }
  await changeFamily(db => { if (on) delete db.boxesOff; else db.boxesOff = true; });
  render(); renderSettings();
  toast(on ? "Mystery boxes are on." : "Mystery boxes are off. Exclusives already found stay.");
};

/* Reminders: a gentle nudge at a set time while Little Paws is open. */
byId("reminder-toggle").onchange = async e => {
  settings.reminders.on = e.currentTarget.checked;
  if (settings.reminders.on && "Notification" in window && Notification.permission === "default") {
    try { await Notification.requestPermission(); } catch { /* In-app reminders still work. */ }
  }
  saveSettings(); renderSettings();
  if (settings.reminders.on) toast("Reminders are on for " + (settings.reminders.time || "18:30") + ".");
};
byId("reminder-time").onchange = e => { settings.reminders.time = e.currentTarget.value || "18:30"; settings.lastReminder = ""; saveSettings(); };
function checkReminder() {
  if (!settings.reminders.on || !data.profiles.length) return;
  const now = familyNow(), today = todayKey();
  const [h, m] = (settings.reminders.time || "18:30").split(":").map(Number);
  if (settings.lastReminder === today || now.getHours() * 60 + now.getMinutes() < h * 60 + m) return;
  settings.lastReminder = today; saveSettings();
  const lines = data.profiles.map(p => {
    const left = tasksDue(p, today).filter(t => !Object.hasOwn(p.days[today] || {}, t.id)).length;
    return left ? p.name + " has " + plural(left, "task") + " left" : "";
  }).filter(Boolean);
  if (!lines.length) return;
  const body = lines.join(" · ") + ". Your pets are waiting!";
  toast("⏰ " + body);
  playSound("chime");
  if ("Notification" in window && Notification.permission === "granted") {
    try { new Notification("Little Paws reminder", { body, tag: "little-paws-" + today }); } catch { /* Some browsers only allow notifications from a service worker. */ }
  }
}

/* Confirmations and the parent PIN prompt return promises, so actions can simply await them. */
let confirmResolver = null;
function confirmBox(title, text, okLabel = "OK") {
  settleConfirm(false);
  return new Promise(resolve => {
    confirmResolver = resolve;
    byId("confirm-title").textContent = title;
    byId("confirm-text").textContent = text;
    byId("confirm-yes").textContent = okLabel;
    byId("confirm-dialog").showModal();
    byId("confirm-yes").focus();
  });
}
function settleConfirm(answer) {
  const resolve = confirmResolver;
  confirmResolver = null;
  if (byId("confirm-dialog").open) byId("confirm-dialog").close();
  resolve?.(answer);
}
byId("confirm-yes").onclick = () => settleConfirm(true);
byId("confirm-no").onclick = () => settleConfirm(false);
byId("confirm-dialog").addEventListener("close", () => settleConfirm(false));

async function hashPin(pin, salt) {
  const text = salt + ":" + pin;
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return "sha256:" + [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 2166136261;
  for (let round = 0; round < 2048; round++) for (const ch of text) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return "fnv:" + h.toString(16);
}
let pinMode = "verify", pinResolver = null, pinFirst = "", pinUnlockedUntil = 0;
function openPinDialog(mode, reason) {
  pinMode = mode;
  byId("pin-title").textContent = mode === "verify" ? "Grown-ups only" : "Choose a parent PIN";
  byId("pin-reason").textContent = reason;
  byId("pin-input").value = "";
  byId("pin-error").textContent = "";
  byId("pin-dialog").showModal();
  byId("pin-input").focus();
}
function askPin(reason) {
  if (!data.parentPin?.hash || pinUnlockedUntil > Date.now()) return Promise.resolve(true);
  return new Promise(resolve => {
    pinResolver = resolve;
    openPinDialog("verify", reason + " Enter the parent PIN.");
  });
}
byId("pin-dialog").addEventListener("close", () => {
  if (pinResolver) { const resolve = pinResolver; pinResolver = null; resolve(false); }
});
byId("pin-form").onsubmit = async e => {
  e.preventDefault();
  const pin = byId("pin-input").value.trim();
  if (pinMode === "verify") {
    const stored = data.parentPin;
    if (!stored?.hash || await hashPin(pin, stored.salt) === stored.hash) {
      pinUnlockedUntil = Date.now() + 5 * 60000;
      const resolve = pinResolver; pinResolver = null;
      byId("pin-dialog").close();
      resolve?.(true);
    } else {
      byId("pin-error").textContent = "That PIN isn’t right. Try again.";
      byId("pin-input").select();
    }
    return;
  }
  if (!/^\d{4,8}$/.test(pin)) { byId("pin-error").textContent = "Use 4 to 8 numbers."; return; }
  if (pinMode === "set1") { pinFirst = pin; openPinDialog("set2", "Type the same PIN again to make sure."); return; }
  if (pin !== pinFirst) { pinFirst = ""; openPinDialog("set1", "Those didn’t match. Choose a PIN with 4 to 8 numbers."); byId("pin-error").textContent = "The two PINs were different."; return; }
  const salt = newId();
  const hash = await hashPin(pin, salt);
  await changeFamily(db => { db.parentPin = { salt, hash }; });
  pinFirst = ""; pinUnlockedUntil = Date.now() + 5 * 60000;
  byId("pin-dialog").close();
  renderSettings(); toast("Parent PIN saved.");
};
byId("pin-set").onclick = async () => {
  if (!await askPin("Changing the PIN needs the current one.")) return;
  openPinDialog("set1", "Choose 4 to 8 numbers. Grown-ups will use it to manage rewards and family settings.");
};
byId("pin-clear").onclick = async () => {
  if (!await askPin("Removing the PIN needs the current one.")) return;
  await changeFamily(db => { delete db.parentPin; });
  renderSettings(); toast("Parent PIN removed.");
};
