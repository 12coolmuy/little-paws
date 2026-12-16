/* ---------- Profiles ---------- */
// Animal, coat and eye pickers are built once; each choice shows a tiny portrait of the pet it makes.
for (const [id, kind] of Object.entries(speciesInfo)) {
  const label = element("label", "coat-choice");
  const input = element("input");
  input.type = "radio"; input.name = "species"; input.value = id;
  const face = element("span");
  const portrait = element("canvas");
  portrait.width = 34; portrait.height = 28; portrait.dataset.species = id; portrait.setAttribute("aria-hidden", "true");
  face.append(portrait, kind.name);
  label.append(input, face);
  byId("species-grid").append(label);
}
for (const [id, coat] of Object.entries(coats)) {
  const label = element("label", "coat-choice");
  const input = element("input");
  input.type = "radio"; input.name = "coat"; input.value = id;
  const face = element("span");
  const portrait = element("canvas");
  portrait.width = 34; portrait.height = 28; portrait.dataset.coat = id; portrait.setAttribute("aria-hidden", "true");
  face.append(portrait, coat.label);
  label.append(input, face);
  // Mystery-box coats only show up for the profiles that found them.
  if (coat.exclusive) { label.dataset.exclusive = id; label.hidden = true; }
  byId("coat-grid").append(label);
}
for (const [id, eye] of [["natural", { label: "Natural" }], ...Object.entries(eyeColours)]) {
  const label = element("label", "choice");
  const input = element("input");
  input.type = "radio"; input.name = "eyes"; input.value = id;
  const text = element("span");
  const swatch = element("i");
  swatch.style.background = eye.colour || "linear-gradient(135deg, #e0a128 50%, #5b9bd5 50%)";
  text.append(swatch, eye.label);
  label.append(input, text);
  byId("eye-choices").append(label);
}
const chosenEyes = () => (byId("profile-form").elements.eyes.value || "natural");
const chosenSpecies = () => (speciesInfo[byId("profile-form").elements.species.value] ? byId("profile-form").elements.species.value : "cat");
function renderCoatPortraits() {
  const eyes = chosenEyes() === "natural" ? "" : chosenEyes(), species = chosenSpecies(), coat = byId("profile-form").elements.coat.value || "ginger";
  for (const canvas of byId("coat-grid").querySelectorAll("canvas")) drawPortrait(canvas, canvas.dataset.coat, eyes, {}, species);
  for (const canvas of byId("species-grid").querySelectorAll("canvas")) drawPortrait(canvas, coat, eyes, {}, canvas.dataset.species);
}
function startProfile(id) {
  const p = data.profiles.find(person => person.id === id);
  if (view !== "setup") setupReturn = view;
  view = "setup";
  editId = p?.id || "";
  byId("profile-form").reset();
  byId("profile-name").setCustomValidity("");
  byId("pet-name").setCustomValidity("");
  byId("profile-name").value = p?.name || "";
  byId("pet-name").value = p?.pet || coats.ginger.name;
  byId("profile-birthday").value = p?.birthday || "";
  byId("profile-form").elements.role.value = p?.role || "child";
  previousCoat = p?.coat || "ginger";
  // Show the mystery-box coats this profile owns.
  for (const label of byId("coat-grid").querySelectorAll("[data-exclusive]")) label.hidden = !(p && Object.hasOwn(p.wallet.purchases, label.dataset.exclusive));
  if (coats[previousCoat]?.exclusive && !(p && Object.hasOwn(p.wallet.purchases, previousCoat))) previousCoat = "ginger";
  byId("profile-form").elements.coat.value = previousCoat;
  byId("profile-form").elements.species.value = speciesOf(p);
  byId("profile-form").elements.eyes.value = p?.eyes && eyeColours[p.eyes] ? p.eyes : "natural";
  byId("setup-heading").textContent = p ? "My profile" : "Meet your pet";
  byId("profile-submit").textContent = p ? "Save changes" : "Create profile";
  byId("profile-delete").hidden = !p;
  render();
  if (data.profiles.length) byId("profile-name").focus();
}
function renderPreview() {
  const form = byId("profile-form");
  if (!form.elements.coat.value) form.elements.coat.value = "ginger";
  if (!form.elements.eyes.value) form.elements.eyes.value = "natural";
  if (!form.elements.species.value) form.elements.species.value = "cat";
  const picked = form.elements.coat.value;
  const eyes = chosenEyes();
  byId("pet-preview-name").textContent = byId("pet-name").value.trim() || "Your pet";
  byId("preview-coat").textContent = speciesInfo[chosenSpecies()].name + " · " + coats[picked].label + " · " + (eyes === "natural" ? "natural" : eyeColours[eyes].label.toLowerCase()) + " eyes";
  const saved = data.profiles.find(p => p.id === editId);
  setScene(byId("preview-cat"), { room: saved?.room || {}, coat: picked, species: chosenSpecies(), eyeColour: eyes === "natural" ? "" : eyes, level: saved ? levelOf(saved) : 1,
    wearing: saved?.wallet.wearing || {}, blush: false, canSleep: false, napping: false, birthday: false, label: "" });
  renderCoatPortraits();
}
function validText(input) {
  const text = input.value.trim();
  if (!text) {
    input.setCustomValidity("Please enter at least one character.");
    input.reportValidity();
  }
  return text;
}
for (const [id, prompt] of [["profile-name","Enter your name."], ["pet-name","Give your pet a name."], ["task-name","Enter a task name."]]) {
  const field = byId(id);
  field.addEventListener("invalid", () => { if (field.validity.valueMissing) field.setCustomValidity(prompt); });
}
byId("profile-form").addEventListener("input", e => {
  if (e.target.setCustomValidity) e.target.setCustomValidity("");
  const picked = e.currentTarget.elements.coat.value;
  if (e.target.name === "coat" && !editId && byId("pet-name").value === coats[previousCoat].name) {
    byId("pet-name").value = coats[picked].name;
  }
  if (e.target.name === "coat" || e.target.name === "eyes" || e.target.name === "species") {
    const scene = scenes.get(byId("preview-cat"));
    if (scene) { scene.hopAt = performance.now(); emit(scene, "sparkle", 6); }
  }
  previousCoat = picked;
  renderPreview();
});
byId("preview-cat").addEventListener("click", () => {
  const scene = scenes.get(byId("preview-cat"));
  if (scene) { scene.purrUntil = performance.now() + 1500; emit(scene, "heart", 3); playSound("purr"); }
});
byId("profile-form").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.currentTarget;
  const name = validText(byId("profile-name"));
  if (!name) return;
  const pet = validText(byId("pet-name"));
  if (!pet) return;
  const birthday = /^\d{4}-\d{2}-\d{2}$/.test(byId("profile-birthday").value) ? byId("profile-birthday").value : "";
  const eyes = eyeColours[form.elements.eyes.value] ? form.elements.eyes.value : "";
  const details = { name, pet, role: form.elements.role.value, coat: coats[form.elements.coat.value] ? form.elements.coat.value : "ginger", species: chosenSpecies() };
  const id = editId || newId();
  const day = todayKey();
  const isNew = !editId;
  byId("profile-submit").disabled = true;
  try {
    const saved = await changeFamily(db => {
      let profile = db.profiles.find(p => p.id === id);
      if (profile) Object.assign(profile, details);
      else {
        profile = { id, ...details, days: {}, wallet: newWallet(), boxes: { keyBase: 0, keysUsed: 0, luck: 0 }, lastSeen: day, moods: {}, calm: {}, inbox: [],
          tasks: starterTasks[details.role].map(([title, when]) => ({ id: newId(), title, start: day, repeat: "daily", when })) };
        db.profiles.push(profile);
      }
      if (birthday) profile.birthday = birthday; else delete profile.birthday;
      if (eyes) profile.eyes = eyes; else delete profile.eyes;
      return true;
    });
    if (!saved) return;
    selectProfile(id); view = "day"; familyScope = false; resetPet(); render(); byId("day-tab").focus();
    if (isNew) { toast("Welcome home, " + pet + "!"); confettiBurst(byId("day-cat"), 70); playSound("level"); }
  } finally { byId("profile-submit").disabled = false; }
});
byId("setup-cancel").onclick = () => { view = setupReturn; render(); byId("family-button").focus(); };
byId("profile-delete").onclick = async () => {
  const p = data.profiles.find(person => person.id === editId);
  if (!p || !await askPin("Removing a profile needs a grown-up.")) return;
  const sure = await confirmBox("Remove " + p.name + "?", p.pet + " and all of " + p.name + "’s tasks, coins, badges and history will be deleted from this family. This can’t be undone.", "Remove profile");
  if (!sure) return;
  const id = p.id;
  await changeFamily(db => { db.profiles = db.profiles.filter(person => person.id !== id); });
  editId = "";
  if (activeId === id) activeId = data.profiles[0]?.id || "";
  if (activeId) selectProfile(activeId);
  view = data.profiles.length ? "day" : "setup";
  if (view === "setup") startProfile();
  else render();
  toast(p.name + "’s profile was removed.");
};
