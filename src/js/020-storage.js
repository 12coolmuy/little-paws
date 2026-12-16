/* ---------- Saving ---------- */
let disk = null;
let data = { version: 1, profiles: [] };
// When device sync is switched on (160-sync.js), saving goes to the family account instead of this browser.
const cloud = { active: false, transact: null };
try {
  disk = window.localStorage;
  disk.setItem(STORAGE_KEY + ".check", "1");
  disk.removeItem(STORAGE_KEY + ".check");
} catch {
  disk = null;
  storageWarning("Progress lasts until you close this tab. Open the file in a regular browser to save your family.");
}
function validFamily(parsed) {
  return !!parsed && parsed.version === 1 && Array.isArray(parsed.profiles)
    && (parsed.rewards === undefined || Array.isArray(parsed.rewards)) && parsed.profiles.every(p =>
    p && typeof p.id === "string" && typeof p.name === "string" && typeof p.pet === "string"
    && Object.hasOwn(coats, p.coat) && Object.hasOwn(roleNames, p.role) && Array.isArray(p.tasks)
    && isRecord(p.days));
}
function loadFamily() {
  if (cloud.active || !disk) return false;
  try {
    const source = disk.getItem(STORAGE_KEY);
    if (source === null) { data = { version: 1, profiles: [] }; migrateFamily(data); return false; }
    const parsed = JSON.parse(source);
    if (!validFamily(parsed)) throw new Error("profile format");
    data = parsed;
    return migrateFamily(data);
  } catch {
    disk = null;
    storageWarning("Your saved family could not be read. Changes in this tab are temporary.");
    return false;
  }
}
const migratedOnOpen = loadFamily();
// Every change goes through here. `change` gets the freshest copy of the family and may run more than once
// (another tab or device may have saved in between), so it must work out its result from what it is given.
async function changeFamily(change) {
  if (cloud.active) {
    try { return await cloud.transact(change); }
    catch (error) {
      console.warn("Little Paws could not save to the family account", error);
      toast(navigator.onLine === false ? "You’re offline, so that change wasn’t saved. Try again when you’re back online."
        : "That change couldn’t be saved to your family account. Please try again.");
      render();
      return undefined;
    }
  }
  let result;
  const write = () => {
    loadFamily();
    result = change(data);
    if (disk) {
      try { disk.setItem(STORAGE_KEY, JSON.stringify(data)); }
      catch {
        disk = null;
        storageWarning("Your browser could not save these changes. They will last until you close this tab.");
      }
    }
  };
  if (disk) {
    try {
      if (navigator.locks) {
        await navigator.locks.request(STORAGE_KEY, write);
        return result;
      }
    } catch (error) {
      if (error.name !== "SecurityError" && error.name !== "NotSupportedError") throw error;
    }
  }
  write();
  return result;
}
let activeId = data.profiles[0]?.id || "";
try {
  const lastId = sessionStorage.getItem(ACTIVE_KEY);
  if (data.profiles.some(p => p.id === lastId)) activeId = lastId;
} catch { /* Selection is optional when browser storage is restricted. */ }
function selectProfile(id) {
  activeId = id;
  byId("shop-message").textContent = "";
  try { sessionStorage.setItem(ACTIVE_KEY, id); } catch { /* Current tab still has its selection. */ }
}
const activeProfile = () => data.profiles.find(p => p.id === activeId);
const totalHearts = profile => Object.values(profile.days).reduce((total, day) => total + Object.keys(day).length, 0);
const levelOf = profile => 1 + Math.floor(totalHearts(profile) / HEARTS_PER_LEVEL);
let view = activeProfile() ? "day" : "setup";
let setupReturn = "day";
let editId = "";
let previousCoat = "ginger";
let month = firstOfMonth(familyNow());
let selectedDay = null;
let familyScope = false;
let knownToday = todayKey();
let petReaction = "";
let reactionTimer = 0;
let taskToArchive = null;
let taskOwner = "";
let tryOn = "";
let lastChartKey = "";
