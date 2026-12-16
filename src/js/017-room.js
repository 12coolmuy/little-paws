/* ---------- The kitten's room: wallpaper, floors, rugs, curtains, lamps and decorations ---------- */
// Colours: wallpapers [base, stripe, highlight], floors [skirting, shadow, boards, lines],
// rugs [edge, body, shine, line] and curtains [cloth, fold, light].
const classicWall = ["#f5dfbf", "#f0d5b4", "#fae7cc"], classicRug = ["#bc978e", "#d0a5ab", "#edc7c8", "#be969f"];
const classicFloor = ["#e4bb95", "#c7957a", "#efd3ab", "#dfbd99"];
const rainbowStripes = ["#e98a8a", "#f2b06f", "#f2d36f", "#9cd18a", "#86b8e0", "#b39ddb"];

// Pixel rows such as "..aa.." with a colour for each letter. Runs of one colour become one rectangle.
function sprite(R, x, y, rows, colours) {
  rows.forEach((row, dy) => {
    for (let start = 0, dx = 1; dx <= row.length; dx++) {
      if (dx < row.length && row[dx] === row[start]) continue;
      const colour = colours[row[start]];
      if (colour) R(colour, x + start, y + dy, dx - start, 1);
      start = dx;
    }
  });
}
const STAR_ROWS = [".....o.....", "....ooo....", "....ooo....", "ooooooooooo", ".ooooooooo.", "..ooooooo..", "..ooooooo..", ".oooo.oooo.", ".ooo...ooo.", "oo.......oo"];
const MOON_ROWS = ["....oooo..", "..ooooo...", ".ooooo....", ".oooo.....", "oooo......", "oooo......", "oooo......", ".oooo.....", ".ooooo....", "..ooooo...", "....oooo.."];
const starShape = (R, cx, cy, colour) => sprite(R, cx - 5, cy - 4, STAR_ROWS, { o: colour });
function clockHand(R, cx, cy, turn, length, colour) {
  const angle = turn * Math.PI * 2;
  for (let i = 1; i <= length; i++) R(colour, Math.round(cx - .5 + Math.sin(angle) * i), Math.round(cy - .5 - Math.cos(angle) * i), 1, 1);
}
function lavaBlobs(R, o, colour) {
  const a = 51 + Math.round((Math.sin(o.s * .7) + 1) * 6), b = 51 + Math.round((Math.sin(o.s * .5 + 2) + 1) * 6.5);
  R(colour, 182, a, 3, 3); R(colour, 183, a - 1, 1, 1); R(colour, 185, b, 2, 3);
}

// The lamp in the far corner lights the room at night. glow is [x, y, "r,g,b"].
const classicLamp = {
  name: "Floor lamp", glow: [184, 36, "255,212,135"],
  draw(R, o) {
    R("#8a6f62",183,40,2,36); R("#8a6f62",179,75,10,3);
    const shade = o.env.night ? "#ffe9a8" : "#f3d9a6";
    R(shade,180,28,8,3); R(shade,179,31,10,3); R(shade,178,34,12,4); R("#c99e6a",178,38,12,1);
  },
  lit(R) { R("#ffe9a8",180,28,8,3); R("#ffe9a8",179,31,10,3); R("#fff1c4",178,34,12,4); }
};
const mushroomSpots = [[181,40,2],[186,39,2],[187,44,2],[178,44,2],[183,43,2]];

// Things that change the whole room. Bought once, then swapped freely.
const roomItems = {
  "wall-mint": { name: "Mint stripes", kind: "wall", price: 3, colours: ["#dcefe1", "#cde5d5", "#ebf6ee"] },
  "wall-lavender": { name: "Lavender dream", kind: "wall", price: 3, colours: ["#ebe1f4", "#ddd0ec", "#f4eefa"] },
  "wall-sky": { name: "Sky blue", kind: "wall", price: 4, colours: ["#d8e9f5", "#c7deef", "#e8f2fa"] },
  "wall-candy": { name: "Candy stripes", kind: "wall", price: 4, colours: ["#fbe3ea", "#f4cbd9", "#fdf1f5"] },
  "wall-stars": { name: "Starry wallpaper", kind: "wall", price: 6, colours: ["#2f3766", "#283060", "#3a4378"], stars: true },
  "floor-cherry": { name: "Cherry boards", kind: "floor", price: 4, colours: ["#c98f6a", "#8f5b45", "#b97c5a", "#a66a4c"] },
  "floor-cloud": { name: "Cloud carpet", kind: "floor", price: 4, pattern: "carpet", colours: ["#cfe0ef", "#a6bfd8", "#dbe9f5", "#f8fbff"] },
  "floor-checker": { name: "Checker tiles", kind: "floor", price: 5, pattern: "checker", colours: ["#e9dff1", "#b9a6cf", "#f6f1fa", "#d6c8e6"] },
  "floor-meadow": { name: "Meadow floor", kind: "floor", price: 6, pattern: "grass", colours: ["#8fb87e", "#6f935f", "#a8cf95", "#86b574"] },
  "rug-ocean": { name: "Ocean rug", kind: "rug", price: 3, colours: ["#5f89a9", "#8cb6d6", "#cfe3f3", "#6f99b9"] },
  "rug-meadow": { name: "Meadow rug", kind: "rug", price: 3, colours: ["#6f935f", "#9cc38b", "#d6ebc9", "#7fa36f"] },
  "rug-sunny": { name: "Sunny rug", kind: "rug", price: 4, colours: ["#c9962e", "#f0c75e", "#fbe7a8", "#d9a63e"] },
  "rug-rainbow": { name: "Rainbow rug", kind: "rug", price: 6, rainbow: true, colours: ["#8f7fb8", "#f2a6a6", "#fbe7a8", "#8f7fb8"] },
  "curtains-pink": { name: "Pink curtains", kind: "curtains", price: 3, colours: ["#f3b6c5", "#e092a8", "#fbd5df"] },
  "curtains-blue": { name: "Blue curtains", kind: "curtains", price: 3, colours: ["#9cc4e4", "#78a4cb", "#cfe3f3"] },
  "curtains-sunny": { name: "Sunny curtains", kind: "curtains", price: 4, dots: true, colours: ["#f5d46e", "#ddb64a", "#fff8dc"] },
  "curtains-stars": { name: "Starry curtains", kind: "curtains", price: 5, stars: true, colours: ["#3a4378", "#2c3463", "#4d5894"] },
  "lamp-mushroom": { name: "Mushroom lamp", kind: "lamp", price: 4, glow: [184, 44, "255,170,150"],
    draw(R, o) {
      R("#efe3cf",182,48,4,27); R("#d9c9b0",185,48,1,27); R("#b9a58c",179,75,10,3);
      const cap = o.env.night ? "#f08a7a" : "#d9534f";
      R(cap,180,38,8,2); R(cap,178,40,12,3); R(cap,176,43,16,4); R("#b23f3c",176,47,16,1);
      for (const [x, y, w] of mushroomSpots) R("#fff4e6", x, y, w, 2);
    },
    lit(R) { R("#ffb4a3",180,38,8,2); R("#ffb4a3",178,40,12,3); R("#ffb4a3",176,43,16,4); for (const [x, y, w] of mushroomSpots) R("#fffaf2", x, y, w, 2); } },
  "lamp-star": { name: "Star lamp", kind: "lamp", price: 5, glow: [184, 33, "255,236,150"],
    draw(R, o) { R("#8a6f62",183,38,2,38); R("#8a6f62",179,75,10,3); starShape(R, 184, 33, o.env.night ? "#fff3b0" : "#f5c542"); },
    lit(R) { starShape(R, 184, 33, "#fff7cf"); } },
  "lamp-moon": { name: "Moon lamp", kind: "lamp", price: 5, glow: [182, 34, "214,226,255"],
    draw(R, o) { R("#8a6f62",183,41,2,35); R("#8a6f62",179,75,10,3); R("#8a6f62",182,39,3,2); sprite(R, 179, 28, MOON_ROWS, { o: o.env.night ? "#fdf8e4" : "#efe6c2" }); },
    lit(R) { sprite(R, 179, 28, MOON_ROWS, { o: "#ffffff" }); } },
  "lamp-lava": { name: "Lava lamp", kind: "lamp", price: 6, glow: [184, 60, "255,140,200"],
    draw(R, o) {
      R("#6b6f86",181,47,6,3); R("#8b8fa6",182,47,4,1);
      R(o.env.night ? "#e3b6ff" : "#c9a0e8",180,50,8,18); R("#b48ee0",181,50,1,18);
      lavaBlobs(R, o, o.env.night ? "#ffb070" : "#f28f3b");
      R("#6b6f86",179,68,10,10); R("#8b8fa6",180,68,8,2); R("#555970",179,76,10,2);
    },
    lit(R, o) { R("#f0d4ff",180,50,8,18); lavaBlobs(R, o, "#ffc68a"); } }
};
// [kind, group title, name of the free classic look]
const roomKinds = [["wall", "Wallpaper", "Classic stripes"], ["floor", "Floor", "Honey boards"], ["rug", "Rug", "Rose rug"], ["curtains", "Curtains", "No curtains"], ["lamp", "Lamp", "Floor lamp"]];
const lampFor = room => (roomItems[room?.lamp]?.kind === "lamp" ? roomItems[room.lamp] : classicLamp);

