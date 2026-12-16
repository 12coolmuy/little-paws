/* ---------- Clock ---------- */
function refreshDate() {
  currentEnv = computeEnv();
  const key = todayKey();
  if (key === knownToday) return false;
  if (localKey(month).slice(0, 7) === knownToday.slice(0, 7)) {
    month = firstOfMonth(familyNow()); selectedDay = null;
  }
  knownToday = key;
  resetPet(); render();
  return true;
}
function onMinute() {
  checkReminder();
  if (refreshDate()) return;
  const p = activeProfile();
  if (view === "day" && p) renderClock(p);
  if (motionOff()) for (const scene of scenes.values()) paint(scene, performance.now());
}
function scheduleMinute() {
  const now = new Date();
  setTimeout(() => { onMinute(); scheduleMinute(); }, Math.max(1000, 60050 - now.getSeconds() * 1000 - now.getMilliseconds()));
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) onMinute(); });
window.addEventListener("focus", onMinute);
window.addEventListener("storage", async e => {
  if (e.key === SETTINGS_KEY) { try { settings = { ...settings, ...JSON.parse(e.newValue || "{}") }; applyTheme(); } catch { /* Keep current settings. */ } }
  if (!cloud.active && disk && (e.key === STORAGE_KEY || e.key === null)) {
    if (loadFamily()) await changeFamily(() => {});
    render();
    if (byId("family-dialog").open) renderFamilyList();
  }
});
