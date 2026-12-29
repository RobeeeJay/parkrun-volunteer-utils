const { test } = require("node:test");
const assert = require("node:assert");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const URL = "https://www.parkrun.org.uk/example/results/latestresults/";

function runApp(settings) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "parkrun-utils-"));
  const result = spawnSync(
    require("electron"),
    ["-r", path.join(__dirname, "harness.js"), path.join(__dirname, "..")],
    {
      env: {
        ...process.env,
        HARNESS_OUT: out,
        HARNESS_SETTINGS: JSON.stringify(settings),
      },
      encoding: "utf8",
      timeout: 60000,
    }
  );
  const line = result.stdout.split("\n").find((l) => l.startsWith("HARNESS "));
  assert.ok(line, `app never reported back:\n${result.stdout}${result.stderr}`);
  return { out, ...JSON.parse(line.slice("HARNESS ".length)) };
}

test("fetching milestones fills the list and the printable copy", () => {
  const report = runApp({ url: URL });
  assert.deepStrictEqual(report.console, [], "the page logged errors");
  assert.strictEqual(report.error, undefined);
  assert.strictEqual(report.status, "Finished getting milestones");
  assert.match(report.milestones, /Ada Test .*\n10th Parkrun/);
  assert.match(report.milestones, /END OF LIST$/);
  assert.match(report.printable, /Di Test/);
  assert.ok(fs.statSync(path.join(report.out, "print.pdf")).size > 1000);
});

// The preload script stops working silently if Electron changes its sandbox
// rules, and the version footer is the first thing to go blank.
test("the page shows the version of Electron it is running on", () => {
  const report = runApp({ url: URL });
  assert.strictEqual(report.versions, report.electron);
});

test("a URL that is not a parkrun results page is refused", () => {
  const report = runApp({ url: "https://example.com/" });
  assert.match(report.status, /URL doesn't look right/);
  assert.strictEqual(report.milestones, "");
});