// Spots for decorations. Wall things are centred on (cx, cy); the others stand on `bottom` or hang from `top`.
const roomSpots = {
  ceiling: { place: "ceiling", name: "Ceiling", cx: 145, top: 0 },
  "wall-high": { place: "wall", name: "Wall above your pet", cx: 113, cy: 18 },
  "wall-right": { place: "wall", name: "Picture wall", cx: 142, cy: 23 },
  "wall-far": { place: "wall", name: "Wall corner", cx: 175, cy: 14 },
  sill: { place: "sill", name: "Windowsill", cx: 48, bottom: 63 },
  "floor-left": { place: "tall", name: "Left corner", cx: 21, bottom: 86 },
  "floor-right": { place: "tall", name: "Right corner", cx: 161, bottom: 74 },
  "front-left": { place: "small", name: "Front left", cx: 20, bottom: 106 },
  "front-right": { place: "small", name: "Front right", cx: 170, bottom: 106 }
};
const spotOrder = Object.keys(roomSpots);
// size: the outline shown for an empty spot; max: the biggest thing that fits.
const placeInfo = {
  wall: { size: [18, 18], max: [26, 22], hint: "Pictures and things for the wall" },
  sill: { size: [12, 11], max: [16, 14], hint: "Little things for the windowsill" },
  tall: { size: [24, 36], max: [30, 46], hint: "Big things for the corners" },
  small: { size: [22, 14], max: [28, 20], hint: "Toys and cosy things for the floor" },
  ceiling: { size: [60, 8], max: [92, 14], hint: "Things that hang from the ceiling" }
};
const LANTERNS = [[8, 3, "#f08a3c", "#d96f28", "#ffd9a8"], [35, 1, "#e46a6a", "#c94f5a", "#ffc4b8"], [62, 3, "#f5c542", "#e2a92e", "#fff0b8"]];
const sagOf = (i, width, depth) => Math.round(depth * Math.sin(i / (width - 1) * Math.PI));

