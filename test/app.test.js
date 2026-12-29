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

const pdfPages = (report) =>
  fs
    .readFileSync(path.join(report.out, "print.pdf"), "latin1")
    .match(/\/Type\s*\/Page\b/g).length;

test("fetching milestones lists each runner with the milestone they are near", () => {
  const report = runApp({ url: URL });
  assert.deepStrictEqual(report.console, [], "the page logged errors");
  assert.strictEqual(report.error, undefined);
  assert.strictEqual(report.status, "Finished getting milestones.");
  assert.strictEqual(report.summary, "7 possible from 7 finishers last time");
  // A name is shown exactly as written, even when it looks like HTML.
  assert.deepStrictEqual(report.rows, [
    ["10", "Ada Test"],
    ["10", "Ed <b>Test</b>"],
    ["25", "Bo Test"],
    ["50", "Cy Test"],
    ["100", "Di Test"],
    ["25", "Bo Test"],
    ["50", "Di Test"],
  ]);
  assert.match(report.text, /Ada Test .*\n10th Parkrun/);
  assert.match(report.text, /END OF LIST$/);
  assert.strictEqual(pdfPages(report), 1);
});

// The window scrolls, and a scrolling box prints only the part you can see.
test("a long list prints on as many pages as it needs", () => {
  const report = runApp({ url: URL, repeat: 20 });
  assert.strictEqual(report.rows.length, 140);
  const pages = pdfPages(report);
  assert.ok(pages >= 4, `140 runners printed on ${pages} page(s)`);
});

test("a page with no results is an error, not an empty list", () => {
  const report = runApp({ url: URL, page: "<html><body></body></html>" });
  assert.match(report.status, /no results on that page/);
  assert.strictEqual(report.resultsHidden, true);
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
  assert.strictEqual(report.resultsHidden, true);
});
