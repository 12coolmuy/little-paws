/* ---------- Animals: every pet can be a kitten, puppy, bunny, fox, panda, mouse or baby dragon ---------- */
// All of them share the kitten's head and body shape, so every outfit fits every animal.
// lift: how far portraits move down so tall ears still show.
const speciesInfo = {
  cat: { name: "Kitten", noun: "kitten", sound: "Purr", purrs: "purrs", purring: "purring", dream: "fish", lift: 0 },
  dog: { name: "Puppy", noun: "puppy", sound: "Woof", purrs: "wags its tail", purring: "wagging its tail", dream: "bones", lift: 0 },
  bunny: { name: "Bunny", noun: "bunny", sound: "Squeak", purrs: "wiggles its nose", purring: "wiggling its nose", dream: "carrots", lift: 7 },
  fox: { name: "Fox", noun: "fox cub", sound: "Yip", purrs: "swishes its bushy tail", purring: "swishing its tail", dream: "berries", lift: 2 },
  panda: { name: "Panda", noun: "panda", sound: "Mmm", purrs: "hums happily", purring: "humming", dream: "bamboo", lift: 1 },
  mouse: { name: "Mouse", noun: "mouse", sound: "Squeak", purrs: "squeaks happily", purring: "squeaking", dream: "cheese", lift: 2 },
  dragon: { name: "Dragon", noun: "baby dragon", sound: "Rawr", purrs: "puffs a happy smoke ring", purring: "puffing smoke rings", dream: "treasure", lift: 1 }
};
const speciesOf = p => (speciesInfo[p?.species] ? p.species : "cat");
// Words for the pet's animal: petWord(p, "noun") is "puppy", petWord(p, "purrs") is "wags its tail", and so on.
const petWord = (p, key) => speciesInfo[speciesOf(p)][key];
// Fill {pet}, {sound} and {purrs} in a message for this profile's pet.
const petText = (text, p) => text.replaceAll("{pet}", p.pet).replaceAll("{sound}", petWord(p, "sound")).replaceAll("{purrs}", petWord(p, "purrs"));