// Decorations: draw(R, x, y, o) paints at the top-left corner (x, y). o holds the time (t, s), env and scene.
// Optional lit(R, x, y, o) paints the parts that glow at night.
const decorItems = {
  "deco-picture": { name: "Flower picture", place: "wall", price: 0, starter: true, w: 18, h: 22,
    draw(R, x, y, o) {
      // A star joins the picture at level 3 and the frame turns gold at level 8.
      const gold = o.scene.level >= 8;
      R(gold ? "#d9a93c" : "#b08b7f", x, y, 18, 22); R("#fff4dd", x + 2, y + 2, 14, 18);
      if (gold) { R("#f5d27a", x, y, 18, 1); R("#f5d27a", x, y, 1, 22); }
      R("#80a891", x + 8, y + 11, 1, 6); R("#d49b9f", x + 6, y + 7, 6, 5); R("#e7b866", x + 8, y + 8, 2, 2);
      if (o.scene.level >= 3) { R("#e7aa71", x + 7, y + 5, 4, 2); R("#f4ca79", x + 8, y + 4, 2, 4); }
    } },
  "deco-clock": { name: "Wall clock", place: "wall", price: 3, w: 16, h: 16,
    draw(R, x, y, o) {
      // It shows the family's real time.
      R("#8a6150", x + 5, y, 6, 16); R("#8a6150", x, y + 5, 16, 6); R("#8a6150", x + 2, y + 1, 12, 14); R("#8a6150", x + 1, y + 2, 14, 12);
      R("#fff8ea", x + 5, y + 1, 6, 14); R("#fff8ea", x + 1, y + 5, 14, 6); R("#fff8ea", x + 3, y + 2, 10, 12); R("#fff8ea", x + 2, y + 3, 12, 10);
      R("#c99e6a", x + 7, y + 2, 2, 1); R("#c99e6a", x + 13, y + 7, 1, 2); R("#c99e6a", x + 7, y + 13, 2, 1); R("#c99e6a", x + 2, y + 7, 1, 2);
      const now = o.time();
      clockHand(R, x + 8, y + 8, (now.getHours() % 12 + now.getMinutes() / 60) / 12, 3, "#4a3a40");
      clockHand(R, x + 8, y + 8, now.getMinutes() / 60, 5, "#c4556b");
      R("#4a3a40", x + 7, y + 7, 2, 2);
    } },
  "deco-rainbow": { name: "Rainbow poster", place: "wall", price: 2, w: 16, h: 20,
    draw(R, x, y) {
      R("#e4d8cc", x, y + 1, 16, 19); R("#fffaf2", x + 1, y + 2, 14, 17);
      ["#e46a6a", "#f2a65a", "#f5d76e", "#7cc58a", "#6aa8e0"].forEach((colour, i) => {
        R(colour, x + 2 + i, y + 5 + i, 12 - 2 * i, 1); R(colour, x + 2 + i, y + 5 + i, 1, 9 - i); R(colour, x + 13 - i, y + 5 + i, 1, 9 - i);
      });
      R("#ffffff", x + 1, y + 12, 6, 3); R("#ffffff", x + 9, y + 12, 6, 3); R("#e3e9f2", x + 1, y + 15, 6, 1); R("#e3e9f2", x + 9, y + 15, 6, 1);
      R("#d9667f", x + 7, y, 2, 2);
    } },
  "deco-fish-picture": { name: "Fish picture", place: "wall", price: 2, w: 20, h: 14,
    draw(R, x, y) {
      R("#8a6150", x, y, 20, 14); R("#bfe3f0", x + 1, y + 1, 18, 12); R("#94cbe0", x + 1, y + 8, 18, 5); R("#e8d3a1", x + 1, y + 12, 18, 1);
      R("#5e8a72", x + 15, y + 7, 1, 5); R("#7aa874", x + 16, y + 8, 1, 4); R("#5e8a72", x + 3, y + 9, 1, 3);
      R("#f08a3c", x + 6, y + 5, 6, 3); R("#f08a3c", x + 5, y + 6, 1, 1); R("#d96f28", x + 12, y + 4, 2, 5); R("#3b2b2b", x + 7, y + 6, 1, 1);
      R("#ffffff", x + 4, y + 3, 1, 1); R("#ffffff", x + 3, y + 2, 1, 1);
    } },
  "deco-moon-picture": { name: "Moon picture", place: "wall", price: 3, w: 18, h: 14,
    draw(R, x, y) {
      R("#5a4a6e", x, y, 18, 14); R("#2f3b6b", x + 1, y + 1, 16, 12);
      R("#f4e3a1", x + 3, y + 4, 6, 6); R("#f4e3a1", x + 4, y + 3, 4, 8); R("#2f3b6b", x + 5, y + 4, 5, 6); R("#2f3b6b", x + 6, y + 3, 3, 8);
      R("#fff3b0", x + 13, y + 5, 1, 3); R("#fff3b0", x + 12, y + 6, 3, 1);
      R("#fff3b0", x + 11, y + 2, 1, 1); R("#fff3b0", x + 15, y + 9, 1, 1); R("#fff3b0", x + 10, y + 10, 1, 1);
    } },
  "deco-corkboard": { name: "Drawing board", place: "wall", price: 2, w: 22, h: 16,
    draw(R, x, y) {
      R("#8a6150", x, y, 22, 16); R("#d9a86c", x + 1, y + 1, 20, 14); R("#c4925a", x + 17, y + 12, 2, 1); R("#c4925a", x + 2, y + 13, 1, 1);
      R("#ffffff", x + 2, y + 2, 8, 7); R("#f5c542", x + 4, y + 4, 3, 3); R("#f5c542", x + 3, y + 5, 5, 1); R("#f5c542", x + 5, y + 3, 1, 5);
      R("#fdeff3", x + 12, y + 3, 8, 6); R("#e46a6a", x + 14, y + 4, 2, 2); R("#e46a6a", x + 17, y + 4, 2, 2); R("#e46a6a", x + 14, y + 5, 5, 2); R("#e46a6a", x + 15, y + 7, 3, 1);
      R("#eef6ff", x + 5, y + 10, 10, 5); R("#9a9aa8", x + 8, y + 11, 4, 3); R("#9a9aa8", x + 8, y + 10, 1, 1); R("#9a9aa8", x + 11, y + 10, 1, 1);
      R("#e46a6a", x + 5, y + 2, 1, 1); R("#6aa8e0", x + 15, y + 3, 1, 1); R("#7cc58a", x + 9, y + 10, 1, 1);
    } },
  "deco-shelf": { name: "Book shelf", place: "wall", price: 4, w: 24, h: 14,
    draw(R, x, y) {
      [["#d9667f", 8], ["#6aa8e0", 10], ["#f2c35a", 9], ["#7cc58a", 7], ["#b48ee0", 10]].forEach(([colour, h], i) => {
        R(colour, x + 2 + i * 3, y + 10 - h, 2, h); R("#f4efe6", x + 2 + i * 3, y + 12 - h, 2, 1);
      });
      R("#c68c78", x + 18, y + 6, 5, 4); R("#a77469", x + 18, y + 6, 5, 1);
      R("#87a780", x + 17, y + 3, 2, 3); R("#5e8a72", x + 19, y + 1, 2, 5); R("#87a780", x + 21, y + 3, 2, 3);
      R("#9c7458", x, y + 10, 24, 2); R("#7a5a4a", x + 2, y + 12, 2, 2); R("#7a5a4a", x + 20, y + 12, 2, 2);
    } },
  "deco-kite": { name: "Kite", place: "wall", price: 3, w: 13, h: 22,
    draw(R, x, y, o) {
      for (let i = 0; i < 13; i++) {
        const half = i <= 6 ? i : 12 - i;
        R(i < 6 ? "#f2a65a" : "#e46a6a", x + 6 - half, y + i, half, 1);
        R(i < 6 ? "#6aa8e0" : "#7cc58a", x + 7, y + i, half, 1);
      }
      R("#8a6150", x + 6, y, 1, 13); R("#8a6150", x, y + 6, 13, 1);
      const sway = i => x + 6 + Math.round(Math.sin(i * .8 + o.s * 2) * 1.2);
      for (let i = 0; i < 9; i++) R("#8a6150", sway(i), y + 13 + i, 1, 1);
      for (const [i, colour] of [[3, "#d9667f"], [7, "#f5c542"]]) { R(colour, sway(i) - 2, y + 13 + i, 2, 1); R(colour, sway(i) + 1, y + 13 + i, 2, 1); }
    } },
  "deco-mirror": { name: "Round mirror", place: "wall", price: 3, w: 14, h: 18,
    draw(R, x, y) {
      R("#c9a24a", x + 4, y, 6, 18); R("#c9a24a", x + 2, y + 1, 10, 16); R("#c9a24a", x + 1, y + 3, 12, 12); R("#c9a24a", x, y + 5, 14, 8);
      R("#cfe6ee", x + 4, y + 1, 6, 16); R("#cfe6ee", x + 3, y + 2, 8, 14); R("#cfe6ee", x + 2, y + 4, 10, 10); R("#cfe6ee", x + 1, y + 6, 12, 6);
      R("#ffffff", x + 4, y + 4, 1, 4); R("#ffffff", x + 5, y + 3, 2, 1); R("#e9f4f7", x + 9, y + 11, 1, 3);
    } },
  "deco-goldfish": { name: "Goldfish bowl", place: "sill", price: 0, unlockLevel: 6, w: 12, h: 11,
    draw(R, x, y, o) {
      R("#9cb9c2", x, y, 12, 1); R("#d9eef2", x + 1, y, 10, 1); R("#d9eef2", x, y + 1, 12, 9); R("#d9eef2", x + 1, y + 10, 10, 1);
      R("#a6d6e2", x, y + 4, 12, 6); R("#a6d6e2", x + 1, y + 10, 10, 1); R("#c9ecf3", x, y + 3, 12, 1); R("#ffffff", x + 1, y + 2, 1, 3);
      const fishX = x + 2 + Math.round((Math.sin(o.s * .9) + 1) * 3.5), right = Math.cos(o.s * .9) > 0;
      R("#f08a3c", fishX, y + 6, 3, 2); R("#d96f28", right ? fishX - 1 : fishX + 3, y + 6, 1, 2); R("#3b2b2b", right ? fishX + 2 : fishX, y + 6, 1, 1);
      if (o.t && Math.sin(o.s * 1.6) > .55) R("#ffffff", right ? fishX + 3 : fishX - 1, y + 2, 1, 1);
    } },
  "deco-tulips": { name: "Tulip pot", place: "sill", price: 2, w: 10, h: 14,
    draw(R, x, y) {
      R("#5e8a72", x + 3, y + 4, 1, 6); R("#5e8a72", x + 5, y + 3, 1, 7); R("#5e8a72", x + 7, y + 5, 1, 5);
      R("#7aa874", x + 1, y + 7, 2, 2); R("#7aa874", x + 8, y + 6, 2, 2);
      R("#e46a6a", x + 2, y + 1, 3, 3); R("#c94f5a", x + 3, y + 1, 1, 1);
      R("#f2c35a", x + 4, y, 3, 3); R("#d9a63e", x + 5, y, 1, 1);
      R("#d9667f", x + 6, y + 2, 3, 3); R("#b9475f", x + 7, y + 2, 1, 1);
      R("#a77469", x + 1, y + 9, 8, 2); R("#c68c78", x + 2, y + 11, 6, 3);
    } },
  "deco-cactus": { name: "Little cactus", place: "sill", price: 1, w: 8, h: 12,
    draw(R, x, y) {
      R("#5e8a72", x + 2, y + 2, 4, 7); R("#5e8a72", x + 3, y + 1, 2, 1); R("#5e8a72", x, y + 4, 2, 3); R("#5e8a72", x + 6, y + 3, 2, 3);
      R("#7aa874", x + 3, y + 3, 1, 5); R("#7aa874", x, y + 4, 1, 1);
      R("#f3b6c5", x + 3, y, 2, 1);
      R("#a77469", x + 1, y + 9, 6, 1); R("#c68c78", x + 1, y + 10, 6, 2);
    } },
  "deco-snow-globe": { name: "Snow globe", place: "sill", price: 3, w: 10, h: 12,
    draw(R, x, y, o) {
      R("#d7eef5", x + 2, y, 6, 1); R("#d7eef5", x + 1, y + 1, 8, 1); R("#d7eef5", x, y + 2, 10, 6); R("#d7eef5", x + 1, y + 8, 8, 1);
      R("#5e8a72", x + 4, y + 2, 2, 1); R("#5e8a72", x + 3, y + 3, 4, 2); R("#5e8a72", x + 2, y + 5, 6, 2); R("#8a6150", x + 4, y + 7, 2, 1);
      R("#ffffff", x + 1, y + 8, 8, 1); R("#ffffff", x + 2, y + 2, 1, 2);
      for (let i = 0; i < 4; i++) R("#ffffff", x + 1 + (i * 3 + Math.floor(o.s * 1.5)) % 8, y + 1 + (i * 5 + Math.floor(o.s * 2.5)) % 7, 1, 1);
      R("#b23f3c", x + 1, y + 9, 8, 3); R("#d9534f", x + 2, y + 9, 6, 1); R("#f5c542", x + 4, y + 10, 2, 1);
    } },
  "deco-dino": { name: "Toy dinosaur", place: "sill", price: 2, w: 14, h: 10,
    draw(R, x, y) {
      sprite(R, x, y, ["........ggg...", ".......ggggg..", ".......gkgggg.", ".......gggggg.", "g.....ggg.....",
        "gg..dgggg.....", ".ggggggggggg..", "..gglllllg....", "...gg...gg....", "...gg...gg...."], { g: "#7cc58a", k: "#2c3e2f", d: "#4f9a62", l: "#bfe6c6" });
    } },
  "deco-duck": { name: "Rubber duck", place: "sill", price: 1, w: 10, h: 8,
    draw(R, x, y) {
      sprite(R, x, y, ["....yyy...", "...yyyky..", "...yyyyoo.", "y..yyyy...", "yyyyyyyyy.", "yywwwyyyy.", ".yyyyyyy..", "..yyyyy..."],
        { y: "#f5d046", k: "#2c2c2c", o: "#f08a3c", w: "#e2b93a" });
    } },
  "deco-plant": { name: "Leafy plant", place: "tall", price: 0, starter: true, w: 24, h: 41,
    draw(R, x, y, o) {
      R("#aa8974", x + 10, y + 11, 2, 21);
      poly(o.ctx, "#5e8a72", [[x+11,y+22],[x+6,y+22],[x+6,y+18],[x+2,y+18],[x+2,y+13],[x,y+13],[x,y+10],[x+4,y+10],[x+4,y+12],[x+8,y+12],[x+8,y+16],[x+11,y+16]]);
      poly(o.ctx, "#87a780", [[x+12,y+18],[x+12,y+13],[x+15,y+13],[x+15,y+9],[x+18,y+9],[x+18,y+6],[x+23,y+6],[x+23,y+11],[x+20,y+11],[x+20,y+15],[x+16,y+15],[x+16,y+18]]);
      R("#749878", x + 8, y + 3, 4, 12); R("#749878", x + 6, y + 1, 4, 6);
      if (o.env.season === "spring") { R("#f3b6c5", x + 7, y, 2, 2); R("#f3b6c5", x + 19, y + 5, 2, 2); R("#f3b6c5", x + 1, y + 9, 2, 2); R("#fbd5df", x + 13, y + 12, 2, 2); }
      R("#a77469", x + 2, y + 27, 19, 4); R("#c68c78", x + 4, y + 31, 15, 8); R("#a87364", x + 6, y + 39, 11, 2);
    } },
  "deco-sunflower": { name: "Sunflower", place: "tall", price: 4, w: 16, h: 40,
    draw(R, x, y) {
      R("#5e8a72", x + 7, y + 11, 2, 21);
      R("#7aa874", x + 2, y + 18, 5, 2); R("#7aa874", x + 4, y + 17, 3, 1); R("#7aa874", x + 9, y + 23, 5, 2); R("#7aa874", x + 9, y + 22, 3, 1);
      R("#f5c542", x + 4, y, 8, 12); R("#f5c542", x + 2, y + 2, 12, 8); R("#f5c542", x + 1, y + 4, 14, 4); R("#e8a33d", x + 3, y + 3, 10, 6);
      R("#7a4a2a", x + 5, y + 3, 6, 6); R("#9c6a3a", x + 6, y + 4, 2, 2); R("#5e3a22", x + 8, y + 6, 2, 2);
      R("#a77469", x + 2, y + 31, 12, 2); R("#c68c78", x + 3, y + 33, 10, 7);
    } },
  "deco-easel": { name: "Painting easel", place: "tall", price: 5, w: 22, h: 40,
    draw(R, x, y) {
      R("#7a5a4a", x + 10, y + 2, 2, 30); R("#9c7458", x + 3, y + 6, 2, 34); R("#9c7458", x + 17, y + 6, 2, 34);
      R("#7a5a4a", x + 9, y + 1, 4, 3);
      R("#fffaf2", x + 1, y + 4, 20, 18); R("#e4d8cc", x + 1, y + 21, 20, 1);
      R("#bfe3f0", x + 2, y + 5, 18, 9); R("#f5c542", x + 15, y + 6, 3, 3); R("#7cc58a", x + 2, y + 14, 18, 7); R("#9cd18a", x + 2, y + 14, 18, 1);
      R("#f4efe6", x + 5, y + 12, 6, 5); R("#e46a6a", x + 4, y + 10, 8, 2); R("#e46a6a", x + 6, y + 9, 4, 1); R("#8a6150", x + 7, y + 14, 2, 3); R("#6aa8e0", x + 9, y + 13, 1, 1);
      R("#7a5a4a", x, y + 22, 22, 2);
      R("#e46a6a", x + 3, y + 20, 2, 2); R("#6aa8e0", x + 6, y + 20, 2, 2); R("#f5c542", x + 9, y + 20, 2, 2);
    } },
  "deco-bookcase": { name: "Bookcase", place: "tall", price: 6, w: 24, h: 40,
    draw(R, x, y) {
      R("#7a5a4a", x, y, 24, 40); R("#5e4436", x + 1, y + 1, 22, 37); R("#9c7458", x, y, 24, 1);
      R("#7a5a4a", x + 1, y + 13, 22, 2); R("#7a5a4a", x + 1, y + 26, 22, 2);
      const colours = ["#d9667f", "#6aa8e0", "#f2c35a", "#7cc58a", "#b48ee0", "#f08a3c"];
      [[2, 13], [15, 26], [28, 38]].forEach(([top, bottom], shelf) => {
        for (let bx = 2, i = shelf * 3; ; i++) {
          const w = i % 3 === 1 ? 3 : 2, h = bottom - top - 1 - ((i * 7 + shelf) % 4);
          if (bx + w > 22) break;
          R(colours[i % colours.length], x + bx, y + bottom - h, w, h); R("#f4efe6", x + bx, y + bottom - h + 2, w, 1);
          bx += w + (i % 5 === 4 ? 2 : 0);
        }
      });
    } },
  "deco-rocket": { name: "Toy rocket", place: "tall", price: 6, w: 16, h: 38,
    draw(R, x, y, o) {
      R("#e46a6a", x + 7, y, 2, 2); R("#e46a6a", x + 6, y + 2, 4, 2); R("#e46a6a", x + 5, y + 4, 6, 2);
      R("#f4efe6", x + 4, y + 6, 8, 22); R("#d8cfc2", x + 10, y + 6, 2, 22);
      R("#8a8a96", x + 5, y + 9, 6, 6); R("#6aa8e0", x + 6, y + 10, 4, 4); R("#ffffff", x + 6, y + 10, 1, 1);
      R("#e46a6a", x + 4, y + 19, 8, 2);
      R("#e46a6a", x + 1, y + 22, 3, 9); R("#e46a6a", x + 12, y + 22, 3, 9); R("#e46a6a", x, y + 27, 1, 4); R("#e46a6a", x + 15, y + 27, 1, 4);
      R("#8a8a96", x + 5, y + 28, 6, 3);
      const flicker = o.t ? Math.floor(o.s * 6) % 2 : 0;
      R("#f5c542", x + 6, y + 31, 4, 4 + flicker); R("#f28f3b", x + 7, y + 31, 2, 2 + flicker);
      R("#8a8a96", x + 2, y + 31, 1, 6); R("#8a8a96", x + 13, y + 31, 1, 6); R("#8a8a96", x + 1, y + 36, 14, 2);
    } },
  "deco-cat-tree": { name: "Cat tree", place: "tall", price: 7, w: 24, h: 44,
    draw(R, x, y, o) {
      const rope = (px, top, bottom) => { for (let py = top; py < bottom; py++) R(py % 3 ? "#e8d5b0" : "#c9ae80", x + px, y + py, 3, 1); };
      rope(4, 5, 40); rope(17, 19, 28);
      R("#8f6fa8", x, y + 40, 24, 4); R("#b99ad0", x, y + 40, 24, 1);
      R("#8f6fa8", x + 12, y + 28, 12, 12); R("#b99ad0", x + 12, y + 28, 12, 1); R("#4b3560", x + 15, y + 31, 6, 7); R("#4b3560", x + 16, y + 30, 4, 1);
      R("#8f6fa8", x + 11, y + 16, 13, 3); R("#b99ad0", x + 11, y + 16, 13, 1);
      R("#8f6fa8", x, y + 2, 13, 4); R("#b99ad0", x, y + 2, 13, 1); R("#8f6fa8", x + 1, y, 3, 2); R("#8f6fa8", x + 9, y, 3, 2);
      const swing = Math.round(Math.sin(o.s * 2.2));
      R("#8a6150", x + 10 + swing, y + 6, 1, 7); R("#f08a3c", x + 9 + swing, y + 13, 3, 3);
    } },
  "deco-fish-tank": { name: "Fish tank", place: "tall", price: 8, w: 30, h: 30,
    draw(R, x, y, o) {
      R("#7a5a4a", x, y + 17, 30, 2); R("#9c7458", x + 1, y + 19, 28, 9); R("#7a5a4a", x + 2, y + 28, 3, 2); R("#7a5a4a", x + 25, y + 28, 3, 2);
      R("#b08b6f", x + 3, y + 21, 11, 5); R("#b08b6f", x + 16, y + 21, 11, 5); R("#7a5a4a", x + 8, y + 23, 2, 1); R("#7a5a4a", x + 20, y + 23, 2, 1);
      R("#5f7f9c", x, y, 30, 17); R("#cfeaf3", x + 1, y + 1, 28, 3); R("#8fcbe0", x + 1, y + 4, 28, 11); R("#e8d3a1", x + 1, y + 14, 28, 2);
      R("#5e8a72", x + 4, y + 8, 1, 6); R("#7aa874", x + 5, y + 10, 1, 4); R("#5e8a72", x + 24, y + 9, 1, 5); R("#7aa874", x + 25, y + 7, 1, 7);
      R("#9a9aa8", x + 13, y + 12, 4, 2);
      const f1 = x + 4 + Math.round((Math.sin(o.s * .6) + 1) * 9), r1 = Math.cos(o.s * .6) > 0;
      R("#f08a3c", f1, y + 7, 4, 2); R("#d96f28", r1 ? f1 - 1 : f1 + 4, y + 7, 1, 2); R("#3b2b2b", r1 ? f1 + 3 : f1, y + 7, 1, 1);
      const f2 = x + 6 + Math.round((Math.sin(o.s * .45 + 2) + 1) * 8), r2 = Math.cos(o.s * .45 + 2) > 0;
      R("#6aa8e0", f2, y + 11, 3, 2); R("#4f86bd", r2 ? f2 - 1 : f2 + 3, y + 11, 1, 2);
      for (let i = 0; i < 3; i++) { const by = y + 13 - Math.floor((o.s * 5 + i * 4) % 10); if (by > y + 4) R("#ffffff", x + 21 + (i % 2), by, 1, 1); }
    },
    lit(R, x, y) { R("#e9fbff", x + 1, y + 1, 28, 3); } },
  "deco-books": { name: "Pile of books", place: "small", price: 2, w: 16, h: 12,
    draw(R, x, y) {
      R("#6aa8e0", x + 1, y + 9, 14, 3); R("#ffffff", x + 2, y + 10, 12, 1);
      R("#e46a6a", x + 2, y + 6, 12, 3); R("#ffffff", x + 3, y + 7, 10, 1);
      R("#7cc58a", x, y + 3, 13, 3); R("#ffffff", x + 1, y + 4, 11, 1);
      R("#f5c542", x + 3, y, 10, 3); R("#ffffff", x + 4, y + 1, 8, 1);
    } },
  "deco-yarn-basket": { name: "Yarn basket", place: "small", price: 2, w: 18, h: 12,
    draw(R, x, y) {
      R("#d9667f", x + 2, y + 1, 5, 5); R("#f3a9b9", x + 3, y + 2, 2, 1);
      R("#6aa8e0", x + 7, y, 5, 5); R("#a9cdf0", x + 8, y + 1, 2, 1);
      R("#f5c542", x + 11, y + 2, 5, 4); R("#fbe08a", x + 12, y + 3, 2, 1);
      R("#c99e6a", x, y + 5, 18, 7); R("#a8834f", x, y + 5, 18, 1);
      for (let i = 0; i < 8; i++) R("#a8834f", x + 1 + i * 2, y + 7 + (i % 2) * 2, 1, 2);
      R("#d9667f", x + 15, y + 8, 2, 1); R("#d9667f", x + 17, y + 8, 1, 3);
    } },
  "deco-cat-bed": { name: "Cosy cat bed", place: "small", price: 3, w: 26, h: 12,
    draw(R, x, y) {
      R("#8f6fa8", x + 3, y + 2, 20, 10); R("#8f6fa8", x + 1, y + 4, 24, 8); R("#8f6fa8", x, y + 6, 26, 5);
      R("#b99ad0", x + 3, y + 2, 20, 2); R("#b99ad0", x + 1, y + 4, 2, 2); R("#b99ad0", x + 23, y + 4, 2, 2);
      R("#f3e6f7", x + 4, y + 5, 18, 4); R("#e4d0ee", x + 4, y + 8, 18, 1); R("#6b4f84", x + 1, y + 11, 24, 1);
      R("#a4a4b4", x + 17, y, 4, 3); R("#f3b6c5", x + 17, y, 1, 1); R("#d9667f", x + 21, y + 2, 2, 1);
    } },
  "deco-teddy": { name: "Teddy bear", place: "small", price: 3, w: 14, h: 18,
    draw(R, x, y) {
      const fur = "#c08a5a", dark = "#a8774d", light = "#ead2b0";
      R(fur, x + 2, y + 2, 10, 8); R(dark, x + 1, y, 3, 3); R(dark, x + 10, y, 3, 3); R(light, x + 2, y + 1, 1, 1); R(light, x + 11, y + 1, 1, 1);
      R(light, x + 5, y + 6, 4, 3); R("#3b2b2b", x + 6, y + 6, 2, 1); R("#3b2b2b", x + 4, y + 4, 1, 1); R("#3b2b2b", x + 9, y + 4, 1, 1);
      R(fur, x + 2, y + 10, 10, 6); R(light, x + 4, y + 11, 6, 4); R(dark, x, y + 10, 2, 4); R(dark, x + 12, y + 10, 2, 4);
      R(dark, x + 1, y + 15, 4, 3); R(dark, x + 9, y + 15, 4, 3); R(light, x + 2, y + 16, 2, 1); R(light, x + 10, y + 16, 2, 1);
      R("#d9667f", x + 4, y + 9, 6, 1); R("#d9667f", x + 6, y + 10, 2, 1);
    } },
  "deco-drum": { name: "Toy drum", place: "small", price: 3, w: 16, h: 14,
    draw(R, x, y) {
      R("#f4efe6", x, y + 2, 16, 3); R("#ffffff", x + 1, y + 2, 14, 1);
      R("#d9534f", x + 1, y + 5, 14, 7); R("#b23f3c", x + 1, y + 10, 14, 2);
      for (let i = 0; i < 5; i++) R("#f5c542", x + 2 + i * 3, y + 5, 1, 6);
      R("#f4efe6", x, y + 12, 16, 2);
      R("#c99e6a", x + 2, y, 6, 1); R("#c99e6a", x + 7, y + 1, 1, 1); R("#c99e6a", x + 8, y + 1, 6, 1);
    } },
  "deco-toy-box": { name: "Toy box", place: "small", price: 4, w: 22, h: 16,
    draw(R, x, y) {
      R("#e46a6a", x + 2, y + 1, 5, 5); R("#ffffff", x + 3, y + 2, 1, 1);
      R("#f5c542", x + 8, y, 4, 6); R("#e2b93a", x + 8, y, 4, 1);
      R("#c08a5a", x + 14, y + 2, 5, 4); R("#a8774d", x + 14, y + 1, 2, 2); R("#a8774d", x + 17, y + 1, 2, 2); R("#3b2b2b", x + 15, y + 3, 1, 1); R("#3b2b2b", x + 17, y + 3, 1, 1);
      R("#c98a4b", x, y + 5, 22, 11); R("#a86d38", x, y + 5, 22, 2); R("#e0a868", x + 1, y + 9, 20, 1); R("#e0a868", x + 1, y + 13, 20, 1);
      R("#7a5a4a", x + 10, y + 7, 2, 3);
    } },
  "deco-beanbag": { name: "Beanbag", place: "small", price: 4, w: 24, h: 16,
    draw(R, x, y) {
      R("#6aa8e0", x + 5, y + 1, 14, 15); R("#6aa8e0", x + 2, y + 4, 20, 12); R("#6aa8e0", x, y + 8, 24, 8);
      R("#9cc8ee", x + 7, y + 2, 7, 3); R("#9cc8ee", x + 4, y + 5, 3, 2);
      R("#4f86bd", x + 1, y + 14, 22, 2); R("#4f86bd", x + 12, y + 6, 1, 6);
    } },
  "deco-robot": { name: "Toy robot", place: "small", price: 4, w: 14, h: 18,
    draw(R, x, y, o) {
      R(o.t && Math.floor(o.s * 1.5) % 2 ? "#ff9a9a" : "#e46a6a", x + 6, y, 2, 2); R("#8a8a96", x + 6, y + 2, 2, 2);
      R("#a9b4c2", x + 2, y + 4, 10, 7); R("#d4dbe4", x + 2, y + 4, 10, 1);
      R("#5fd0e8", x + 4, y + 6, 2, 2); R("#5fd0e8", x + 8, y + 6, 2, 2); R("#6b7380", x + 5, y + 9, 4, 1);
      R("#6b7380", x + 6, y + 11, 2, 1); R("#a9b4c2", x + 2, y + 12, 10, 4); R("#e46a6a", x + 6, y + 13, 2, 2);
      R("#8a8a96", x, y + 12, 2, 4); R("#8a8a96", x + 12, y + 12, 2, 4);
      R("#6b7380", x + 3, y + 16, 3, 2); R("#6b7380", x + 8, y + 16, 3, 2);
    } },
  "deco-bunting": { name: "Bunting", place: "ceiling", price: 3, w: 90, h: 10,
    draw(R, x, y) {
      for (let i = 0; i < 90; i++) R("#8a6150", x + i, y + 1 + sagOf(i, 90, 3), 1, 1);
      const colours = ["#e46a6a", "#f5c542", "#7cc58a", "#6aa8e0", "#b48ee0", "#f08a3c"];
      for (let i = 4, n = 0; i < 88; i += 8, n++) {
        const fy = y + 2 + sagOf(i, 90, 3), colour = colours[n % colours.length];
        R(colour, x + i - 2, fy, 5, 2); R(colour, x + i - 1, fy + 2, 3, 2); R(colour, x + i, fy + 4, 1, 1);
      }
    } },
  "deco-stars": { name: "Star garland", place: "ceiling", price: 4, w: 88, h: 10,
    draw(R, x, y, o) {
      for (let i = 0; i < 88; i++) R("#b8a07a", x + i, y + sagOf(i, 88, 3), 1, 1);
      for (let i = 6, n = 0; i < 84; i += 12, n++) {
        const sy = y + sagOf(i, 88, 3) + 2, colour = o.t && Math.sin(o.s * 2.4 + n * 1.7) > .5 ? "#fff3b0" : "#f5c542";
        R(colour, x + i, sy, 1, 5); R(colour, x + i - 2, sy + 2, 5, 1); R(colour, x + i - 1, sy + 1, 3, 3);
      }
    } },
  "deco-lanterns": { name: "Paper lanterns", place: "ceiling", price: 4, w: 70, h: 11,
    draw(R, x, y) {
      for (const [lx, drop, colour, rib] of LANTERNS) {
        const ly = y + drop;
        R("#8a6150", x + lx, y, 1, drop); R("#7a5a4a", x + lx - 2, ly, 5, 1);
        R(colour, x + lx - 3, ly + 1, 7, 6); R(colour, x + lx - 4, ly + 2, 9, 4);
        R(rib, x + lx - 2, ly + 1, 1, 6); R(rib, x + lx + 2, ly + 1, 1, 6);
        R("#7a5a4a", x + lx - 2, ly + 7, 5, 1);
      }
    },
    lit(R, x, y) { for (const [lx, drop, , , glow] of LANTERNS) R(glow, x + lx - 1, y + drop + 2, 3, 4); } },
  "deco-fairy-lights": { name: "Fairy lights", place: "ceiling", price: 5, w: 90, h: 7,
    draw(R, x, y, o) {
      for (let i = 0; i < 90; i++) R("#7a8a6a", x + i, y + 1 + sagOf(i, 90, 2), 1, 1);
      for (let i = 3; i < 90; i += 6) R(o.env.night ? "#fff1b8" : "#f3e3b0", x + i, y + 2 + sagOf(i, 90, 2), 2, 3);
    },
    lit(R, x, y, o) {
      for (let i = 3, n = 0; i < 90; i += 6, n++) R(o.t && Math.sin(o.s * 3 + n) > .7 ? "#ffffff" : "#fff6cf", x + i, y + 2 + sagOf(i, 90, 2), 2, 3);
    } }
};

