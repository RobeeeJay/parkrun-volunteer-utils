// Preloaded into the real app (electron -r) with only the network replaced.
// Drives the page and prints what it saw as one JSON line for app.test.js.
const { app, nativeTheme } = require("electron");
const fs = require("fs");
const path = require("path");

const outDir = process.env.HARNESS_OUT;
const settings = JSON.parse(process.env.HARNESS_SETTINGS || "{}");
app.setPath("userData", path.join(outDir, "userData"));

const nodeFetch = require.resolve("node-fetch");
require.cache[nodeFetch] = {
  id: nodeFetch,
  filename: nodeFetch,
  loaded: true,
  exports: async () => ({
    ok: true,
    status: 200,
    text: async () =>
      settings.page ??
      fs
        .readFileSync(path.join(__dirname, "fixtures/results.html"), "utf8")
        .repeat(settings.repeat ?? 1),
  }),
};

nativeTheme.themeSource = settings.theme ?? "light";

const report = { console: [] };
const finish = (code) => {
  process.stdout.write(`\nHARNESS ${JSON.stringify(report)}\n`, () =>
    app.exit(code)
  );
};
setTimeout(() => {
  report.timeout = true;
  finish(1);
}, 20000);

app.on("browser-window-created", (event, win) => {
  // Keep the test window from taking focus from whatever the user is doing.
  if (process.platform === "darwin") app.setActivationPolicy("accessory");
  win.setOpacity(0);
  win.webContents.on("console-message", (details, level, message) =>
    report.console.push(details.message ?? message)
  );
  win.webContents.once("did-finish-load", async () => {
    try {
      const run = (code) => win.webContents.executeJavaScript(code);
      report.electron = process.versions.electron;
      report.versions = await run(
        `document.getElementById("electron-version").innerText`
      );
      await run(`
        document.getElementById("url").value = ${JSON.stringify(settings.url)};
        document.getElementById("fetch").click();
      `);
      report.status = await run(`new Promise((resolve) => {
        const status = document.getElementById("status");
        const poll = () =>
          /Finished|Oops/.test(status.innerText)
            ? resolve(status.innerText)
            : setTimeout(poll, 50);
        poll();
      })`);
      report.resultsHidden = await run(
        `document.getElementById("results").hidden`
      );
      report.summary = await run(
        `document.getElementById("results-summary").textContent`
      );
      report.rows = await run(`
        [...document.querySelectorAll(".runner")].map((row) =>
          [...row.querySelectorAll(".badge, .name")].map((n) => n.textContent)
        )
      `);
      report.text = await run(`milestoneText`);
      // capturePage returns the last painted frame, which can predate the list.
      await run(`new Promise((resolve) => setTimeout(resolve, 300))`);
      fs.writeFileSync(
        path.join(outDir, "window.png"),
        (await win.webContents.capturePage()).toPNG()
      );
      fs.writeFileSync(
        path.join(outDir, "print.pdf"),
        await win.webContents.printToPDF({})
      );
      finish(0);
    } catch (err) {
      report.error = String(err);
      finish(1);
    }
  });
});
