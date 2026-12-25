import assert from "node:assert/strict";

export async function mobile(p, url) {
  const client = await p.context().newCDPSession(p);
  await client.send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 5,
  });
  async function resize(width, height = 812) {
    await client.send("Emulation.setDeviceMetricsOverride", {
      mobile: true,
      width,
      height,
      deviceScaleFactor: 1,
    });
  }
  async function tap(locator) {
    await locator.waitFor();
    await locator.evaluate((e) =>
      e.scrollIntoView({ block: "nearest", behavior: "instant" }),
    );
    const r = await locator.boundingBox();
    const pt = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    assert.ok(
      await locator.evaluate(
        (el, p) => el.contains(document.elementFromPoint(p.x, p.y)),
        pt,
      ),
      "Tap obscured " + locator.toString(),
    );
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [pt],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  async function fits() {
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      p.url(),
    );
  }
  async function theme(value) {
    await p.waitForFunction(
      (t) =>
        document.documentElement.dataset.theme === t &&
        !document.documentElement.dataset.switching,
      value,
    );
    await p.waitForFunction(
      (t) => getComputedStyle(document.body).backgroundColor === t,
      value === "light" ? "rgb(252, 249, 242)" : "rgb(9, 11, 10)",
    );
  }
  await resize(375);
  await p.goto(url + "/?theme=dark&lang=en");
  await p.locator(".demoSwitch").waitFor();
  await p.waitForFunction(
    () => document.querySelector(".themeToggle")?.offsetWidth >= 44,
  );
  await tap(p.locator(".lang:visible").first());
  await p.waitForFunction(() => document.documentElement.lang === "am");
  await p.waitForTimeout(100);
  await tap(p.locator(".themeToggle:visible").first());
  await theme("light");
  await p.reload();
  await theme("light");
  await tap(p.locator(".demoSwitch button").last());
  await p.locator(".demo .slip").waitFor();
  await fits();
  await p.goto(url + "/paste?new=1&lang=en");
  const field = p.locator('dialog textarea[aria-label="Conversation"]');
  await field.fill("Three bags at 800 birr each, please.\nሁለት ብቻ");
  await tap(p.getByRole("button", { name: "Create order", exact: true }));
  await p.locator(".deltaReceipt").waitFor();
  await theme("light");
  assert.equal(await p.locator(".mobileTabs button").count(), 5);
  assert.equal(await p.locator(".mobileTabs").getByText(/0 ETB/).count(), 0);
  await tap(p.locator(".topbar .themeToggle"));
  await theme("dark");
  await tap(p.locator(".topbar .themeToggle"));
  await theme("light");
  await tap(p.getByRole("button", { name: /^Approve price/ }));
  const plus = p.getByLabel("Increase Bag", { exact: true });
  await plus.waitFor();
  for (const width of [320, 360, 375, 390, 430, 768]) {
    await resize(width);
    await fits();
    const row = p.locator(".itemRow:not(.headings)").first();
    assert.ok(
      await row.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "item overflow " + width,
    );
  }
  await resize(360, 740);
  await tap(plus);
  await p.waitForFunction(
    () => document.querySelector('[aria-label="Quantity Bag"]')?.value === "3",
  );
  await tap(p.getByLabel("Decrease Bag", { exact: true }));
  await p.waitForFunction(
    () => document.querySelector('[aria-label="Quantity Bag"]')?.value === "2",
  );
  await tap(p.locator(".mobileTabs .tabs button").nth(1));
  await p.locator(".invoice").waitFor();
  assert.match(await p.locator(".invoice").innerText(), /1,600 ETB/);
  await fits();
  await tap(p.locator(".mobileTabs>button"));
  await p.locator(".compose").waitFor();
  await fits();
}