/* Where everything is: the child's own choices first, then the starting layout for spots they never changed. */
function defaultDecor(level) {
  const layout = { "wall-right": "deco-picture", "floor-right": "deco-plant" };
  if (level >= 6) layout.sill = "deco-goldfish";
  return layout;
}
function decorLayout(room, level = 1) {
  const chosen = isRecord(room?.spots) ? room.spots : {}, layout = {}, used = new Set();
  const fits = (spot, id) => decorItems[id]?.place === roomSpots[spot].place && !(decorItems[id].unlockLevel > level) && !used.has(id);
  const put = (spot, id) => { if (fits(spot, id)) { layout[spot] = id; used.add(id); } };
  for (const spot of spotOrder) if (Object.hasOwn(chosen, spot)) put(spot, chosen[spot]);
  for (const [spot, id] of Object.entries(defaultDecor(level))) if (!Object.hasOwn(chosen, spot)) put(spot, id);
  return layout;
}
// Where a decoration (or the outline of an empty spot) sits: [x, y, width, height].
function spotRect(spot, id) {
  const where = roomSpots[spot], item = decorItems[id];
  const [w, h] = item ? [item.w, item.h] : placeInfo[where.place].size;
  const x = Math.round(where.cx - w / 2);
  const y = where.bottom !== undefined ? where.bottom - h : where.top !== undefined ? where.top : Math.round(where.cy - h / 2);
  return [x, y, w, h];
}
function ownsRoomThing(profile, id) {
  const item = decorItems[id] || roomItems[id];
  if (!item) return false;
  if (item.starter) return true;
  if (item.unlockLevel) return levelOf(profile) >= item.unlockLevel;
  return Object.hasOwn(profile.wallet.purchases, id);
}
// A copy of the spot choices with `id` in `spot` and nowhere else. An empty id clears the spot.
function spotsWith(room, level, spot, id) {
  const spots = { ...(isRecord(room?.spots) ? room.spots : {}) };
  if (id) for (const [other, there] of Object.entries(decorLayout(room, level))) if (there === id && other !== spot) spots[other] = "";
  spots[spot] = id || "";
  return spots;
}
const thingName = id => (decorItems[id] || roomItems[id]).name.toLowerCase();

