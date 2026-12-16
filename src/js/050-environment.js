/* ---------- The room follows the device clock and calendar ---------- */
function mix(a, b, amount) {
  const parts = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const [x, y] = [parts(a), parts(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * amount).toString(16).padStart(2, "0")).join("");
}
function computeEnv(date = familyNow()) {
  const hour = date.getHours() + date.getMinutes() / 60;
  const m = date.getMonth() + 1, monthDay = m * 100 + date.getDate();
  const season = m === 12 || m <= 2 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "autumn";
  const part = hour < 6 || hour >= 21 ? "night" : hour < 8.5 ? "dawn" : hour < 18 ? "day" : "evening";
  const skies = { night: ["#1d2450", "#28315f", "#36406f"], dawn: ["#a3b9de", "#f2c4b8", "#ffd9ae"], day: ["#97c8de", "#acd3dc", "#c4e2dc"], evening: ["#7a80bd", "#e7a19c", "#f6c48c"] };
  const clouds = { night: "#47507f", dawn: "#fff0e6", day: "#fff8df", evening: "#ffdcc6" };
  const hills = { spring: ["#a3c8a2", "#81af97"], summer: ["#9ccb87", "#6fa97a"], autumn: ["#dcb26c", "#c4834f"], winter: ["#eef3f6", "#d4e0e8"] }[season];
  const dark = part === "night" ? .58 : part === "evening" ? .16 : 0;
  const env = { hour, part, season, night: part === "night", sky: skies[part], cloud: clouds[part],
    hillFar: mix(hills[0], "#1d2450", dark), hillNear: mix(hills[1], "#1d2450", dark), decor: {} };
  if (hour >= 6 && hour < 20.5) {
    const p = (hour - 6) / 14.5;
    env.sun = { x: Math.round(19 + p * 62), y: Math.round(50 - Math.sin(p * Math.PI) * 33), color: part === "day" ? "#fff0b1" : "#ffc98a" };
  } else {
    const p = (hour >= 20.5 ? hour - 20.5 : hour + 3.5) / 9.5;
    env.moon = { x: Math.round(21 + p * 60), y: Math.round(44 - Math.sin(p * Math.PI) * 26) };
  }
  env.decor.lights = monthDay >= 1201 || monthDay <= 106;
  env.decor.pumpkin = monthDay >= 1015 && monthDay <= 1031;
  env.decor.hearts = monthDay >= 210 && monthDay <= 214;
  env.decor.confetti = monthDay === 1231 || monthDay === 101;
  env.holiday = ({
    101: "Happy New Year! A fresh start for every pet.", 1231: "It’s New Year’s Eve! Finish the year strong.",
    214: "Happy Valentine’s Day! Share a heart with someone you love.", 1031: "Happy Halloween! Watch out for the glowing pumpkin.",
    1224: "It’s Christmas Eve! The fairy lights are on.", 1225: "Merry Christmas! The fairy lights are twinkling.",
    1226: "Happy Boxing Day! A perfect day for naps."
  })[monthDay] || "";
  const time = part === "night" ? "night" : part === "evening" ? "evening" : hour < 12 ? "morning" : "afternoon";
  env.label = capitalize(season) + " " + time;
  return env;
}
let currentEnv = computeEnv();
