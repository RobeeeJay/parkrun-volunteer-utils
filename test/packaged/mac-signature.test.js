// Checks the app in dist/, so it is run by `app:mac` after a build and not by
// `npm test`.
const { test } = require("node:test");
const assert = require("node:assert");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const APP = path.join(
  __dirname,
  "../../dist/mac-universal/Parkrun-Utils.app"
);

function run(command, ...args) {
  const result = spawnSync(command, [...args, APP], { encoding: "utf8" });
  return { status: result.status, output: result.stdout + result.stderr };
}

test("the app is signed with a Developer ID and the hardened runtime", () => {
  const verified = run("codesign", "--verify", "--deep", "--strict");
  assert.strictEqual(verified.status, 0, verified.output);

  const { output } = run("codesign", "-dvv");
  assert.match(output, /Authority=Developer ID Application: /);
  assert.match(output, /flags=\S*runtime/);
});

test("the app runs on both Intel and Apple silicon Macs", () => {
  const { stdout } = spawnSync(
    "lipo",
    ["-archs", path.join(APP, "Contents/MacOS/Parkrun-Utils")],
    { encoding: "utf8" }
  );
  assert.deepStrictEqual(stdout.trim().split(" ").sort(), ["arm64", "x86_64"]);
});

// electron-builder only logs a line when it has no Apple credentials and skips
// notarizing, and the resulting app is still blocked on everyone else's Mac.
test("the app is notarized, so Gatekeeper lets it open", () => {
  const stapled = run("xcrun", "stapler", "validate");
  assert.strictEqual(stapled.status, 0, stapled.output);
  const gatekeeper = run("spctl", "-a", "-vv", "-t", "exec");
  assert.strictEqual(gatekeeper.status, 0, gatekeeper.output);
});

test("the disk image is notarized too, so downloading it raises no warning", () => {
  const dist = path.join(__dirname, "../../dist");
  const images = fs.readdirSync(dist).filter((file) => file.endsWith(".dmg"));
  assert.strictEqual(images.length, 1, `found ${images}`);
  const { status, stdout, stderr } = spawnSync(
    "spctl",
    [
      ...["-a", "-vv", "-t", "open", "--context", "context:primary-signature"],
      path.join(dist, images[0]),
    ],
    { encoding: "utf8" }
  );
  assert.strictEqual(status, 0, stdout + stderr);
});