/* Changes. Each runs inside changeFamily, so a coin is only ever spent once, even with two devices. */
function placeDecor(profile, spot, id) {
  const item = decorItems[id], where = roomSpots[spot];
  if (!item || !where || item.place !== where.place) return "That doesn’t fit there.";
  const level = levelOf(profile);
  if (item.unlockLevel > level) return "The " + thingName(id) + " unlocks at level " + item.unlockLevel + ".";
  if (!isRecord(profile.room)) profile.room = {};
  let bought = false;
  if (!ownsRoomThing(profile, id)) {
    if (item.exclusive) return "The " + thingName(id) + " only comes from a mystery box.";
    if (balance(profile) < item.price) return "Save a few more coins for the " + thingName(id) + ".";
    profile.wallet.purchases[id] = item.price;
    bought = true;
  }
  const moving = Object.values(decorLayout(profile.room, level)).includes(id);
  profile.room.spots = spotsWith(profile.room, level, spot, id);
  return bought ? item.name + " is yours! " + profile.pet + " loves it." : moving ? "Moved the " + thingName(id) + "." : item.name + " is in the room.";
}
function moveDecor(profile, from, to) {
  if (!isRecord(profile.room)) profile.room = {};
  const layout = decorLayout(profile.room, levelOf(profile)), moving = layout[from];
  if (!moving || from === to || !roomSpots[to] || roomSpots[to].place !== roomSpots[from].place) return "";
  const other = layout[to];
  profile.room.spots = { ...(isRecord(profile.room.spots) ? profile.room.spots : {}), [to]: moving, [from]: other || "" };
  return other ? "Swapped the " + thingName(moving) + " and the " + thingName(other) + "." : "Moved the " + thingName(moving) + ".";
}
function putAwayDecor(profile, spot) {
  if (!isRecord(profile.room)) profile.room = {};
  const id = decorLayout(profile.room, levelOf(profile))[spot];
  if (!id) return "";
  profile.room.spots = { ...(isRecord(profile.room.spots) ? profile.room.spots : {}), [spot]: "" };
  return "The " + thingName(id) + " is put away. You can bring it back any time.";
}
function resetDecor(profile) {
  if (isRecord(profile.room)) delete profile.room.spots;
  return "Everything is back where it started.";
}
function shuffleDecor(profile, random = Math.random) {
  if (!isRecord(profile.room)) profile.room = {};
  const level = levelOf(profile), before = JSON.stringify(decorLayout(profile.room, level));
  const mix = list => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  for (let attempt = 0; attempt < 8; attempt++) {
    const spots = {};
    for (const place of Object.keys(placeInfo)) {
      const where = mix(spotOrder.filter(spot => roomSpots[spot].place === place));
      const owned = mix(Object.keys(decorItems).filter(id => decorItems[id].place === place && ownsRoomThing(profile, id)));
      where.forEach((spot, i) => { spots[spot] = owned[i] || ""; });
    }
    profile.room.spots = spots;
    if (JSON.stringify(decorLayout(profile.room, level)) !== before) break;
  }
  return "Ta-da! A surprise new layout for " + profile.pet + ".";
}
// Wallpaper, floors, rugs, curtains and lamps: buy once, then swap for free.
function useRoomItem(profile, id, action) {
  const item = roomItems[id], owned = Object.hasOwn(profile.wallet.purchases, id);
  if (!item) return "";
  if (!isRecord(profile.room)) profile.room = {};
  if (action === "buy") {
    if (owned) return item.name + " is already yours.";
    if (item.exclusive) return "The " + item.name.toLowerCase() + " only comes from a mystery box.";
    if (balance(profile) < item.price) return "Save a few more coins for this.";
    profile.wallet.purchases[id] = item.price;
    profile.room[item.kind] = id;
    return item.name + " is in " + profile.pet + "’s room now!";
  }
  if (!owned) return "Buy this to use it.";
  if (action === "use") { profile.room[item.kind] = id; return item.name + " is in the room now."; }
  if (profile.room[item.kind] === id) delete profile.room[item.kind];
  return useClassic(profile, item.kind);
}
const classicMessages = { wall: "Back to the classic wallpaper.", floor: "Back to the honey floorboards.", rug: "Back to the rose rug.", curtains: "The curtains are down.", lamp: "Back to the floor lamp." };
function useClassic(profile, kind) {
  if (isRecord(profile.room)) delete profile.room[kind];
  return classicMessages[kind] || "";
}
