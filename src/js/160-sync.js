/* ---------- Sync between devices (optional, Firebase) ---------- */
// Little Paws works fully offline. A family can also connect a free Firebase project: one family login,
// the same profiles on every device, live updates, and transactions so two devices never double-award or double-spend.
const FIREBASE_SDK = "https://www.gstatic.com/firebasejs/12.0.0/";
const CLOUD_KEY = "lapki.cloud.v1";
const CLOUD_CACHE_KEY = "lapki.cloudcache.v1";
// A site owner can bake their Firebase web config in at build time (see firebase-config.example.json).
const BUILT_IN_FIREBASE = /*__FIREBASE_CONFIG__*/null;
const sync = { config: null, fb: null, app: null, auth: null, db: null, ref: null, user: null, unsubscribe: null,
  state: "off", message: "", snapshotSeq: 0, starting: null, busy: false, error: "" };
let cloudPrefs = {};
try { cloudPrefs = JSON.parse(localStorage.getItem(CLOUD_KEY) || "{}") || {}; } catch { cloudPrefs = {}; }
if (!cloudPrefs.device) cloudPrefs.device = newId();
function saveCloudPrefs() { try { localStorage.setItem(CLOUD_KEY, JSON.stringify(cloudPrefs)); } catch { /* Sync still works for this tab. */ } }
function parseFirebaseConfig(text) {
  const config = {};
  for (const [, key, value] of String(text || "").matchAll(/["']?([A-Za-z]+)["']?\s*:\s*["']([^"']+)["']/g)) config[key] = value.trim();
  return config.apiKey && config.projectId ? config : null;
}
const toBase64Url = text => btoa(unescape(encodeURIComponent(text))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64Url = text => decodeURIComponent(escape(atob(text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4))));
// A link from another device carries the (public) Firebase web config, so nobody has to paste it twice.
(() => {
  const match = location.hash.match(/family-sync=([\w-]+)/);
  if (!match) return;
  try {
    const config = parseFirebaseConfig(fromBase64Url(match[1]));
    if (config) { cloudPrefs.config = config; saveCloudPrefs(); }
  } catch { /* Ignore a damaged link. */ }
  history.replaceState(null, "", location.pathname + location.search);
})();
sync.config = cloudPrefs.config || (BUILT_IN_FIREBASE && parseFirebaseConfig(JSON.stringify(BUILT_IN_FIREBASE))) || null;
// Show the family from the last sync straight away, even before the network answers.
(() => {
  if (!sync.config || !cloudPrefs.signedIn) return;
  try {
    const cache = JSON.parse(localStorage.getItem(CLOUD_CACHE_KEY) || "null");
    if (cache && cache.uid === cloudPrefs.uid && validFamily(cache.family)) {
      migrateFamily(cache.family);
      data = cache.family;
      familyTimeZone = data.timeZone || "";
      cloud.active = true;
      cloud.transact = cloudTransact;
      if (!data.profiles.some(p => p.id === activeId)) activeId = data.profiles[0]?.id || "";
      view = activeProfile() ? "day" : "setup";
      sync.state = "connecting";
    }
  } catch { /* Start from the local family. */ }
})();
function saveCloudCache() {
  if (!sync.user) return;
  try { localStorage.setItem(CLOUD_CACHE_KEY, JSON.stringify({ uid: sync.user.uid, family: data })); } catch { /* Cache is optional. */ }
}
function setSyncState(state, message = "") {
  sync.state = state; sync.message = message;
  renderSyncChip();
  if (byId("settings-dialog").open) renderSyncPanel();
}
const syncLabels = { connecting: "Connecting…", synced: "Synced", syncing: "Saving…", offline: "Offline", "signed-out": "Signed out", error: "Sync problem" };
function renderSyncChip() {
  const chip = byId("sync-chip");
  chip.hidden = !sync.config || view === "setup" && !cloud.active;
  const state = sync.state === "off" ? "signed-out" : sync.state;
  chip.dataset.state = state === "synced" ? "synced" : state === "syncing" || state === "connecting" ? "syncing" : state === "signed-out" ? "" : "offline";
  byId("sync-text").textContent = syncLabels[state] || "Sync";
  chip.setAttribute("aria-label", "Sync status: " + (syncLabels[state] || "off") + ". Open settings.");
}
byId("sync-chip").onclick = () => { renderSettings(); byId("settings-dialog").showModal(); };
async function loadFirebase() {
  if (sync.fb) return sync.fb;
  const modules = await Promise.all(["firebase-app", "firebase-auth", "firebase-firestore"].map(name => import(FIREBASE_SDK + name + ".js")));
  sync.fb = Object.assign({}, ...modules);
  return sync.fb;
}
async function startSync() {
  if (!sync.config) return;
  if (sync.starting) return sync.starting;
  sync.starting = (async () => {
    try {
      const fb = await loadFirebase();
      const { apiKey, authDomain, projectId, appId, storageBucket, messagingSenderId } = sync.config;
      const options = Object.fromEntries(Object.entries({ apiKey, authDomain, projectId, appId, storageBucket, messagingSenderId }).filter(([, v]) => v));
      sync.app = fb.getApps().find(app => app.name === "little-paws") || fb.initializeApp(options, "little-paws");
      sync.auth = fb.getAuth(sync.app);
      try { sync.db = fb.initializeFirestore(sync.app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) }); }
      catch { sync.db = fb.getFirestore(sync.app); }
      if (sync.config.emulatorHost) {
        // Local testing with the Firebase emulators (see README).
        fb.connectAuthEmulator(sync.auth, "http://" + sync.config.emulatorHost + ":" + (sync.config.authPort || 9099), { disableWarnings: true });
        fb.connectFirestoreEmulator(sync.db, sync.config.emulatorHost, Number(sync.config.firestorePort || 8080));
      }
      fb.onAuthStateChanged(sync.auth, onFamilyUser);
    } catch (error) {
      console.warn("Little Paws could not start sync", error);
      sync.starting = null;
      setSyncState(navigator.onLine === false ? "offline" : "error", "Couldn’t load the sync service. Check your internet connection.");
    }
  })();
  return sync.starting;
}
function onFamilyUser(user) {
  sync.user = user;
  sync.unsubscribe?.();
  sync.unsubscribe = null;
  if (!user) {
    if (cloud.active) leaveCloudMode();
    cloudPrefs.signedIn = false; saveCloudPrefs();
    setSyncState("signed-out");
    return;
  }
  cloudPrefs.signedIn = true; cloudPrefs.uid = user.uid; cloudPrefs.email = user.email || ""; saveCloudPrefs();
  sync.ref = sync.fb.doc(sync.db, "families", user.uid);
  setSyncState("connecting");
  sync.unsubscribe = sync.fb.onSnapshot(sync.ref, { includeMetadataChanges: true }, async snap => {
    const seq = ++sync.snapshotSeq;
    const meta = snap.metadata;
    if (!snap.exists()) {
      if (!meta.fromCache) await offerImport();
      return;
    }
    let family;
    try { family = await decodeFamily(snap.data()); } catch (error) { console.warn(error); }
    if (seq !== sync.snapshotSeq) return;
    if (!family) { setSyncState("error", "Your family account has data this version can’t read."); return; }
    enterCloudMode();
    migrateFamily(family);
    if (JSON.stringify(family) !== JSON.stringify(data)) applyCloudFamily(family); else saveCloudCache();
    setSyncState(meta.hasPendingWrites ? "syncing" : meta.fromCache ? (navigator.onLine === false ? "offline" : "connecting") : "synced");
  }, error => { console.warn(error); setSyncState("error", friendlySyncError(error)); });
}
function enterCloudMode() {
  if (cloud.active) return;
  cloud.active = true;
  cloud.transact = cloudTransact;
}
function leaveCloudMode() {
  cloud.active = false;
  cloud.transact = null;
  familyTimeZone = "";
  try { localStorage.removeItem(CLOUD_CACHE_KEY); } catch { /* Nothing cached. */ }
  loadFamily();
  currentEnv = computeEnv();
  knownToday = todayKey();
  if (!activeProfile()) activeId = data.profiles[0]?.id || "";
  view = activeProfile() ? "day" : "setup";
  render();
}
function applyCloudFamily(family) {
  data = family;
  familyTimeZone = data.timeZone || "";
  currentEnv = computeEnv();
  knownToday = todayKey();
  saveCloudCache();
  if (!activeProfile()) { activeId = data.profiles[0]?.id || ""; if (activeId) selectProfile(activeId); }
  if (!activeProfile()) view = "setup";
  else if (view === "setup" && !editId) view = "day";
  render();
  if (byId("family-dialog").open) renderFamilyList();
}
// The family is stored as one gzip-compressed document, so a change is a single read-and-write transaction.
async function encodeFamily(family) {
  const json = JSON.stringify(family);
  const meta = { schema: 1, size: json.length, updatedAt: sync.fb.serverTimestamp(), by: cloudPrefs.device };
  if ("CompressionStream" in window) {
    const zipped = new Uint8Array(await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
    if (zipped.length > 900000) throw new Error("The family is too large to sync.");
    return { ...meta, format: "gzip", payload: sync.fb.Bytes.fromUint8Array(zipped) };
  }
  return { ...meta, format: "json", payload: json };
}
async function decodeFamily(doc) {
  if (!doc || !doc.payload) return null;
  const json = doc.format === "gzip"
    ? await new Response(new Blob([doc.payload.toUint8Array()]).stream().pipeThrough(new DecompressionStream("gzip"))).text()
    : String(doc.payload);
  const family = JSON.parse(json);
  return validFamily(family) ? family : null;
}
async function cloudTransact(change) {
  if (!sync.fb || !sync.ref) throw new Error("Not connected to the family account yet.");
  let result, fresh;
  await sync.fb.runTransaction(sync.db, async tx => {
    const snap = await tx.get(sync.ref);
    fresh = snap.exists() ? await decodeFamily(snap.data()) : null;
    if (!fresh) throw new Error("The family account is empty or unreadable.");
    migrateFamily(fresh);
    result = change(fresh);
    tx.set(sync.ref, await encodeFamily(fresh));
  });
  sync.snapshotSeq++;
  if (JSON.stringify(fresh) !== JSON.stringify(data)) { data = fresh; familyTimeZone = data.timeZone || ""; saveCloudCache(); }
  return result;
}
// The first sign-in creates the family. A browser's own family can move in once, and only while the account is empty.
function localFamily() {
  try { const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); return validFamily(parsed) && parsed.profiles.length ? parsed : null; }
  catch { return null; }
}
let importOffered = false;
async function offerImport() {
  if (importOffered) return;
  importOffered = true;
  const local = localFamily();
  if (!local) { await createCloudFamily(null); return; }
  byId("import-text").textContent = "Your family account is empty. Move this browser’s family (" + local.profiles.map(p => p.name).join(", ")
    + ") into it? Everyone’s tasks, coins, outfits and history come along. You can only do this while the account is empty.";
  byId("import-dialog").showModal();
}
async function createCloudFamily(source) {
  const { runTransaction } = sync.fb;
  const family = source ? JSON.parse(JSON.stringify(source)) : { version: 1, profiles: [] };
  family.timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  if (source) family.importedAt = new Date().toISOString();
  migrateFamily(family);
  try {
    let created = false;
    await runTransaction(sync.db, async tx => {
      const snap = await tx.get(sync.ref);
      if (snap.exists()) return; // Someone else already set the family up: never overwrite it.
      tx.set(sync.ref, await encodeFamily(family));
      created = true;
    });
    if (created) { enterCloudMode(); applyCloudFamily(family); toast(source ? "Your family moved into the family account!" : "Your family account is ready!"); }
  } catch (error) {
    console.warn(error);
    importOffered = false;
    setSyncState("error", friendlySyncError(error));
  }
}
byId("import-yes").onclick = () => { byId("import-dialog").close(); createCloudFamily(localFamily()); };
byId("import-no").onclick = () => { byId("import-dialog").close(); createCloudFamily(null); };
const authMessages = {
  "auth/invalid-email": "That email address doesn’t look right.",
  "auth/missing-password": "Please enter a password.",
  "auth/weak-password": "Use a password with at least 6 characters.",
  "auth/email-already-in-use": "There’s already a family account with that email. Try signing in.",
  "auth/invalid-credential": "That email and password don’t match.",
  "auth/invalid-login-credentials": "That email and password don’t match.",
  "auth/wrong-password": "That email and password don’t match.",
  "auth/user-not-found": "There’s no family account with that email yet.",
  "auth/too-many-requests": "Too many tries. Please wait a minute and try again.",
  "auth/network-request-failed": "Couldn’t reach the internet. Check your connection.",
  "auth/operation-not-allowed": "Email and password sign-in isn’t switched on in this Firebase project yet."
};
function friendlySyncError(error) {
  if (authMessages[error?.code]) return authMessages[error.code];
  if (error?.code === "permission-denied") return "The family account refused the change. Check the Firestore security rules from the README.";
  if (error?.code === "unavailable") return "Couldn’t reach the family account. Check your internet connection.";
  return error?.message ? "Sync problem: " + error.message : "Something went wrong with sync.";
}
function syncField(id, label, type, value = "") {
  const field = element("label", "field", label);
  const input = element("input");
  input.id = id; input.type = type; input.value = value; input.autocomplete = type === "password" ? "current-password" : "email";
  field.append(input);
  return field;
}
function renderSyncPanel() {
  const panel = byId("sync-panel");
  panel.replaceChildren();
  const box = element("div", "sync-card");
  panel.append(box);
  if (!sync.config) {
    box.append(element("p", "muted small-text", "Use one family login on phones, tablets and computers. Setting up a free Firebase project takes about ten minutes, and the README walks you through it."));
    const steps = element("ol", "sync-steps");
    for (const step of ["Create a Firebase project and add a web app.", "Switch on Authentication → Email/Password and create a Firestore database.", "Publish the security rules from firestore.rules.", "Paste the web app’s firebaseConfig here."]) steps.append(element("li", "", step));
    const field = element("label", "field", "Firebase config");
    const area = element("textarea");
    area.id = "sync-config"; area.placeholder = 'const firebaseConfig = { apiKey: "…", authDomain: "…", projectId: "…", appId: "…" };';
    field.append(area);
    const connect = button("primary", "Connect");
    connect.onclick = () => {
      const config = parseFirebaseConfig(byId("sync-config").value);
      if (!config) { toast("That doesn’t look like a Firebase config. It needs at least apiKey and projectId."); return; }
      cloudPrefs.config = config; saveCloudPrefs(); sync.config = config;
      setSyncState("signed-out"); startSync(); renderSyncPanel();
    };
    box.append(steps, field, connect);
    return;
  }
  const status = element("div", "sync-status");
  status.dataset.state = sync.state === "synced" ? "synced" : ["syncing", "connecting"].includes(sync.state) ? "syncing" : ["offline", "error"].includes(sync.state) ? "offline" : "";
  status.append(element("i"), element("span", "", sync.user ? (syncLabels[sync.state] || "Synced") + " · " + (sync.user.email || "family account") : syncLabels[sync.state] || "Not signed in"));
  box.append(status);
  if (sync.message) box.append(element("p", "form-error", sync.message));
  if (!sync.user) {
    const row = element("div", "auth-row");
    row.append(syncField("sync-email", "Family email", "email", cloudPrefs.email || ""), syncField("sync-password", "Password", "password"));
    const actions = element("div", "row wrap gap-row");
    const signIn = button("primary", "Sign in");
    const create = button("secondary", "Create family account");
    const reset = button("file-link", "Forgot password?");
    const forget = button("file-link", "Use a different Firebase project");
    const credentials = () => [byId("sync-email").value.trim(), byId("sync-password").value];
    const run = async (task, success) => {
      if (sync.busy) return;
      sync.busy = true; sync.message = "";
      try { await startSync(); if (!sync.auth) throw new Error("Sync isn’t available right now."); await task(); if (success) toast(success); }
      catch (error) { console.warn(error); sync.message = friendlySyncError(error); renderSyncPanel(); }
      finally { sync.busy = false; }
    };
    signIn.onclick = () => run(() => { const [email, password] = credentials(); return sync.fb.signInWithEmailAndPassword(sync.auth, email, password); }, "Signed in. Fetching your family…");
    create.onclick = () => run(() => { const [email, password] = credentials(); return sync.fb.createUserWithEmailAndPassword(sync.auth, email, password); }, "Family account created!");
    reset.onclick = () => run(() => sync.fb.sendPasswordResetEmail(sync.auth, credentials()[0]), "Check your email for a link to reset the password.");
    forget.onclick = async () => {
      if (!await askPin("Changing the sync project needs a grown-up.")) return;
      delete cloudPrefs.config; saveCloudPrefs(); sync.config = null; setSyncState("off"); renderSyncPanel();
      toast("Reload the page to finish switching projects.");
    };
    actions.append(signIn, create, reset);
    box.append(element("p", "muted small-text", "Use the same email and password on every device. A grown-up should create the account."), row, actions, forget);
    return;
  }
  const zone = data.timeZone || "";
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  box.append(element("p", "muted small-text", "Family time zone: " + (zone || "not set") + ". Every device counts days on this clock, so nobody gets an extra coin by travelling."));
  const actions = element("div", "row wrap gap-row");
  if (location.protocol.startsWith("http")) {
    const share = button("secondary small", "Copy link for another device");
    share.onclick = async () => {
      const link = location.origin + location.pathname + "#family-sync=" + toBase64Url(JSON.stringify(sync.config));
      try {
        if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "Little Paws", text: "Open Little Paws and sign in to our family", url: link });
        else { await navigator.clipboard.writeText(link); toast("Link copied. Open it on the other device and sign in."); }
      } catch { prompt("Copy this link to the other device:", link); }
    };
    actions.append(share);
  }
  if (deviceZone && zone !== deviceZone) {
    const useZone = button("secondary small", "Use this device’s time zone");
    useZone.onclick = async () => {
      if (!await askPin("Changing the family time zone needs a grown-up.")) return;
      await changeFamily(db => { db.timeZone = deviceZone; });
      renderSyncPanel(); toast("Family time zone set to " + deviceZone + ".");
    };
    actions.append(useZone);
  }
  const signOut = button("secondary small", "Sign out on this device");
  signOut.onclick = async () => {
    if (!await askPin("Signing out needs a grown-up.")) return;
    await sync.fb.signOut(sync.auth);
    toast("Signed out. This browser shows its own family again.");
  };
  actions.append(signOut);
  box.append(actions);
}
byId("setup-sync").onclick = () => { renderSettings(); byId("settings-dialog").showModal(); };
function initSync() {
  byId("setup-sync-link").hidden = false;
  if (!sync.config) { renderSyncChip(); return; }
  if (sync.state === "off") sync.state = "signed-out";
  startSync();
}
window.addEventListener("online", () => { if (sync.user && sync.state === "offline") setSyncState("connecting"); });
window.addEventListener("offline", () => { if (sync.user) setSyncState("offline"); });
