/* ---------- Sound ---------- */
let soundOn = true;
try { soundOn = localStorage.getItem(SOUND_KEY) !== "off"; } catch { /* Sound stays on for this tab. */ }
let audio = null;
function audioContext() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  audio ||= new Audio();
  if (audio.state === "suspended") audio.resume();
  return audio;
}
function tone(freq, start, length, type = "sine", volume = .1, slideTo = 0) {
  const a = audioContext();
  if (!a) return;
  const osc = a.createOscillator(), gain = a.createGain(), t0 = a.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + length);
  gain.gain.setValueAtTime(.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + .015);
  gain.gain.exponentialRampToValueAtTime(.0001, t0 + length);
  osc.connect(gain).connect(a.destination);
  osc.start(t0); osc.stop(t0 + length + .05);
}
const sounds = {
  check() { tone(660, 0, .12, "triangle", .09); tone(990, .07, .18, "triangle", .07); },
  uncheck() { tone(520, 0, .14, "triangle", .06, 380); },
  coin() { tone(988, 0, .1, "square", .04); tone(1319, .08, .42, "square", .04); },
  level() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .28, "triangle", .08)); },
  buy() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .06, .22, "triangle", .07)); },
  meow() { tone(620, 0, .22, "sawtooth", .03, 880); tone(880, .2, .3, "sawtooth", .025, 520); },
  play() { [392, 494, 587].forEach((f, i) => tone(f, i * .1, .14, "triangle", .06)); },
  chime() { [659, 880, 1319].forEach((f, i) => tone(f, i * .18, 1.1, "sine", .06)); },
  breatheIn() { tone(330, 0, 1.6, "sine", .025, 440); },
  breatheOut() { tone(440, 0, 1.8, "sine", .02, 294); },
  highfive() { tone(523, 0, .12, "square", .04); tone(784, .1, .12, "square", .04); tone(1047, .2, .3, "triangle", .06); },
  pop() { tone(560 + Math.random() * 260, 0, .08, "sine", .12, 160); },
  tick() { tone(1400, 0, .05, "square", .03); tone(1400, .14, .05, "square", .03); },
  purr() {
    const a = audioContext();
    if (!a) return;
    const length = 1.5, buffer = a.createBuffer(1, Math.floor(a.sampleRate * length), a.sampleRate), samples = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < samples.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; samples[i] = last * 3.5; }
    const source = a.createBufferSource(), filter = a.createBiquadFilter(), gain = a.createGain(), wobble = a.createOscillator(), depth = a.createGain();
    source.buffer = buffer; filter.type = "lowpass"; filter.frequency.value = 380;
    wobble.frequency.value = 23; depth.gain.value = .22; wobble.connect(depth).connect(gain.gain);
    const t0 = a.currentTime;
    gain.gain.setValueAtTime(0, t0); gain.gain.linearRampToValueAtTime(.3, t0 + .25); gain.gain.linearRampToValueAtTime(0, t0 + length);
    source.connect(filter).connect(gain).connect(a.destination);
    source.start(t0); wobble.start(t0); source.stop(t0 + length); wobble.stop(t0 + length);
  }
};
function playSound(name) { if (soundOn) try { sounds[name](); } catch { /* Sound is a bonus. */ } }
function renderSound() { byId("sound-toggle").checked = soundOn; }
byId("sound-toggle").onchange = e => {
  soundOn = e.currentTarget.checked;
  try { localStorage.setItem(SOUND_KEY, soundOn ? "on" : "off"); } catch { /* Keep the choice for this tab. */ }
  playSound("check");
};
