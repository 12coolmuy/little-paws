/* ---------- Pixel art ---------- */
function poly(ctx, color, points) {
  ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
const pen = ctx => (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
function pixelHeart(R, x, y, color) { R(color,x,y,2,2); R(color,x+3,y,2,2); R(color,x,y+1,5,2); R(color,x+1,y+3,3,1); R(color,x+2,y+4,1,1); }
function drawYarn(R, cx, cy, roll) {
  R("#b54a63",cx-3,cy-2,7,5); R("#b54a63",cx-2,cy-3,5,7); R("#d9667f",cx-2,cy-2,5,4);
  const o = ((roll % 3) + 3) % 3;
  R("#f3a9b9",cx-2+o,cy-2,1,4); R("#f3a9b9",cx-2,cy-1+(o%2),5,1); R("#b54a63",cx+3,cy+3,5,1);
}
function drawPixels(ctx, pixels, [x, y]) {
  pixels.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const colour = threadColours[row[dx]];
      if (colour) { ctx.fillStyle = colour; ctx.fillRect(x + dx, y + dy, 1, 1); }
    }
  });
}
// Items draw in two passes: "behind" (wings, balloons, the bag of a backpack) before the kitten, the rest in front.
function drawWearable(ctx, id, part = "front") {
  const item = shopItems[id];
  if (!item) return;
  if (part === "behind") {
    if (item.behind) drawPixels(ctx, item.behind.pixels, item.behind.origin);
    else if (item.layer === "behind") drawPixels(ctx, item.pixels, item.origin);
  } else if (item.layer !== "behind") drawPixels(ctx, item.pixels, item.origin);
}
function drawItemIcon(canvas, id) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const item = shopItems[id];
  // Some items have their own shop picture; very wide ones show a close-up of their middle.
  const pixels = item.icon || item.pixels, origin = item.icon ? [0, 0] : item.origin;
  const [from, to] = item.icon ? [0, pixels[0].length] : item.iconColumns || [0, Math.max(...pixels.map(row => row.length))];
  const width = to - from, height = pixels.length;
  const scale = Math.floor(56 / Math.max(width, height));
  ctx.clearRect(0, 0, 64, 64);
  ctx.save();
  ctx.translate(Math.floor((64 - width * scale) / 2) - (origin[0] + from) * scale,
                Math.floor((64 - height * scale) / 2) - origin[1] * scale);
  ctx.scale(scale, scale);
  ctx.beginPath(); ctx.rect(origin[0] + from, origin[1], width, height); ctx.clip();
  drawPixels(ctx, pixels, origin);
  ctx.restore();
}
const STARS = [[21,17,0],[29,23,1.3],[40,16,2.1],[47,26,4.4],[61,19,.7],[70,28,2.8],[84,17,1.9],[66,15,3.3],[35,31,4.1],[79,33,.2],[88,24,5.2]];
const CLOUDS = [[0,20,1.1],[44,29,.7],[78,17,.9]];
const HILL_FAR = [[17,55],[24,55],[24,50],[34,50],[34,47],[43,47],[43,49],[53,49],[53,52],[64,52],[64,55],[91,55],[91,62],[17,62]];
const HILL_NEAR = [[45,61],[53,61],[53,56],[61,56],[61,53],[72,53],[72,50],[80,50],[80,52],[91,52],[91,62],[45,62]];
const wrap = (value, size) => ((value % size) + size) % size;
function drawWindowWeather(R, env, t) {
  const s = t / 1000;
  if (env.season === "winter") {
    for (let i = 0; i < 30; i++) {
      const x = 17 + wrap(i * 29 + Math.sin(s * 1.3 + i) * 2.5 + s * (1 + i % 3), 74);
      const y = 14 + wrap(i * 17 + s * (5 + (i % 5) * 1.6), 47);
      R(i % 4 ? "#ffffff" : "#e8f1ff", Math.round(x), Math.round(y), 1, 1);
    }
  } else if (env.season === "autumn") {
    const colours = ["#d9622b", "#e8a33d", "#b8432f", "#f0c05a"];
    for (let i = 0; i < 8; i++) {
      const x = 17 + wrap(i * 23 + Math.sin(s * 1.4 + i * 2) * 5 + s * 2, 74);
      const y = 14 + wrap(i * 31 + s * (3.5 + i % 3), 47);
      R(colours[i % 4], Math.round(x), Math.round(y), 2, 1);
      R(colours[i % 4], Math.round(x) + (Math.sin(s * 3 + i) > 0 ? 1 : 0), Math.round(y) + 1, 1, 1);
    }
  } else if (env.season === "spring") {
    for (let i = 0; i < 12; i++) {
      const x = 17 + wrap(i * 19 + s * (4 + i % 3), 74);
      const y = 14 + wrap(i * 13 + s * (2.5 + i % 4) + Math.sin(s + i) * 2, 47);
      R(i % 3 ? "#f6b8c8" : "#fbd5df", Math.round(x), Math.round(y), 1, 1);
    }
  } else if (env.night) {
    for (let i = 0; i < 7; i++) {
      if (Math.sin(s * 3 + i * 5) < .1) continue;
      R("#fff3a0", Math.round(54 + Math.sin(s * .6 + i * 2) * 32), Math.round(50 + Math.sin(s * .8 + i) * 7), 1, 1);
    }
  } else {
    for (let i = 0; i < 2; i++) {
      const x = Math.round(wrap(i * 47 + s * 7, 110)) - 2, y = Math.round(22 + i * 7 + Math.sin(s * 2 + i));
      const up = Math.floor(s * 5 + i) % 2;
      R("#4f5670", x, y + up, 1, 1); R("#4f5670", x + 1, y + 1 - up, 1, 1); R("#4f5670", x + 2, y + up, 1, 1);
    }
  }
}
function drawFloor(R, id) {
  const item = roomItems[id]?.kind === "floor" ? roomItems[id] : null, [skirt, shade, boards, lines] = item ? item.colours : classicFloor;
  R(skirt,0,74,192,4); R(shade,0,78,192,2); R(boards,0,80,192,28);
  if (item?.pattern === "checker") {
    for (let row = 0; row < 4; row++) for (let col = 0; col < 24; col++) if ((row + col) % 2) R(lines, col * 8, 80 + row * 7, 8, 7);
  } else if (item?.pattern === "carpet") {
    for (let i = 0; i < 70; i++) R(lines, (i * 37 + (i % 3) * 11) % 192, 81 + (i * 23) % 26, 1, 1);
    for (const [cx, cy] of [[12, 84], [70, 102], [158, 90], [182, 102], [118, 104]]) { R(lines, cx, cy, 7, 2); R(lines, cx + 2, cy - 1, 3, 1); }
  } else if (item?.pattern === "grass") {
    for (let x = 1; x < 192; x += 4) R(lines, x, 81 + (x * 7) % 25, 1, 2);
    for (const [fx, fy, colour] of [[14, 95, "#f6d6e0"], [30, 84, "#fff3b0"], [160, 100, "#f6d6e0"], [178, 86, "#ffffff"], [118, 104, "#fff3b0"], [6, 103, "#ffffff"]]) {
      R(colour, fx, fy, 3, 1); R(colour, fx + 1, fy - 1, 1, 3); R("#f5c542", fx + 1, fy, 1, 1);
    }
  } else {
    R(lines,0,93,192,1); R(lines,36,80,1,13); R(lines,141,80,1,13); R(lines,85,94,1,14);
  }
}
const CURTAIN_DOTS = [[3, 12], [9, 17], [5, 25], [11, 30], [4, 45], [8, 52], [3, 59], [10, 64]];
function drawCurtains(R, id) {
  const item = roomItems[id]?.kind === "curtains" ? roomItems[id] : null;
  if (!item) return;
  const [cloth, fold, light] = item.colours;
  R("#8a6f62", 5, 6, 98, 2); R("#6f574b", 4, 5, 2, 4); R("#6f574b", 102, 5, 2, 4);
  for (const left of [true, false]) {
    // Each curtain is tied back halfway down, so it pinches in and flares out again.
    const width = y => 15 - (y < 34 ? 0 : y < 40 ? 6 : Math.max(0, 6 - Math.round((y - 40) / 4)));
    const at = (dx, w) => (left ? 6 + dx : 102 - w + (w - 1 - dx));
    for (let y = 8; y < 69; y++) {
      const w = width(y);
      R(cloth, left ? 6 : 102 - w, y, w, 1);
      for (const dx of [4, 9]) if (dx < w - 1) R(fold, at(dx, w), y, 1, 1);
      if (2 < w) R(light, at(2, w), y, 1, 1);
    }
    for (const [dx, y] of CURTAIN_DOTS) {
      if (dx >= width(y) - 1) continue;
      if (item.dots) R("#ffffff", at(dx, width(y)), y, 1, 1);
      if (item.stars) { R("#f4e8b0", at(dx, width(y)), y, 1, 1); R("#f4e8b0", at(dx, width(y)), y + 1, 1, 1); }
    }
    R(fold, left ? 6 : 93, 36, 9, 2);
  }
}
// Shared drawing details for decorations: time, weather and the scene.
const decorContext = (ctx, env, t, scene) => ({ ctx, env, t, s: t / 1000, scene, time: familyNow });
function drawDecorAt(R, o, layout, spot) {
  const id = layout[spot];
  if (!id) return;
  const [x, y] = spotRect(spot, id);
  decorItems[id].draw(R, x, y, o);
}
// At night lamps, fairy lights, lanterns and the fish tank glow.
function drawRoomLights(ctx, env, t, scene) {
  const R = pen(ctx), room = isRecord(scene.room) ? scene.room : {}, o = decorContext(ctx, env, t, scene);
  lampFor(room).lit(R, o);
  for (const [spot, id] of Object.entries(decorLayout(room, scene.level || 1))) {
    if (!decorItems[id].lit) continue;
    const [x, y] = spotRect(spot, id);
    decorItems[id].lit(R, x, y, o);
  }
}
function drawRoomBack(ctx, env, t, scene) {
  const R = pen(ctx);
  const s = t / 1000;
  const room = isRecord(scene.room) ? scene.room : {}, layout = decorLayout(room, scene.level || 1), o = decorContext(ctx, env, t, scene);
  const decor = spot => drawDecorAt(R, o, layout, spot);
  ctx.clearRect(0, 0, 192, 108);
  // Wallpaper.
  const wallItem = roomItems[room.wall]?.kind === "wall" ? roomItems[room.wall] : null, wall = wallItem ? wallItem.colours : classicWall;
  R(wall[0],0,0,192,75);
  for (let x = 4; x < 192; x += 14) { R(wall[1],x,0,1,74); R(wall[2],x+2,0,1,74); }
  if (wallItem?.stars) for (let y = 4; y < 72; y += 11) for (let x = 3 + (y % 2) * 6; x < 192; x += 13) {
    const twinkle = wallItem.galaxy ? ["#f4e8b0", "#f3b6c5", "#9cc8ee"][(x + y + Math.floor(s * 2)) % 3] : "#f4e8b0";
    R(twinkle, x, y, 1, 1);
  }
  // Window with the real sky for this hour and season.
  R("#b38e77",12,9,84,57); R("#f8e9cd",14,11,80,53);
  ctx.save(); ctx.beginPath(); ctx.rect(17,14,74,47); ctx.clip();
  const [s0, s1, s2] = env.sky;
  R(s0,17,14,74,15); R(s1,17,29,74,16); R(s2,17,45,74,16);
  const bandAt = y => (y < 29 ? s0 : y < 45 ? s1 : s2);
  if (env.night) for (const [x, y, phase] of STARS) if (Math.sin(s * 2.2 + phase * 3) > -.55) R("#fff6d8", x, y, 1, 1);
  if (env.sun) { const { x, y, color } = env.sun; R(color,x,y+2,9,5); R(color,x+2,y,5,9); R(color,x+1,y+1,7,7); }
  if (env.moon) { const { x, y } = env.moon; R("#f4efd6",x+1,y,5,7); R("#f4efd6",x,y+1,7,5); R(bandAt(y),x+3,y-1,5,6); R(bandAt(y),x+5,y+4,2,1); }
  for (const [cx, cy, speed] of CLOUDS) {
    const x = 17 + Math.round(wrap(cx + s * speed, 96)) - 16;
    R(env.cloud,x,cy+2,14,3); R(env.cloud,x+3,cy,5,4); R(env.cloud,x+8,cy+1,4,3);
  }
  poly(ctx, env.hillFar, HILL_FAR);
  poly(ctx, env.hillNear, HILL_NEAR);
  drawWindowWeather(R, env, t);
  ctx.restore();
  R("#f6e6cd",52,13,3,49); R("#f6e6cd",16,37,76,3);
  R("#a47b69",10,65,88,2); R("#e4c6a0",9,63,90,3);
  drawCurtains(R, room.curtains);
  // Seasonal and holiday decorations.
  if (env.decor.lights) {
    const sag = x => 6 + Math.round(3 * Math.sin(((x - 12) % 42) / 42 * Math.PI));
    for (let x = 12; x <= 96; x += 2) R("#4f8a5b", x, sag(x), 2, 2);
    const bulbs = ["#f25f5c", "#ffe066", "#70c1b3", "#b48ee0"];
    for (let x = 15, i = 0; x < 96; x += 7, i++) {
      const lit = !t || (i + Math.floor(s * 2)) % 4 !== 0;
      R(lit ? bulbs[i % 4] : mix(bulbs[i % 4], "#6b5e66", .55), x, sag(x) + 2, 2, 3);
    }
  }
  if (env.decor.hearts) {
    for (let x = 14; x < 96; x += 12) pixelHeart(R, x, 3 + Math.round(2 * Math.sin((x - 14) / 82 * Math.PI)), (x / 12) % 2 ? "#e0708a" : "#f3a9b9");
  }
  // Things on the walls and the windowsill.
  decor("wall-high"); decor("wall-right"); decor("wall-far"); decor("sill");
  // Floor, the lamp and the big things in the corners.
  drawFloor(R, room.floor);
  lampFor(room).draw(R, o);
  decor("floor-left"); decor("floor-right");
  if (env.season === "autumn") { R("#d9622b",20,99,2,1); R("#e8a33d",30,91,2,1); R("#b8432f",163,97,2,1); R("#e8a33d",176,103,2,1); }
  // Rug.
  const rugItem = roomItems[room.rug]?.kind === "rug" ? roomItems[room.rug] : null, rug = rugItem ? rugItem.colours : classicRug;
  R(rug[0],48,96,96,3); R(rug[1],44,91,104,5); R(rug[1],49,88,94,11);
  if (rugItem?.rainbow) rainbowStripes.forEach((colour, i) => R(colour, 49, 88 + i * 2, 94, 2));
  R(rug[2],51,90,90,2); R(rug[3],55,97,82,1);
  if (scene.level >= 4 && !scene.playing) drawYarn(R, 142, 92, 0);
  decor("front-left"); decor("front-right");
  // A birthday cake or a Halloween pumpkin on the corner of the rug.
  if (scene.birthday) {
    R("#e9e2d9",36,97,24,2); R("#f7d9e3",39,88,18,9); R("#fffaf0",39,87,18,2);
    R("#fffaf0",41,89,2,2); R("#fffaf0",47,89,2,1); R("#fffaf0",53,89,2,2); R("#e88fa1",39,93,18,1);
    R("#86bdab",47,81,2,6);
    const flicker = t && Math.sin(s * 14) > 0 ? 1 : 0;
    R("#ffd36b",47,78,2,3); R("#f28f3b",47 + flicker,77,1,2);
  } else if (env.decor.pumpkin) {
    R("#c96a1f",42,87,16,9); R("#e8862f",43,86,14,11); R("#f3a046",45,87,3,9);
    R("#c96a1f",49,86,1,11); R("#c96a1f",53,86,1,11); R("#5e7f3f",49,83,3,3);
    const glow = env.night ? "#ffe28a" : "#5b3215";
    R(glow,46,89,3,2); R(glow,52,89,3,2); R(glow,47,93,7,1); R(glow,48,94,1,1); R(glow,52,94,1,1);
  }
  decor("ceiling");
}
const TAIL_OUTLINE = [[24,26],[29,26],[29,24],[31,24],[31,18],[32,18],[32,14],[34,14],[34,12],[37,12],[37,13],[38,13],[38,17],[36,17],[36,19],[35,19],[35,25],[34,25],[34,27],[32,27],[32,29],[27,29],[27,30],[24,30]];
const TAIL_FILL = [[25,27],[30,27],[30,25],[32,25],[32,19],[33,19],[33,15],[35,15],[35,13],[37,13],[37,16],[35,16],[35,18],[34,18],[34,25],[33,25],[33,27],[31,27],[31,28],[25,28]];
const BODY_OUTLINE = [[7,17],[24,17],[24,19],[26,19],[26,22],[27,22],[27,27],[28,27],[28,30],[27,30],[27,32],[23,32],[23,33],[8,33],[8,32],[5,32],[5,30],[4,30],[4,27],[5,27],[5,22],[6,22],[6,19],[7,19]];
const BODY_FILL = [[8,18],[23,18],[23,20],[25,20],[25,23],[26,23],[26,28],[27,28],[27,30],[25,30],[25,31],[7,31],[7,30],[5,30],[5,28],[6,28],[6,23],[7,23],[7,20],[8,20]];
const BELLY = [[11,22],[20,22],[20,24],[21,24],[21,29],[19,29],[19,31],[11,31],[11,29],[10,29],[10,24],[11,24]];
const HEAD_OUTLINE = [[2,2],[5,2],[5,3],[7,3],[7,4],[9,4],[9,5],[11,5],[11,4],[19,4],[19,5],[21,5],[21,4],[23,4],[23,3],[25,3],[25,2],[28,2],[28,3],[29,3],[29,13],[30,13],[30,18],[29,18],[29,20],[27,20],[27,21],[25,21],[25,22],[22,22],[22,23],[9,23],[9,22],[6,22],[6,21],[4,21],[4,20],[2,20],[2,18],[1,18],[1,13],[2,13]];
const HEAD_FILL = [[3,3],[5,3],[5,4],[7,4],[7,5],[9,5],[9,6],[12,6],[12,5],[19,5],[19,6],[22,6],[22,5],[24,5],[24,4],[26,4],[26,3],[28,3],[28,14],[29,14],[29,17],[28,17],[28,19],[26,19],[26,20],[24,20],[24,21],[21,21],[21,22],[10,22],[10,21],[7,21],[7,20],[5,20],[5,19],[3,19],[3,17],[2,17],[2,14],[3,14]];
const EAR_LEFT = [[4,5],[5,5],[5,6],[7,6],[7,7],[8,7],[8,8],[6,8],[6,9],[4,9]];
const EAR_RIGHT = [[27,5],[25,5],[25,6],[24,6],[24,7],[22,7],[22,8],[25,8],[25,9],[27,9]];
const MUZZLE = [[8,17],[10,17],[10,16],[14,16],[14,15],[17,15],[17,16],[21,16],[21,17],[24,17],[24,19],[22,19],[22,20],[20,20],[20,21],[11,21],[11,20],[9,20],[9,19],[7,19],[7,18],[8,18]];
// Small markings in kitten coordinates for the patterned coats: [x, y, width, height, colour key].
const TORTIE_SPECKS = [[6,7,2,1,"patchA"],[9,9,1,2,"patchB"],[12,8,2,1,"patchA"],[19,8,2,2,"patchA"],[23,7,2,1,"patchB"],[25,11,2,1,"patchA"],
  [4,12,1,2,"patchA"],[27,13,1,1,"patchB"],[8,11,1,1,"patchB"],[17,9,1,1,"patchA"],[7,25,2,1,"patchA"],[8,27,1,2,"patchB"],[22,25,2,2,"patchA"],[24,28,1,1,"patchB"]];
