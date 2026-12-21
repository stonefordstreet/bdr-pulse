const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const fs = require("node:fs"),
    dir = fs.mkdtempSync(
      require("node:path").join(require("node:os").tmpdir(), "pulse-"),
    );
  for (const name of ["panel.html", "worker.js", "pulse.js", "style.css"])
    fs.copyFileSync(name, dir + "/" + name);
  fs.writeFileSync(
    dir + "/manifest.json",
    JSON.stringify({
      ...require("./manifest.json"),
      host_permissions: ["https://crm.example/*"],
    }),
  );
  const c = await chromium.launchPersistentContext("", {
    executablePath: process.env.CHROME || chromium.executablePath(),
    headless: true,
    args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
  });
  try {
    const w =
      c.serviceWorkers()[0] ||
      (await c.waitForEvent("serviceworker", { timeout: 15000 }));
    console.log(await c.browser().version());
    const p = c.pages()[0];
    p.setDefaultTimeout(8000);
    await p.route("https://crm.example/**", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: '<body style="background:linear-gradient(120deg,#142136,#215755);color:white;font:24px system-ui;padding:50px">Sample CRM · Outbound</body>',
      }),
    );
    await p.goto("https://crm.example/");
    const open = () =>
      w.evaluate(async () =>
        toggle((await chrome.tabs.query({ url: "https://crm.example/*" }))[0]),
      );
    await open();
    const f = p.frameLocator("iframe"),
      q = (s) => f.locator(s),
      click = (s) => q(s).click();
    await click("#rail");
    await click("#ring0");
    await click("#dial");
    await click("#connect");
    assert.match(await q(".call").innerText(), /50.0%/);
    await click("summary");
    await click("#hitUndo");
    assert.match(await q(".call").innerText(), /0.0%/);
    await click("#settings");
    await q("#goals input").nth(3).fill("60");
    await click("#goals button");
    assert.match(await q(".call").innerText(), /60 dials/);
    await click("#follow");
    await q("#task input").first().fill("Account 07");
    await q("#task input").last().fill("2025-01-01T12:00");
    await click("#task button");
    const badge = () => w.evaluate(() => chrome.action.getBadgeText({}));
    await p.waitForTimeout(500);
    assert.equal(await badge(), "1");
    await click("#later0");
    await p.waitForTimeout(500);
    assert.equal(await badge(), "");
    await click("#done0");
    await click("#follow");
    await click("#demo");
    await click("#connect");
    assert.match(await q(".call").innerText(), /28.0%/);
    await p.locator("iframe").screenshot({ path: "preview.png" });
    await click("#demo");
    assert.match(await q(".call").innerText(), /60 dials/);
    await Promise.all([p.waitForEvent("download"), click("#csv")]);
    await click("#rail");
    await click("#quiet");
    await p.reload();
    await open();
    await click("#rail");
    await click("#ring0");
    assert.match(await q(".call").innerText(), /60 dials/);
    console.log("Chrome integration passed");
  } finally {
    await c.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
