const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const nodeFetch = require.resolve("node-fetch");
require.cache[nodeFetch] = {
  id: nodeFetch,
  filename: nodeFetch,
  loaded: true,
  exports: async () => ({
    text: async () =>
      fs.readFileSync(path.join(__dirname, "fixtures/results.html"), "utf8"),
  }),
};
const { getMilestones } = require("../milestones");

test("only runners one short of a milestone are listed, runs before volunteering", async () => {
  const { text } = await getMilestones("https://example.invalid/");
  const found = [...text.matchAll(/^(.+) \(.*\)\n(.+) - \(/gm)].map(
    (m) => `${m[1]}: ${m[2]}`
  );
  assert.deepStrictEqual(found, [
    "Ada Test: 10th Parkrun",
    "Ed <b>Test</b>: 10th Parkrun",
    "Bo Test: 25th Parkrun",
    "Cy Test: 50th Parkrun",
    "Di Test: 100th Parkrun",
    "Bo Test: Possibly 25th Time Volunteering",
    "Di Test: Possibly 50th Time Volunteering",
  ]);
});
