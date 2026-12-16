/* ---------- Start ---------- */
// On a shared tablet a new session asks who's there (reloads in the same tab don't).
const askWhoFirst = (() => { try { return settings.askWho !== false && data.profiles.length > 1 && !sessionStorage.getItem(ACTIVE_KEY); } catch { return false; } })();
if (askWhoFirst) showWhoPicker();
render();
if (migratedOnOpen && !cloud.active) changeFamily(() => {});
scheduleMinute();
startAnimation();
initSync();
checkReminder();
// Installable app: when Little Paws is served from a website (for example GitHub Pages), it can work offline like an app.
if (location.protocol.startsWith("http") && "serviceWorker" in navigator) {
  const manifest = document.createElement("link");
  manifest.rel = "manifest"; manifest.href = "manifest.webmanifest";
  document.head.append(manifest);
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => { /* Works without it. */ }));
}
