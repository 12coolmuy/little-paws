/* ---------- Focus sounds and read-aloud ---------- */
// Steady background sound helps many children (especially with ADHD) settle and focus.
// Everything is generated on the device, so it works offline.
const ambientNames = { brown: "Brown noise", rain: "Rain", ocean: "Ocean waves", purr: "Purring kitten" };
let ambient = null;
function noiseBuffer(a, seconds, brown) {
  const buffer = a.createBuffer(1, Math.floor(a.sampleRate * seconds), a.sampleRate), samples = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < samples.length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) { last = (last + .02 * white) / 1.02; samples[i] = last * 3.5; } else samples[i] = white * .5;
  }
  return buffer;
}
function playAmbient(name) {
  stopAmbient();
  const a = audioContext();
  if (!a || !ambientNames[name]) return;
  const source = a.createBufferSource(), filter = a.createBiquadFilter(), gain = a.createGain(), nodes = [source];
  source.buffer = noiseBuffer(a, 4, name !== "rain");
  source.loop = true;
  const wobble = (rate, depth) => {
    const lfo = a.createOscillator(), amount = a.createGain();
    lfo.frequency.value = rate; amount.gain.value = depth;
    lfo.connect(amount).connect(gain.gain); lfo.start();
    nodes.push(lfo);
  };
  if (name === "rain") { filter.type = "bandpass"; filter.frequency.value = 2400; filter.Q.value = .5; gain.gain.value = .2; }
  else if (name === "ocean") { filter.type = "lowpass"; filter.frequency.value = 650; gain.gain.value = .3; wobble(.11, .24); }
  else if (name === "purr") { filter.type = "lowpass"; filter.frequency.value = 380; gain.gain.value = .28; wobble(23, .2); }
  else { filter.type = "lowpass"; filter.frequency.value = 900; gain.gain.value = .32; }
  source.connect(filter).connect(gain).connect(a.destination);
  source.start();
  ambient = { name, nodes, gain };
  renderAmbientControls();
}
function stopAmbient() {
  if (!ambient) return;
  for (const node of ambient.nodes) { try { node.stop(); } catch { /* Already stopped. */ } }
  try { ambient.gain.disconnect(); } catch { /* Already disconnected. */ }
  ambient = null;
  renderAmbientControls();
}
function renderAmbientControls() {
  for (const choice of document.querySelectorAll("[data-ambient]")) choice.setAttribute("aria-pressed", String(ambient?.name === choice.dataset.ambient));
  const status = byId("sound-status");
  if (status) status.textContent = ambient ? "Playing: " + ambientNames[ambient.name] + ". Tap it again to stop." : "Nothing playing.";
  const focusSound = byId("focus-sound");
  if (focusSound) focusSound.textContent = "🎧 " + (ambient ? ambientNames[ambient.name] : "Sounds: off");
}
// Read-aloud helps children who are still learning to read.
function speak(text) {
  if (!("speechSynthesis" in window) || !text) return false;
  speechSynthesis.cancel();
  const words = new SpeechSynthesisUtterance(text);
  words.lang = "en-GB"; words.rate = .92; words.pitch = 1.1;
  speechSynthesis.speak(words);
  return true;
}
