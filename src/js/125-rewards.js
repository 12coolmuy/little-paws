/* ---------- Rewards ---------- */
const waitingRewards = () => data.profiles.flatMap(person => Object.entries(person.wallet.redeemed || {})
  .filter(([, entry]) => entry.status !== "given").map(([id, entry]) => ({ id, entry, person })))
  .sort((a, b) => (a.entry.day || "").localeCompare(b.entry.day || ""));
function renderRewardsBadge() {
  const count = waitingRewards().length;
  const badge = byId("rewards-badge");
  badge.hidden = !count;
  badge.textContent = String(count);
  byId("rewards-tab").setAttribute("aria-label", count ? "Rewards, " + plural(count, "reward") + " waiting" : "Rewards");
}
function renderRewards(p) {
  const coins = balance(p);
  byId("rewards-coins").textContent = coinsText(coins);
  const waiting = waitingRewards();
  byId("pending-card").hidden = !waiting.length;
  byId("pending-summary").textContent = plural(waiting.length, "treat") + " to hand over";
  const pending = byId("pending-list");
  pending.replaceChildren();
  for (const { id, entry, person } of waiting) {
    const li = element("li");
    const emoji = element("span", "reward-emoji", entry.emoji || "🎁");
    emoji.setAttribute("aria-hidden", "true");
    const who = element("span", "who", person.name + " · " + entry.title);
    who.append(element("small", "", "Swapped " + (entry.day ? dayFormat.format(dayFromKey(entry.day)) : "") + " for " + coinsText(entry.price)));
    const given = button("primary small", "Mark as given");
    given.onclick = () => markRewardGiven(person.id, id);
    const cancel = button("secondary small", "Give coins back");
    cancel.onclick = () => cancelReward(person.id, id, entry);
    li.append(emoji, who, given, cancel);
    pending.append(li);
  }
  const grid = byId("reward-grid");
  grid.replaceChildren();
  const rewards = Array.isArray(data.rewards) ? data.rewards : [];
  byId("rewards-empty").hidden = rewards.length > 0;
  for (const reward of [...rewards].sort((a, b) => a.price - b.price)) {
    const card = element("article", "reward");
    const top = element("div", "reward-top");
    const emoji = element("span", "reward-emoji", reward.emoji || "🎁");
    emoji.setAttribute("aria-hidden", "true");
    const words = element("div");
    words.append(element("h3", "", reward.title), element("span", "price", coinsText(reward.price)));
    top.append(emoji, words);
    card.append(top);
    const shortfall = reward.price - coins;
    if (shortfall > 0) {
      const bar = element("span", "save-bar"), fill = element("i");
      fill.style.width = Math.max(0, 100 * coins / reward.price) + "%";
      bar.append(fill); bar.title = coins + " of " + reward.price + " coins saved";
      card.append(bar, goalButton(p, "reward:" + reward.id, reward.title));
    }
    const redeem = button(shortfall > 0 ? "secondary" : "primary", shortfall > 0 ? "Need " + shortfall + " more" : "Swap coins");
    redeem.id = "redeem-" + reward.id;
    redeem.disabled = shortfall > 0;
    redeem.setAttribute("aria-label", (shortfall > 0 ? "Need " + shortfall + " more coins for " : "Swap " + coinsText(reward.price) + " for ") + reward.title);
    redeem.onclick = () => redeemReward(p.id, reward);
    card.append(redeem);
    grid.append(card);
  }
  const history = Object.values(p.wallet.redeemed || {}).filter(entry => entry.status === "given")
    .sort((a, b) => (b.givenDay || "").localeCompare(a.givenDay || "")).slice(0, 8);
  byId("history-card").hidden = !history.length;
  const historyList = byId("history-list");
  historyList.replaceChildren();
  for (const entry of history) {
    const li = element("li");
    const emoji = element("span", "reward-emoji", entry.emoji || "🎁");
    emoji.setAttribute("aria-hidden", "true");
    const who = element("span", "who", entry.title);
    who.append(element("small", "", "Enjoyed " + (entry.givenDay ? dayFormat.format(dayFromKey(entry.givenDay)) : "") + " · " + coinsText(entry.price)));
    li.append(emoji, who);
    historyList.append(li);
  }
}
async function redeemReward(profileId, reward) {
  const sure = await confirmBox("Swap " + coinsText(reward.price) + "?", "“" + reward.title + "” will wait here until a grown-up hands it over. The coins are set aside now.", "Swap coins");
  if (!sure) return;
  const day = todayKey();
  const outcome = await changeFamily(db => {
    const owner = db.profiles.find(p => p.id === profileId);
    const current = (db.rewards || []).find(r => r.id === reward.id);
    if (!owner || !current) return { ok: false, message: "That reward isn’t available any more." };
    if (balance(owner) < current.price) return { ok: false, message: "Save a few more coins for this reward." };
    const before = earnedBadges(owner);
    owner.wallet.redeemed[newId()] = { reward: current.id, title: current.title, emoji: current.emoji, price: current.price, day, status: "waiting" };
    if (owner.goal === "reward:" + current.id) delete owner.goal;
    return { ok: true, before, after: earnedBadges(owner), title: current.title };
  });
  if (!outcome) return;
  render();
  if (!outcome.ok) { toast(outcome.message); return; }
  playSound("buy"); bump("rewards-wallet"); confettiBurst(byId("reward-grid"), 80);
  toast("Yay! “" + outcome.title + "” is waiting for a grown-up.");
  announceBadges(outcome.before, outcome.after, byId("reward-grid"));
}
async function markRewardGiven(profileId, redeemId) {
  if (!await askPin("Only a grown-up can mark a reward as given.")) return;
  const day = todayKey();
  await changeFamily(db => {
    const entry = db.profiles.find(p => p.id === profileId)?.wallet.redeemed?.[redeemId];
    if (entry) { entry.status = "given"; entry.givenDay = day; }
  });
  render(); playSound("chime"); toast("Enjoy your treat!");
}
async function cancelReward(profileId, redeemId, entry) {
  const sure = await confirmBox("Give the coins back?", "“" + entry.title + "” will be cancelled and " + coinsText(entry.price) + " go back into the wallet.", "Give coins back");
  if (!sure) return;
  await changeFamily(db => {
    const owner = db.profiles.find(p => p.id === profileId);
    if (owner?.wallet.redeemed?.[redeemId]?.status !== "given") delete owner?.wallet.redeemed?.[redeemId];
  });
  render(); playSound("uncheck"); toast(coinsText(entry.price) + " went back into the wallet.");
}
// Managing the list of rewards is for grown-ups.
let editingRewardId = "";
function renderManageRewards() {
  const list = byId("manage-list");
  list.replaceChildren();
  for (const reward of data.rewards || []) {
    const li = element("li");
    const emoji = element("span", "reward-emoji", reward.emoji || "🎁");
    emoji.setAttribute("aria-hidden", "true");
    const name = element("span", "name", reward.title + " · " + coinsText(reward.price));
    const edit = button("secondary small", "Edit");
    edit.setAttribute("aria-label", "Edit " + reward.title);
    edit.onclick = () => {
      editingRewardId = reward.id;
      byId("reward-emoji").value = reward.emoji || "🎁"; byId("reward-name").value = reward.title; byId("reward-price").value = reward.price;
      byId("reward-form-title").textContent = "Edit reward"; byId("reward-save").textContent = "Save reward"; byId("reward-cancel-edit").hidden = false;
      byId("reward-name").focus();
    };
    const remove = button("remove", "×");
    remove.setAttribute("aria-label", "Delete " + reward.title);
    remove.onclick = async () => {
      await changeFamily(db => { db.rewards = (db.rewards || []).filter(r => r.id !== reward.id); });
      renderManageRewards(); render();
    };
    li.append(emoji, name, edit, remove);
    list.append(li);
  }
}
function resetRewardForm() {
  editingRewardId = "";
  byId("reward-form").reset();
  byId("reward-form-title").textContent = "Add a reward"; byId("reward-save").textContent = "Add reward"; byId("reward-cancel-edit").hidden = true;
}
byId("manage-rewards").onclick = async () => {
  if (!await askPin("Managing rewards is for grown-ups.")) return;
  resetRewardForm(); renderManageRewards();
  byId("reward-dialog").showModal();
};
byId("reward-cancel-edit").onclick = resetRewardForm;
byId("reward-form").onsubmit = async e => {
  e.preventDefault();
  const title = validText(byId("reward-name"));
  if (!title) return;
  const price = Math.max(1, Math.min(99, Math.round(Number(byId("reward-price").value) || 1)));
  const emoji = [...byId("reward-emoji").value.trim()].slice(0, 2).join("") || "🎁";
  const id = editingRewardId || "r-" + newId();
  await changeFamily(db => {
    if (!Array.isArray(db.rewards)) db.rewards = [];
    const existing = db.rewards.find(r => r.id === id);
    if (existing) Object.assign(existing, { title, price, emoji });
    else db.rewards.push({ id, title, price, emoji });
  });
  resetRewardForm(); renderManageRewards(); render();
  byId("reward-name").focus();
};
