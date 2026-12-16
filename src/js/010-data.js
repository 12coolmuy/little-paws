"use strict";
const byId = id => document.getElementById(id);
const STORAGE_KEY = "lapki.family.v1";
const ACTIVE_KEY = "lapki.active.v1";
const SOUND_KEY = "lapki.sound.v1";
const SETTINGS_KEY = "lapki.settings.v1";
const HEARTS_PER_LEVEL = 5;
const PLAY_MS = 2600;
// Each coat is a palette plus a pattern that drawKitten knows how to paint.
const coats = {
  ginger: { label: "Ginger tabby", name: "Peaches", main: "#eaa76f", shade: "#ca8059", light: "#ffe3b0", pattern: "tabby" },
  gray: { label: "Grey tabby", name: "Smokey", main: "#99a7bc", shade: "#748498", light: "#e9eced", pattern: "tabby" },
  cream: { label: "Cream tabby", name: "Mochi", main: "#efcfaa", shade: "#c59f83", light: "#fff3d5", pattern: "tabby" },
  brown: { label: "Brown tabby", name: "Hazel", main: "#b08a63", shade: "#765a40", light: "#efdcc2", pattern: "tabby" },
  black: { label: "Black", name: "Shadow", main: "#3d3943", shade: "#2b2830", light: "#5a5462", pattern: "solid", ink: "#1c1a20", eyes: "amber" },
  white: { label: "White", name: "Snowball", main: "#f7f4ef", shade: "#ddd6ce", light: "#ffffff", pattern: "solid", eyes: "blue" },
  tuxedo: { label: "Tuxedo", name: "Oreo", main: "#3a3640", shade: "#28252d", light: "#f7f3ec", pattern: "tuxedo", ink: "#1c1a20", eyes: "green" },
  calico: { label: "Calico", name: "Patches", main: "#f8f2e8", shade: "#ded4c6", light: "#ffffff", patchA: "#e5974f", patchB: "#4a4048", pattern: "calico" },
  siamese: { label: "Siamese", name: "Luna", main: "#f3e8d6", shade: "#dcc9ad", light: "#fbf5ea", point: "#6e5244", pattern: "points", eyes: "blue" },
  tortie: { label: "Tortoiseshell", name: "Toffee", main: "#4b3b36", shade: "#35292a", light: "#6f5249", patchA: "#d98b45", patchB: "#a9642f", pattern: "tortie", ink: "#1f1918", eyes: "copper" },
  lilac: { label: "Lilac", name: "Lavender", main: "#c5b5c6", shade: "#a594a8", light: "#ede3ec", pattern: "solid" },
  spotted: { label: "Spotted", name: "Ziggy", main: "#e3b36d", shade: "#b07a42", light: "#f8e6c4", spots: "#5e3d25", pattern: "spotted", eyes: "green" }
};
const eyeColours = {
  classic: { label: "Dark", colour: "#543e45" },
  amber: { label: "Amber", colour: "#e0a128" },
  green: { label: "Green", colour: "#6aa84f" },
  blue: { label: "Blue", colour: "#5b9bd5" },
  copper: { label: "Copper", colour: "#c96a2c" }
};
const roleNames = { child: "Child", adult: "Parent" };
const partsOfDay = { morning: "Morning", afternoon: "Afternoon", evening: "Evening", any: "Any time" };
const starterTasks = {
  child: [["Brush my teeth", "morning"], ["Put away my toys", "evening"], ["Read for 10 minutes", "evening"]],
  adult: [["Water the plants", "morning"], ["Go for a walk", "afternoon"], ["Read together", "evening"]]
};
// Outfit slots: [id, label in the outfit list, label on the shop filter].
const slotList = [["head", "Head", "Hats"], ["face", "Face", "Face"], ["neck", "Neck", "Neck"], ["body", "Body", "Clothes"], ["back", "Back", "Back"], ["paw", "Paws", "Paws"]];
// Mirror the left half of a symmetrical pixel picture. With odd widths the half's last column is the middle.
function sym(rows, odd = true) {
  const width = Math.max(...rows.map(row => row.length));
  return rows.map(row => { const half = row.padEnd(width, "."); return half + [...(odd ? half.slice(0, -1) : half)].reverse().join(""); });
}
// Wearables are pixel maps in kitten coordinates. Each letter is a colour from threadColours.
// Items with layer "behind" are painted before the kitten, so wings and balloons sit behind it.
const shopItems = {
  bow: { name: "Cherry bow", slot: "head", price: 1, origin: [19,-1], pixels: [
    ".xx........xx.", "xprxx....xxrpx", "xprrrx..xrrrpx", "xrrpprxxrpprrx",
    ".xrrrxppxrrrx.", ".xpppxrrxpppx.", "xprrxxxxxxrrpx", "xrrx......xrrx", ".xx........xx."
  ] },
  clip: { name: "Flower clip", slot: "head", price: 1, origin: [3,4], pixels: [".xx.xx.", "xppxppx", ".xpYpx.", "xppxppx", ".xx.xx."] },
  crown: { name: "Daisy crown", slot: "head", price: 2, origin: [3,1], iconColumns: [5,18], pixels: [
    ".d....d....d....d....d..", "dYd..dYd..dYd..dYd..dYd.", ".d.gg.d.gg.d.gg.d.gg.d..", "GggGggGggGggGggGggGggGgg"
  ] },
  party: { name: "Party hat", slot: "head", price: 2, origin: [10,-6], pixels: [
    ".....YY.....", "....YYYY....", ".....xx.....", "....xbbx....", "....xppx....", "...xbbbbx...",
    "...xppppx...", "..xbbbbbbx..", "..xppppppx..", ".xbbbbbbbbx.", ".xxxxxxxxxx."
  ] },
  bunny: { name: "Bunny ears", slot: "head", price: 2, origin: [8,-6], pixels: sym([
    "..xx....", ".xddx...", ".xdpx...", ".xdpx...", ".xdpx...", ".xdpx...", ".xdpx...", "..xdx...", "..xdx...", "xxxxxxxx", "xPPPPPPP"
  ]) },
  beret: { name: "Star beret", slot: "head", price: 3, origin: [2,-5], pixels: [
    ".............xxx.........", "............xllx.........", "......xxxxxxxllxxxx......",
    "....xxlllllllllllllxx....", "..xxllvllllllllllllllxx..", ".xlllvYvlllllllllllllllx.",
    "xlllvYYYvlllllllllllllllx", "xllllvYvllllllllllllllnnx", ".xllllvlllllllllllllnnnx.",
    "..xxnnnnnnnnnnnnnnnnnxx..", "....xxxxxxxxxxxxxxxxx...."
  ] },
  chef: { name: "Chef’s hat", slot: "head", price: 3, origin: [8,-5], pixels: sym([
    "....xxxx", "..xxdddd", ".xdddddd", "xddddddd", "xdddeddd", ".xdddddd", "..xddddd", "..xddddd", "..xeeeee", "..xxxxxx"
  ]) },
  santa: { name: "Cosy holiday hat", slot: "head", price: 3, origin: [7,-6], pixels: [
    ".............dd...", "...........xxdddd.", ".........xxccxdd..", ".......xxccccx....", "......xcccccx.....",
    ".....xccccccx.....", "....xcccCcccx.....", "...xccccccccCx....", "..xcccCccccccccx..", ".xddddddddddddddx.", ".xdedddedddedddex."
  ] },
  sunhat: { name: "Sun hat", slot: "head", price: 3, origin: [1,-3], pixels: sym([
    "..........xxxxx", ".........xwwwww", "........xwwwwww", "........xrrrrrr", "..xxxxxxwwwwwww", "xxwwwwwwwwwwwww", ".xxooowwwwwwwww", "...xxxxxxxxxxxx"
  ]) },
  glasses: { name: "Round glasses", slot: "face", price: 3, origin: [6,11], pixels: [
    ".xxxxx......xxxxx.", "x.....xxxxxx.....x", "x.h...x....x.h...x",
    "x.....x....x.....x", "x.....x....x.....x", ".xxxxx......xxxxx."
  ] },
  pirate: { name: "Pirate hat", slot: "head", price: 4, origin: [4,-2], pixels: sym([
    "..........xx", ".......xxxkk", "...xxkkkkkdd", "..xkkkkkkkdk", ".xkkkkkkkkkd", "xYYYYYYYYYYY", ".xxxxxxxxxxx"
  ]) },
  headphones: { name: "Headphones", slot: "head", price: 4, origin: [-1,0], pixels: sym([
    "....xxxxxxxxxxxxx", "...xnnnnnnnnnnnnn", "..xnx", "..xnx", "..xnx", "..xnx", "..xnx", "..xnx", "..xnx",
    ".xxx", "xnnnx", "xnvnx", "xnvnx", "xnnnx", ".xxx"
  ], false) },
  wizard: { name: "Wizard hat", slot: "head", price: 5, origin: [7,-7], pixels: [
    "...........xx.....", ".........xxqx.....", "........xqqx......", ".......xqqqx......",
    ".......xqYqx......", "......xqqqqqx.....", "......xqqYqqx.....", ".....xqqqqYqqx....",
    ".....xqYqqqqqx....", "....xqqqqqqqqqx...", "....xYYYYYYYYYx...", "xQQQQQQQQQQQQQQQQx",
    ".xxxxxxxxxxxxxxxx."
  ] },
  halo: { name: "Shining halo", slot: "head", price: 5, origin: [9,-6], pixels: ["...YYYYYYYY...", ".YYw......wYY.", "...YYYYYYYY..."] },
  goldcrown: { name: "Gold crown", slot: "head", price: 6, origin: [9,-2], pixels: [
    "x.....xx.....x", "xYx..xYYx..xYx", "xYYxxYYYYxxYYx", "xYYYYYYYYYYYYx",
    "xYrYYYbbYYYrYx", "xoooooooooooox", "xxxxxxxxxxxxxx"
  ] },
  moustache: { name: "Fancy moustache", slot: "face", price: 1, origin: [8,17], pixels: sym(["......kk", "k..kkkkk", ".kkkk..."], false) },
  patch: { name: "Pirate eye patch", slot: "face", price: 2, origin: [3,7], pixels: [
    ".....................kkk", "..................kkk...", "...............kkk......", "............kkk.........",
    ".........kkk............", ".....kkkk...............", "kkkkkkkkk...............", ".....kkkk...............",
    ".....kkkk...............", "......kk................"
  ] },
  hearts: { name: "Heart glasses", slot: "face", price: 3, origin: [6,11], pixels: sym([".xx.xx...", "xjjxjjxxx", "xjjjjjx..", ".xjjjx...", "..xjx....", "...x....."], false) },
  mask: { name: "Hero mask", slot: "face", price: 3, origin: [2,12], pixels: sym(["..xxxxxxxxxxxx", ".xCCCCC..CCCCC", "xCCCCCC..CCCCC", ".xxCCCC..CCCxx"], false) },
  shades: { name: "Cool shades", slot: "face", price: 4, origin: [6,12], pixels: [
    "xxxxxxxxxxxxxxxxxx", "xkhkkkx....xkhkkkx", "xkkkkkx....xkkkkkx", ".xkkkx......xkkkx.", "..xxx........xxx.."
  ] },
  monocle: { name: "Monocle", slot: "face", price: 4, origin: [19,11], pixels: [
    ".YYYY..", "YZZZZY.", "YZZZZY.", "YZZZZY.", "YZZZZY.", ".YYYYo.", ".....o.", "......o", "......o"
  ] },
  scarf: { name: "Cozy scarf", slot: "neck", price: 1, origin: [7,20], pixels: [
    ".xxxxxxxxxxxxxxxx.", "xccCccCccCccCccCcx", ".xccccccccccccccx.", "...........xcex...",
    "...........xccx...", "...........xeex...", "...........xccx...", "...........xxxx..."
  ] },
  bell: { name: "Bell collar", slot: "neck", price: 1, origin: [9,22], pixels: [
    ".xxxxxxxxxxxx.", "xccccccccccccx", ".xxxxxYYxxxxx.", ".....xYYx.....", "......xx......"
  ] },
  bowtie: { name: "Bow tie", slot: "neck", price: 1, origin: [11,21], pixels: sym(["xxx..", "xrrxx", "xrrrC", "xrrxx", "xxx.."], false) },
  bandana: { name: "Bandana", slot: "neck", price: 2, origin: [7,20], pixels: sym([
    "xxxxxxxxx", ".xBBdBBBB", "..xBBBBdB", "...xBdBBB", "....xBBBd", ".....xBBB", "......xBB", ".......xx"
  ], false) },
  necklace: { name: "Amethyst necklace", slot: "neck", price: 3, origin: [9,22], pixels: sym(["vv.....", "..vv...", "....vvv", "......p"], false) },
  medal: { name: "Gold medal", slot: "neck", price: 5, origin: [12,21], pixels: sym(["BB..", ".BB.", "..BB", "..xx", ".xYY", "xYYo", "xYYY", ".xYY", "..xx"], false) },
  tutu: { name: "Ballet tutu", slot: "body", price: 2, origin: [3,24], iconColumns: [4,22], pixels: [
    "....xxxxxxxxxxxxxxxxxx....", "..xxppppppppppppppppppxx..", ".xpPpPpPpPpPpPpPpPpPpPpPx.",
    "xppppppppppppppppppppppppx", ".xxxxxxxxxxxxxxxxxxxxxxxx."
  ] },
  sweater: { name: "Mint sweater", slot: "body", price: 2, origin: [5,22], pixels: [
    "....xxx.........xxx....", "..xxmmxxxxxxxxxxxmmxx..", ".xmmmtmmtmtmtmmtmmmtmx.",
    "xmmtmmmmmmmmmmmmmmmmmtx", "xmmmmmWmmmmmmmmWmmmmmmx", "xtttmmmWmmmmmmWmmmttttx",
    ".xxxtmmmWmmmmWmmmtmxxx.", "....xmmmmWmmWmmmtmx....", "....xtttttttttttttx....", ".....xxxxxxxxxxxxx....."
  ] },
  overalls: { name: "Denim overalls", slot: "body", price: 3, origin: [5,22], pixels: sym([
    "....xBx.....", "....xBx.....", "....xYx.....", "...xxBxxxxxx", "...xBBBBBBBB", "...xBBBxxxxx", "..xBBBBxBBBB", "..xBBBBxxxxx", ".xBBBBBBBBBB", ".xxxxxxxxxxx"
  ]) },
  raincoat: { name: "Sunny raincoat", slot: "body", price: 4, origin: [4,21], pixels: [
    ".....xxx.........xxx.....", "...xxYYYxxxxxxxxxYYYxx...", "..xYYYwwYYYYYYYYYwwYYYx..",
    ".xYYYYYwwYYYoYYYwwYYYYYx.", "xYYYYYYYwwYYoYYwwYYYYYYYx", "xYYooYYYYYYYxYYYYYYYooYYx",
    ".xoooYYYoooYxYoooYYYooox.", "..xxxYYYwwYYoYYwwYYYxxx..", "....xYYYooYYxYYooYYYx....",
    "....xYYYYYYYoYYYYYYYx....", "....xooooooooooooooox....", ".....xxxxxxxxxxxxxxx....."
  ] },
  spacesuit: { name: "Space suit", slot: "body", price: 7, origin: [4,21], pixels: sym([
    ".....xxxxxxxx", "...xxddddeeee", "..xdddddddddd", ".xddddddddddd", "xdddddxxxxxxx", "xdddddxqbYrbq",
    "xdddddxqqqqqq", "xdddddxxxxxxx", ".xddddddddddd", ".xeeeeeeeeeee", ".xddddddddddd", "..xxxxxxxxxxx"
  ]) },
  cape: { name: "Starry cape", slot: "back", price: 5, origin: [4,21], pixels: [
    "....xxxxxxxYYxxxxxxx....", "..xxqqqqqqxYYxqqqqqqxx..", ".xqqYqqqqqx..xqqqqYqqqx.",
    "xqqqqqqqqx....xqqqqqqqqx", "xqqqqqYqx......xqYqqqqqx", "xqYqqqqqx......xqqqqqYqx",
    "xqqqqqqx........xqqqqqqx", "xQqqqqqx........xqqqqqQx", "xQQqqYqx........xqYqqQQx",
    "xQQQQQQx........xQQQQQQx", "xxxxxxxx........xxxxxxxx"
  ] },
  balloon: { name: "Red balloon", slot: "back", price: 2, layer: "behind", origin: [31,-9], pixels: [
    "...xxxxx...", ".xxcccccxx.", ".xcdcccccx.", "xcdcccccccx", "xccccccccCx", "xcccccccCCx", ".xccccccCx.", "..xcccCCx..", "...xxxxx...",
    ".....x.....", "....x......", "....x......", ".....x.....", ".....x.....", "....x......", "....x......", ".....x.....", ".....x.....", "....x......", "....x......"
  ] },
  fairy: { name: "Fairy wings", slot: "back", price: 4, layer: "behind", origin: [-12,9], pixels: sym([
    "..xxx", ".xzzzxx", "xzzvzzzxx", "xzzzvzzzzxx", "xzzzzvzzzzzxx", ".xzzzzvzzzzzzx", ".xzzzzzvzzzzzzx",
    "..xzzzzzzzzzzzx", "...xxxzzzzzzzzx", "..xzzzzzzzzzzx", ".xzzvzzzzzzzx", ".xzzzvzzzzxx", "..xzzzzzxx", "...xxxxx", "............................"
  ], false) },
  dragon: { name: "Dragon wings", slot: "back", price: 8, layer: "behind", origin: [-12,8], pixels: sym([
    "x", "xx", "xGx", "xGGxx", "xGgGGxx", "xGgGGGGxx", "xGGgGGGGGxx", "xGGGgGGGGGGx", "xGGGGgGGGGGGx", ".xGGGGgGGGGGx", "..xGGxGGGxGGx", "...x..xx..xx", "............................"
  ], false) }
};
// A few pieces reuse a shape in new colours.
const recolour = (pixels, map) => pixels.map(row => row.replace(/./g, ch => map[ch] ?? ch));
Object.assign(shopItems, {
  pyjamas: { name: "Striped pyjamas", slot: "body", price: 3, origin: [5,22],
    pixels: shopItems.sweater.pixels.map((row, i) => row.replace(/m/g, i % 2 ? "d" : "b").replace(/[tW]/g, "B")) },
  hoodie: { name: "Lavender hoodie", slot: "body", price: 3, origin: [5,22], pixels: recolour(shopItems.sweater.pixels, { m: "l", t: "n", W: "n" }) },
  dress: { name: "Blossom dress", slot: "body", price: 4, origin: [5,22], pixels: recolour(shopItems.sweater.pixels, { m: "p", t: "P", W: "Y" }) },
  angel: { name: "Angel wings", slot: "back", price: 6, layer: "behind", origin: [-12,9], pixels: recolour(shopItems.fairy.pixels, { z: "d", v: "e" }) }
});
// Batch three: more hats, face fun, neckwear, outfits, backpacks and things to hold in a paw.
// Items with `earn` can't be bought: a badge unlocks them, so focus habits pay off in the wardrobe too.
const heldStick = (top, colour) => [...top, ...[9, 8, 7, 6, 5, 4, 3, 2, 1].map(col => ".".repeat(col) + colour + ".".repeat(13 - col))];
Object.assign(shopItems, {
  sprout: { name: "Little sprout", slot: "head", price: 1, isNew: true, origin: [11,-3], pixels: [
    ".gg...gg.", "gGgg.ggGg", ".gGg.gGg.", "..ggGgg..", "....G....", "....G....", "....G...."
  ] },
  bee: { name: "Bee antennae", slot: "head", price: 2, isNew: true, origin: [8,-6], pixels: sym([
    ".kk.....", "kkkk....", ".kk.....", "..k.....", "...k....", "...k....", "....k...", "....k...", ".....k..", "xxxxxxxx", "xYkYkYkY"
  ]) },
  tophat: { name: "Top hat", slot: "head", price: 4, isNew: true, origin: [8,-7], pixels: sym([
    "..xxxxxx", "..xkkkkk", "..xkhkkk", "..xkhkkk", "..xkkkkk", "..xkkkkk", "..xrrrrr", "..xrrrrr", "..xkkkkk", "xxxxxxxx", "xkkkkkkk", ".xxxxxxx"
  ]) },
  unicorn: { name: "Unicorn horn", slot: "head", price: 4, isNew: true, origin: [12,-6], pixels: sym([
    "...x", "..xY", "..xw", "..xY", ".xwY", ".xYw", ".xwY", "xYwY", "xwYw", "xxxx"
  ]) },
  viking: { name: "Viking helmet", slot: "head", price: 5, isNew: true, origin: [3,-4], pixels: sym([
    "x............", "xex..........", ".xex....xxxxx", ".xeex.xxsssss", "..xeexsssssss", "...xxssssssss", "....xYSYSYSYS", "....xSSSSSSSS", "....xxxxxxxxx"
  ]) },
  thinkingcap: { name: "Thinking cap", slot: "head", price: 0, earn: "focus-5", isNew: true, origin: [5,-3], pixels: [
    ".........xxx.........", ".....xxxxkkkxxxx.....", "..xxxkkkkkkkkkkkxxx..", "xxkkkkkkkkkkkkkkkkkxx",
    "..xxxkkkkkkkkkkkxxxYx", ".....xkkkkkkkkkx....Y", ".....xkkkkkkkkkx...YY", ".....xxxxxxxxxxx...YY"
  ] },
  freckles: { name: "Freckles", slot: "face", price: 1, isNew: true, origin: [5,15], pixels: sym([".o.o.......", "..o.o......"], false) },
  clownnose: { name: "Clown nose", slot: "face", price: 1, isNew: true, origin: [13,15], pixels: [".ccc.", "cdccc", ".ccc."] },
  starglasses: { name: "Star glasses", slot: "face", price: 3, isNew: true, origin: [6,11], pixels: sym([
    "...Y.....", "..YjY....", "YYjjjYYxx", ".YjjjY...", "..YjY....", ".Y...Y..."
  ], false) },
  lei: { name: "Flower lei", slot: "neck", price: 2, isNew: true, origin: [7,21], pixels: sym(["pp.rr.YY.", "pYprYrYdY", ".pp.rr.YY"], false) },
  necktie: { name: "Necktie", slot: "neck", price: 2, isNew: true, origin: [13,21], pixels: sym(["xxx", "xBB", ".xB", ".xb", "xBB", "xbB", "xBB", ".xB", "..x"], false) },
  pendant: { name: "Star pendant", slot: "neck", price: 3, isNew: true, origin: [10,22], pixels: sym(["o.....", ".o....", "..o...", "...o.Y", "....YY", ".....Y"], false) },
  backpack: { name: "School backpack", slot: "back", price: 2, isNew: true, origin: [7,20],
    pixels: sym(["..xx.....", "..xc.....", "..xc.....", "..xc.....", "..xY.....", "..xc.....", "..xc.....", "..xc.....", "..xx....."], false),
    behind: { origin: [-1,15], pixels: sym(["..xxx", ".xccx", "xcccx", "xcCcx", "xcCcx", "xcccx", "xYYYx", "xcccx", "xcccx", "xcccx", "xcccx", ".xxx.", "................."], false) },
    icon: ["..xxxxxx..", ".xccccccx.", "xccxxxxccx", "xcxYYYYxcx", "xcxccccxcx", "xcxxxxxxcx", "xccccccccx", "xccccccccx", ".xxxxxxxx."] },
  jetpack: { name: "Jetpack", slot: "back", price: 7, isNew: true, layer: "behind", origin: [0,13], pixels: sym([
    ".xxx", "xsssx", "xshsx", "xshsx", "xshsx", "xsssx", "xSSSx", "xsssx", "xshsx", "xsssx", "xSSSx", "xsssx", "xsssx", ".xxx", ".YcY", ".cYc", "..c", "................"
  ], false), icon: [".xxx..xxx.", "xsssxxsssx", "xshsxxshsx", "xshsxxshsx", "xsssxxsssx", "xSSSxxSSSx", "xsssxxsssx", ".xxx..xxx.", ".YcY..YcY.", "..c....c.."] },
  lollipop: { name: "Swirly lollipop", slot: "paw", price: 1, isNew: true, origin: [23,16], pixels: heldStick([
    "..........xxx.", ".........xprpx", ".........xpdrx", ".........xrpdx", "..........xxx.", "..........d..."
  ], "d") },
  book: { name: "Storybook", slot: "paw", price: 2, isNew: true, origin: [10,24], pixels: [
    "xxxxx..xxxxx", "xdddexxedddx", "xdkdexxedkdx", "xdddexxedddx", "xdkdexxedkdx", "xdddexxedddx", "xBBBBBBBBBBx"
  ] },
  paintbrush: { name: "Paintbrush", slot: "paw", price: 2, isNew: true, origin: [23,19], pixels: [
    "..........cc..", ".........ccc..", "........xcc...", ".......ss.....", "......oo......", ".....oo.......",
    "....oo........", "...oo.........", "..oo..........", ".oo...........", "oo............", "o............."
  ] },
  wand: { name: "Magic wand", slot: "paw", price: 3, isNew: true, origin: [23,16], pixels: heldStick([
    ".............w", "..........Y...", ".........YYY..", "........YYwYY.", ".........YYY..", ".........Y.Y.."
  ], "k") },
  trophy: { name: "Golden trophy", slot: "paw", price: 0, earn: "streak-7", isNew: true, origin: [10,21], pixels: [
    "xxxxxxxxxxx", "xYYYYYYYYYx", "YxYYYwYYYxY", "YxYYYwYYYxY", ".xYYYYYYYx.", "..xYYYYYx..", "...xYYYx...", "....xox....", "...xooox...", "..xxxxxxx.."
  ] },
  supersuit: { name: "Super suit", slot: "body", price: 5, isNew: true, origin: [5,22], pixels: recolour(shopItems.sweater.pixels, { m: "c", t: "C", W: "Y" }) },
  labcoat: { name: "Lab coat", slot: "body", price: 4, isNew: true, origin: [4,21], pixels: recolour(shopItems.raincoat.pixels, { Y: "d", w: "h", o: "s" }) },
  puffer: { name: "Puffy jacket", slot: "body", price: 4, isNew: true, origin: [4,21], pixels: recolour(shopItems.raincoat.pixels, { Y: "b", w: "d", o: "B" }) },
  armour: { name: "Knight armour", slot: "body", price: 6, isNew: true, origin: [5,22], pixels: recolour(shopItems.sweater.pixels, { m: "s", t: "S", W: "h" }) },
  butterfly: { name: "Butterfly wings", slot: "back", price: 4, isNew: true, layer: "behind", origin: [-12,9], pixels: recolour(shopItems.fairy.pixels, { z: "O", v: "k" }) }
});
const threadColours = {
  x: "#55404a", p: "#ffadb2", r: "#c85a73", l: "#987aaf", n: "#6c5786",
  v: "#b89ac9", Y: "#f7c85b", o: "#bf8734", w: "#f7e4a5", m: "#86bdab", t: "#528f82", W: "#e4f1cd",
  d: "#fffaf0", g: "#7fb36f", G: "#4d7f55", h: "#ffffff", c: "#d9604f", C: "#a8403a", e: "#fbe6c2",
  q: "#4f5d9c", Q: "#38447a", b: "#9cc3e6", B: "#5f8fc0", k: "#2d2638", P: "#e88fa1",
  z: "rgba(205,225,255,.8)", Z: "rgba(215,235,255,.45)", j: "rgba(255,105,150,.62)", s: "#aeb6c2", S: "#7c8592", O: "#f0922f"
};
const roomUnlocks = [[2, "a cosy collar"], [3, "a star for the picture"], [4, "a ball of yarn"], [6, "a goldfish bowl"], [8, "a golden picture frame"]];
const defaultRewards = [
  { id: "r-story", title: "Extra bedtime story", price: 2, emoji: "📚" },
  { id: "r-play", title: "30 minutes of extra play time", price: 3, emoji: "🧩" },
  { id: "r-icecream", title: "Ice-cream treat", price: 4, emoji: "🍦" },
  { id: "r-movie", title: "Pick tonight’s movie", price: 5, emoji: "🎬" },
  { id: "r-dinner", title: "Choose what’s for dinner", price: 6, emoji: "🍕" },
  { id: "r-park", title: "A trip to the park", price: 8, emoji: "🌳" }
];
// The old release kept its starter labels directly in task records and in chart history.
const oldStarterNames = new Map([
  ["Почистить зубы", "Brush my teeth"], ["Убрать игрушки", "Put away my toys"],
  ["Почитать 10 минут", "Read for 10 minutes"], ["Полить цветы", "Water the plants"],
  ["Прогуляться", "Go for a walk"], ["Почитать вместе", "Read together"]
]);
const todayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });
const monthFormat = new Intl.DateTimeFormat("en-GB", { year: "numeric", month: "long" });
const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });
const shortDayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const weekdayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const shortMonthFormat = new Intl.DateTimeFormat("en-GB", { month: "short" });
// Follow the device's 12- or 24-hour preference while keeping English labels.
const deviceHourCycle = (() => { try { return new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hourCycle; } catch { return undefined; } })();
const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hourCycle: deviceHourCycle || "h23" });
const padded = value => String(value).padStart(2, "0");
const localKey = date => [date.getFullYear(), padded(date.getMonth() + 1), padded(date.getDate())].join("-");
// Synced families share one calendar: every device counts days in the family's time zone.
let familyTimeZone = "";
const zoneFormats = new Map();
function familyNow() {
  const now = new Date();
  if (!familyTimeZone) return now;
  try {
    let format = zoneFormats.get(familyTimeZone);
    if (!format) {
      format = new Intl.DateTimeFormat("en-US", { timeZone: familyTimeZone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" });
      zoneFormats.set(familyTimeZone, format);
    }
    const p = Object.fromEntries(format.formatToParts(now).map(part => [part.type, part.value]));
    return new Date(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  } catch { return now; }
}
const todayKey = () => localKey(familyNow());
const firstOfMonth = date => new Date(date.getFullYear(), date.getMonth(), 1, 12);
const capitalize = value => value.charAt(0).toLocaleUpperCase("en-GB") + value.slice(1);
const dateInMonth = (month, day) => new Date(month.getFullYear(), month.getMonth(), day, 12);
const newId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
function newWallet() { return { earnedDays: {}, purchases: {}, wearing: {}, redeemed: {} }; }
function dayFromKey(key) { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d, 12); }
function shiftKey(key, days) { const date = dayFromKey(key); date.setDate(date.getDate() + days); return localKey(date); }
function weekdayOf(key) { return dayFromKey(key).getDay(); }
function dueOn(task, day) {
  if (task.start > day) return false;
  if (task.repeat === "daily") return true;
  if (task.repeat === "weekdays") { const d = weekdayOf(day); return d >= 1 && d <= 5; }
  if (task.repeat === "weekends") { const d = weekdayOf(day); return d === 0 || d === 6; }
  return task.start === day;
}
function tasksDue(profile, day) {
  return profile.tasks.filter(t => dueOn(t, day));
}
function awardDailyCoin(profile, day) {
  const earned = profile.wallet.earnedDays;
  if (Object.hasOwn(earned, day)) return false;
  const due = tasksDue(profile, day);
  const marks = profile.days[day] || {};
  if (!due.length || !due.every(t => Object.hasOwn(marks, t.id))) return false;
  earned[day] = true;
  return true;
}
// Coins earned minus shop purchases minus real-world rewards that were redeemed.
function balance(profile) {
  const wallet = profile.wallet;
  const spent = Object.values(wallet.purchases).reduce((sum, price) => sum + price, 0);
  const redeemed = Object.values(wallet.redeemed || {}).reduce((sum, entry) => sum + (Number(entry.price) || 0), 0);
  return Object.keys(wallet.earnedDays).length - spent - redeemed;
}
function coinsText(n) { return plural(n, "coin"); }
const isRecord = value => !!value && typeof value === "object" && !Array.isArray(value);
function migrateProfile(profile, day) {
  let fixed = false;
  if (!isRecord(profile.wallet)) {
    profile.wallet = newWallet();
    for (const task of profile.tasks) task.title = oldStarterNames.get(task.title) || task.title;
    for (const marks of Object.values(profile.days)) {
      for (const [id, title] of Object.entries(marks)) marks[id] = oldStarterNames.get(title) || title;
    }
    // Older saves have no record of the full checklist for past dates.
    awardDailyCoin(profile, day);
    fixed = true;
  }
  // Repair a partially written wallet without touching coins that were already earned.
  for (const part of ["earnedDays", "purchases", "wearing", "redeemed"]) {
    if (!isRecord(profile.wallet[part])) { profile.wallet[part] = {}; fixed = true; }
  }
  // Outfits from the two-slot version move into the new head/face/neck/body/back slots.
  const wearing = profile.wallet.wearing;
  for (const legacy of ["clothing", "accessory"]) {
    if (!Object.hasOwn(wearing, legacy)) continue;
    const id = wearing[legacy];
    delete wearing[legacy];
    if (shopItems[id]) wearing[shopItems[id].slot] = id;
    fixed = true;
  }
  for (const [slot, id] of Object.entries(wearing)) {
    if (!shopItems[id] || shopItems[id].slot !== slot) { delete wearing[slot]; fixed = true; }
  }
  for (const part of ["moods", "calm", "games"]) if (!isRecord(profile[part])) { profile[part] = {}; fixed = true; }
  if (profile.species !== undefined && !speciesInfo[profile.species]) { delete profile.species; fixed = true; }
  if (!isRecord(profile.boxes)) { profile.boxes = boxState(profile); fixed = true; }
  if (!Array.isArray(profile.inbox)) { profile.inbox = []; fixed = true; }
  return fixed;
}
// Bought items, plus the special items a badge unlocks.
function ownsItem(profile, id) {
  const item = shopItems[id];
  if (!item) return false;
  if (Object.hasOwn(profile.wallet.purchases, id)) return true;
  return !!item.earn && earnedBadges(profile).has(item.earn);
}
function migrateFamily(family) {
  let fixed = false;
  if (!Array.isArray(family.rewards)) { family.rewards = defaultRewards.map(reward => ({ ...reward })); fixed = true; }
  const day = todayKey();
  for (const p of family.profiles) if (migrateProfile(p, day)) fixed = true;
  return fixed;
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(className, label) {
  const node = element("button", className, label);
  node.type = "button";
  return node;
}
function storageWarning(text) {
  const note = byId("storage-note");
  note.textContent = text;
  note.hidden = false;
}