const SPOTS = [[6,8,2,1],[10,7,1,1],[20,7,1,1],[23,8,2,1],[5,13,1,1],[26,13,1,1],[15,7,1,2],[7,24,2,1],[8,27,2,1],[22,24,2,1],[23,27,2,1],[25,25,1,1]];
function eyeKeyFor(coat, chosen) {
  const key = eyeColours[chosen] ? chosen : coat.eyes || "classic";
  // Dark eyes would vanish on a dark coat, so those coats always get coloured eyes.
  return key === "classic" && coat.ink ? coat.eyes || "amber" : key;
}
// Animals without pointy ears get a round head. Everything else (body, eyes, outfits) is shared.
const ROUND_HEAD_OUTLINE = [[4,5],[6,5],[6,4],[25,4],[25,5],[27,5],[27,6],[28,6],[28,8],[29,8],[29,13],[30,13],[30,18],[29,18],[29,20],[27,20],[27,21],[25,21],[25,22],[22,22],[22,23],[9,23],[9,22],[6,22],[6,21],[4,21],[4,20],[2,20],[2,18],[1,18],[1,13],[2,13],[2,8],[3,8],[3,6],[4,6]];
const ROUND_HEAD_FILL = [[5,6],[7,6],[7,5],[24,5],[24,6],[26,6],[26,7],[27,7],[27,9],[28,9],[28,14],[29,14],[29,17],[28,17],[28,19],[26,19],[26,20],[24,20],[24,21],[21,21],[21,22],[10,22],[10,21],[7,21],[7,20],[5,20],[5,19],[3,19],[3,17],[2,17],[2,14],[3,14],[3,9],[4,9],[4,7],[5,7]];
const mirrorX = points => points.map(([x, y]) => [31 - x, y]);
const DOG_EAR_OUT = [[2,4],[7,4],[7,5],[8,5],[8,9],[7,9],[7,14],[6,14],[6,16],[2,16],[2,15],[1,15],[1,6],[2,6]];
const DOG_EAR_IN = [[3,5],[6,5],[6,6],[7,6],[7,8],[6,8],[6,13],[5,13],[5,15],[3,15],[3,14],[2,14],[2,7],[3,7]];
const BUNNY_EAR_OUT = [[7,-8],[10,-8],[10,-7],[11,-7],[11,6],[6,6],[6,-7],[7,-7]];
const BUNNY_EAR_IN = [[7,-7],[10,-7],[10,6],[7,6]];
const FOX_EAR_OUT = [[1,-2],[4,-2],[4,-1],[6,-1],[6,1],[8,1],[8,4],[9,4],[9,7],[1,7]];
const FOX_EAR_IN = [[2,-1],[3,-1],[3,0],[5,0],[5,2],[7,2],[7,5],[8,5],[8,7],[2,7]];
// A bushy fox tail as rows of [y, x, width].
const FOX_TAIL = [[11,33,4],[12,32,6],[13,31,7],[14,31,7],[15,31,7],[16,30,8],[17,30,8],[18,30,7],[19,29,7],[20,29,7],[21,28,7],[22,27,7],[23,26,7],[24,25,7],[25,24,7],[26,24,6],[27,24,5]];
const PANDA_INK = "#2d2a31", HORN = "#f3e6c8", PINK_EAR = "#e8a3b5";
// A pixel circle: the rows get narrower at the top and bottom.
function blob(R, x, y, size, colour) {
  const cuts = size >= 8 ? [2, 1] : size >= 5 ? [1] : [];
  for (let row = 0; row < size; row++) {
    const k = Math.min(row, size - 1 - row), cut = k < cuts.length ? cuts[k] : 0;
    R(colour, x + cut, y + row, size - 2 * cut, 1);
  }
}
function drawKitten(ctx, coatName, pose) {
  const coat = coats[coatName] || coats.ginger;
  const species = speciesInfo[pose.species] ? pose.species : "cat";
  const ink = coat.ink || "#543e45";
  const lid = species === "panda" ? "#f3eee6" : coat.ink ? "#a397ab" : ink;
  const R = pen(ctx);
  const pattern = coat.pattern || "tabby";
  const wearing = pose.wearing || {};
  const worn = slotList.map(([slot]) => wearing[slot]).filter(id => shopItems[id]);
  for (const id of worn) drawWearable(ctx, id, "behind");
  const swing = y => Math.round((pose.tail || 0) * Math.min(1, Math.max(0, (26 - y) / 14)));
  const sway = points => points.map(([x, y]) => [x + swing(y), y]);
  const tailFill = pattern === "points" ? coat.point : pattern === "calico" ? coat.patchA : coat.shade;
  const light = species === "fox" ? "#fffaf0" : coat.light;
  const earFill = side => (pattern === "points" ? coat.point : pattern === "calico" ? (side ? coat.patchB : coat.patchA) : coat.shade);
  // Tails.
  if (species === "cat" || species === "dragon") {
    poly(ctx, ink, sway(TAIL_OUTLINE)); poly(ctx, tailFill, sway(TAIL_FILL));
    if (species === "cat") R(pattern === "points" ? coat.point : coat.light, 35 + swing(13), 13, 2, 2);
    else {
      const s = swing(10);
      R(ink, 36 + s, 7, 2, 1); R(ink, 35 + s, 8, 4, 1); R(ink, 34 + s, 9, 6, 2); R(ink, 35 + s, 11, 4, 1);
      R(HORN, 36 + s, 8, 2, 1); R(HORN, 35 + s, 9, 4, 2);
      for (const y of [16, 21]) R(HORN, 34 + swing(y) - (y > 18 ? 2 : 0), y, 2, 1);
    }
  } else if (species === "fox") {
    for (const [y, x, w] of FOX_TAIL) R(ink, x - 1 + swing(y), y, w + 2, 1);
    R(ink, 33 + swing(10), 10, 4, 1);
    for (const [y, x, w] of FOX_TAIL) R(y <= 14 ? "#fffaf0" : coat.main, x + swing(y), y, w, 1);
    for (const [y, x] of FOX_TAIL.slice(4)) R(coat.shade, x + swing(y), y, 1, 1);
  } else if (species === "dog") {
    const at = y => 27 + Math.round((26 - y) * .35) + swing(y) * 2;
    for (let y = 15; y <= 27; y++) R(ink, at(y) - 1, y, 4, 1);
    for (let y = 16; y <= 26; y++) R(y <= 17 ? coat.light : tailFill, at(y), y, 2, 1);
  } else if (species === "bunny") {
    blob(R, 25, 23, 7, ink); blob(R, 26, 24, 5, coat.light);
  } else if (species === "panda") {
    blob(R, 26, 24, 4, PANDA_INK);
  } else if (species === "mouse") {
    for (let i = 0; i < 16; i++) {
      const x = 26 + i + (i > 6 ? swing(26 - i) : 0), y = 28 - Math.round(i * .5) - Math.round(Math.sin(i / 2.4) * 1.4);
      R("#c97f94", x, y, 1, 2); R(PINK_EAR, x, y, 1, 1);
    }
  }
  poly(ctx, ink, BODY_OUTLINE); poly(ctx, coat.main, BODY_FILL);
  if (pattern === "tabby") { R(coat.shade,6,23,3,2); R(coat.shade,23,22,3,2); }
  if (pattern === "calico") { R(coat.patchA,6,24,4,5); R(coat.patchB,22,24,4,4); }
  poly(ctx, light, BELLY);
  if (species === "dragon") { R(coat.shade,11,25,10,1); R(coat.shade,11,28,10,1); }
  if (species === "panda") { R(PANDA_INK,5,21,4,8); R(PANDA_INK,23,21,4,8); }
  const paw = species === "panda" ? PANDA_INK : pattern === "points" ? coat.point : light;
  R(paw,6,29,6,2); R(paw,20,29,6,2); R(ink,11,29,1,3); R(ink,20,29,1,3);
  // Ears and horns that sit behind the head.
  if (species === "bunny") {
    for (const [out, inner, stripe] of [[BUNNY_EAR_OUT, BUNNY_EAR_IN, 8], [mirrorX(BUNNY_EAR_OUT), mirrorX(BUNNY_EAR_IN), 22]]) {
      poly(ctx, ink, out); poly(ctx, pattern === "points" ? coat.point : coat.main, inner); R(PINK_EAR, stripe, -6, 1, 10);
    }
  } else if (species === "fox") {
    for (const [out, inner, tip] of [[FOX_EAR_OUT, FOX_EAR_IN, 2], [mirrorX(FOX_EAR_OUT), mirrorX(FOX_EAR_IN), 27]]) {
      poly(ctx, ink, out); poly(ctx, coat.main, inner); R("#2b2226", tip, -1, 2, 2);
    }
  } else if (species === "panda") {
    blob(R, 2, 1, 7, PANDA_INK); blob(R, 22, 1, 7, PANDA_INK);
  } else if (species === "mouse") {
    for (const x of [0, 21]) { blob(R, x, -2, 10, ink); blob(R, x + 1, -1, 8, pattern === "points" ? coat.point : coat.main); blob(R, x + 3, 1, 4, PINK_EAR); }
  } else if (species === "dragon") {
    // Curved horns and little fins at the sides of the head.
    R(ink,4,-2,3,1); R(ink,4,-1,4,1); R(ink,5,0,4,1); R(ink,5,1,5,4); R(HORN,5,-1,2,1); R(HORN,6,0,2,1); R(HORN,6,1,3,3);
    R(ink,24,-2,3,1); R(ink,23,-1,4,1); R(ink,22,0,4,1); R(ink,21,1,5,4); R(HORN,24,-1,2,1); R(HORN,23,0,2,1); R(HORN,22,1,3,3);
    R(ink,-1,8,3,5); R(coat.shade,0,9,2,3); R(ink,29,8,3,5); R(coat.shade,29,9,2,3);
  }
  const pointy = species === "cat" || species === "fox";
  poly(ctx, ink, pointy ? HEAD_OUTLINE : ROUND_HEAD_OUTLINE); poly(ctx, coat.main, pointy ? HEAD_FILL : ROUND_HEAD_FILL);
  if (pattern === "calico") { R(coat.patchA,4,6,7,5); R(coat.patchA,3,8,3,4); R(coat.patchB,20,6,7,4); R(coat.patchB,24,9,4,3); }
  if (pattern === "tortie") for (const [x, y, w, h, key] of TORTIE_SPECKS) R(coat[key], x, y, w, h);
  if (pattern === "spotted") for (const [x, y, w, h] of SPOTS) R(coat.spots, x, y, w, h);
  if (pattern === "points" && pointy) { R(coat.point,3,3,2,5); R(coat.point,5,4,2,2); R(coat.point,26,3,2,5); R(coat.point,24,4,2,2); }
  if (pointy) { const inner = species === "fox" ? "#fbe3d0" : "#d48e88"; poly(ctx, inner, EAR_LEFT); poly(ctx, inner, EAR_RIGHT); }
  if (pattern === "tabby") { R(coat.shade,12,5,2,3); R(coat.shade,16,5,2,4); R(coat.shade,19,6,1,2); R(coat.shade,3,12,3,1); R(coat.shade,26,12,3,1); }
  if (pattern === "points") {
    const mask = mix(coat.point, coat.main, .3);
    R(mask,8,12,5,4); R(mask,19,12,5,4); poly(ctx, mask, MUZZLE);
  } else poly(ctx, light, MUZZLE);
  if (species === "fox") { R("#fffaf0",2,15,6,4); R("#fffaf0",24,15,6,4); }
  if (species === "panda") {
    R(PANDA_INK,7,12,5,5); R(PANDA_INK,8,11,3,1); R(PANDA_INK,8,17,3,1);
    R(PANDA_INK,19,12,5,5); R(PANDA_INK,20,11,3,1); R(PANDA_INK,20,17,3,1);
  }
  // Floppy puppy ears hang over the sides of the face.
  if (species === "dog") {
    poly(ctx, ink, DOG_EAR_OUT); poly(ctx, earFill(0), DOG_EAR_IN);
    poly(ctx, ink, mirrorX(DOG_EAR_OUT)); poly(ctx, earFill(1), mirrorX(DOG_EAR_IN));
  }
  const gx = pose.gx || 0, gy = pose.gy || 0;
  if (pose.eyes === "happy") { R(lid,8,14,4,1); R(lid,8,15,1,1); R(lid,11,15,1,1); R(lid,20,14,4,1); R(lid,20,15,1,1); R(lid,23,15,1,1); }
  else if (pose.eyes === "blink") { R(lid,8,15,4,1); R(lid,20,15,4,1); }
  else if (pose.eyes === "sleep") { R(lid,8,14,1,1); R(lid,9,15,2,1); R(lid,11,14,1,1); R(lid,20,14,1,1); R(lid,21,15,2,1); R(lid,23,14,1,1); }
  else {
    const eyeKey = eyeKeyFor(coat, pose.eyeColour);
    for (const [ex, inner] of [[9 + gx, 1], [21 + gx, 0]]) {
      const ey = 13 + gy;
      // Dark eyes would vanish in a panda's eye patches, so pandas get bright eyes with dark pupils.
      if (eyeKey === "classic" && species !== "panda") { R(ink, ex, ey, 2, 3); R("#fff7ea", ex, ey, 1, 1); continue; }
      R(eyeKey === "classic" ? "#fff7ea" : eyeColours[eyeKey].colour, ex, ey, 2, 3);
      R("#1d1a20", ex + (gx > 0 ? 1 : gx < 0 ? 0 : inner), ey + 1, 1, 2);
      if (eyeKey !== "classic") R("#fff7ea", ex, ey, 1, 1);
    }
  }
  if (pose.blush) { R("#df8f88",5,16,3,1); R("#df8f88",24,16,3,1); }
  const mouth = pattern === "points" ? "#3a2a24" : ink;
  if (species === "dog") {
    R("#2b2226",13,15,5,2); R("#2b2226",14,17,3,1); R("#8f8790",14,15,1,1);
    if (pose.meow) { R(mouth,14,18,3,3); R("#d9707e",15,19,1,2); }
    else { R(mouth,15,18,1,1); R(mouth,13,19,2,1); R(mouth,16,19,2,1); if (pose.eyes === "happy") R("#e47c8a",15,19,2,2); }
  } else if (species === "dragon") {
    R(ink,13,16,1,1); R(ink,17,16,1,1);
    if (pose.meow) { R(ink,13,18,5,3); R("#f5c542",14,18,3,2); R("#f28f3b",15,19,1,2); }
    else { R(ink,13,18,1,1); R(ink,14,19,3,1); R(ink,17,18,1,1); }
  } else {
    const nose = { cat: "#a76167", fox: "#2b2226", panda: PANDA_INK }[species] || "#e79aae";
    R(nose, 14, 16, 3, species === "panda" ? 2 : 1);
    if (pose.meow) { R(mouth,14,17,3,3); R(species === "bunny" ? "#ffffff" : "#d9707e", 15, 18, 1, 2); }
    else { R(mouth,15,17,1,1); R(mouth,13,18,2,1); R(mouth,16,18,2,1); }
  }
  // Whiskers for the kitten, the bunny and the mouse (the mouse has extra-long ones).
  if (species === "cat" || species === "bunny") { R("#786068",0,16,4,1); R("#786068",27,16,4,1); }
  if (species === "mouse") { R("#786068",-2,15,6,1); R("#786068",-1,17,5,1); R("#786068",27,15,6,1); R("#786068",27,17,5,1); }
  if (pose.level >= 2 && !wearing.neck && !wearing.body) { R("#936079",10,23,10,2); R("#eeb568",14,25,3,2); }
  for (const slot of ["body", "back", "neck", "face", "head", "paw"]) if (shopItems[wearing[slot]]) drawWearable(ctx, wearing[slot]);
}
// A head-and-shoulders portrait for avatars and the coat picker. Tall ears push the picture down a little.
function drawPortrait(canvas, coatName, eyeColour, wearing = {}, species = "cat") {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(Math.round((canvas.width - 32) / 2), canvas.height - 26 + (speciesInfo[species]?.lift || 0));
  drawKitten(ctx, coatName, { eyes: "open", tail: 0, eyeColour, wearing, level: 1, species });
  ctx.restore();
}
// Pictures of room things for the room designer.
function drawRoomIcon(canvas, id, kind = roomItems[id]?.kind) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  if (kind === "floor" || kind === "curtains" || kind === "lamp") { drawRoomCrop(ctx, { [kind]: id }, roomIconCrops[kind]); return; }
  const R = pen(ctx), item = roomItems[id]?.kind === kind ? roomItems[id] : null;
  const wall = kind === "wall" && item ? item.colours : classicWall, rug = kind === "rug" && item ? item.colours : classicRug;
  ctx.clearRect(0, 0, 64, 64);
  R(wall[0], 0, 0, 64, 44);
  for (let x = 2; x < 64; x += 9) { R(wall[1], x, 0, 2, 44); R(wall[2], x + 3, 0, 1, 44); }
  if (kind === "wall" && item?.stars) for (const [x, y] of [[7, 8], [30, 14], [50, 6], [18, 28], [44, 32], [58, 22]]) R("#f4e8b0", x, y, 2, 2);
  R(classicFloor[2], 0, 44, 64, 20);
  R(rug[1], 8, 46, 48, 12);
  if (kind === "rug" && item?.rainbow) rainbowStripes.forEach((colour, i) => R(colour, 8, 46 + i * 2, 48, 2));
  R(rug[2], 10, 48, 44, 2); R(rug[0], 8, 56, 48, 2);
}
// Floors, curtains and lamps are shown as a corner of a tiny empty room.
const roomIconCrops = { floor: [0, 44], curtains: [0, 2], lamp: [152, 18] };
const emptySpots = Object.fromEntries(spotOrder.map(spot => [spot, ""]));
let roomIconCanvas = null;
function drawRoomCrop(ctx, room, [sx, sy]) {
  roomIconCanvas ||= Object.assign(document.createElement("canvas"), { width: 192, height: 108 });
  const off = roomIconCanvas.getContext("2d");
  if (!off) return;
  drawRoomBack(off, { ...currentEnv, decor: {} }, 0, { room: { ...room, spots: emptySpots }, level: 1 });
  ctx.clearRect(0, 0, 64, 64);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(roomIconCanvas, sx, sy, Math.min(64, 192 - sx), Math.min(64, 108 - sy), 0, 0, Math.min(64, 192 - sx), Math.min(64, 108 - sy));
}
// A decoration on its own, as big as fits. Very wide things show their middle.
function drawDecorIcon(canvas, id, level = 1) {
  const ctx = canvas.getContext("2d"), item = decorItems[id];
  if (!ctx || !item) return;
  const scale = Math.max(1, Math.floor(56 / Math.max(item.h, Math.min(item.w, 28))));
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(Math.floor((canvas.width - item.w * scale) / 2), Math.floor((canvas.height - item.h * scale) / 2));
  ctx.scale(scale, scale);
  item.draw(pen(ctx), 0, 0, { ctx, env: { ...currentEnv, night: false }, t: 0, s: 0, scene: { level }, time: () => new Date(2020, 0, 1, 10, 10) });
  ctx.restore();
}
