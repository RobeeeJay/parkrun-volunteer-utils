const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const docs = path.join(__dirname, "../docs");
const page = fs.readFileSync(path.join(docs, "index.html"), "utf8");

test("every local file the website uses is there", () => {
  const local = [...page.matchAll(/(?:src|href)="(?!https?:)([^"]+)"/g)].map(
    (match) => match[1]
  );
  assert.ok(local.length >= 3, `only found ${local}`);
  for (const file of local)
    assert.ok(fs.existsSync(path.join(docs, file)), `${file} is missing`);
});

// GitHub drops the custom domain if this file goes missing or is malformed.
test("the website is published on its own domain", () => {
  const domain = fs.readFileSync(path.join(docs, "CNAME"), "utf8").trim();
  assert.strictEqual(domain, "parkrun.torturedsouls.com");
  assert.ok(page.includes(`rel="canonical" href="https://${domain}/"`));
});
