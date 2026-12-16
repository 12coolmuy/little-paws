// Logic tests for the Play corner: personal bests and the "first tasks, then play" lock.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(join(root, "src/js/128-play.js"), "utf8");
function extract(name) {
  const start = source.indexOf("function " + name + "(");
  assert.ok(start >= 0, "missing function " + name);
  let depth = 0;
  for (let i = source.indexOf("{", start); i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}" && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error("unbalanced " + name);
}
const play = new Function(`
  const lowerIsBetter = key => key.startsWith("match");
  const dueOn = (task, day) => task.repeat === "daily" || task.start === day;
  const tasksDue = (profile, day) => profile.tasks.filter(t => dueOn(t, day));
  ${extract("isBetterScore")}
  ${extract("playLockedFor")}
  return { isBetterScore, playLockedFor };
`)();

test("personal bests: more is better, except fewer flips in memory match", () => {
  assert.equal(play.isBetterScore("catch", 5, undefined), true);
  assert.equal(play.isBetterScore("catch", 0, undefined), false);
  assert.equal(play.isBetterScore("catch", 9, 10), false);
  assert.equal(play.isBetterScore("peek", 12, 10), true);
  assert.equal(play.isBetterScore("match", 7, 9), true);
  assert.equal(play.isBetterScore("match8", 12, 10), false);
});

test("play is locked until today's tasks are done, only when a grown-up switched the lock on", () => {
  const day = "2026-12-08";
  const kid = { tasks: [{ id: "a", repeat: "daily" }, { id: "b", repeat: "once", start: "2026-12-01" }], days: { [day]: {} } };
  assert.equal(play.playLockedFor(kid, {}, day), 0);
  assert.equal(play.playLockedFor(kid, { playAfterTasks: true }, day), 1);
  kid.days[day].a = 1;
  assert.equal(play.playLockedFor(kid, { playAfterTasks: true }, day), 0);
  assert.equal(play.playLockedFor({ tasks: [], days: {} }, { playAfterTasks: true }, day), 0);
});
