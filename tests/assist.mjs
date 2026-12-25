import assert from "node:assert/strict";
export async function assist(p, url) {
  const requests = [];
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.goto(url + "/?theme=dark&lang=en");
  await p.locator(".demo .verify").waitFor();
  for (const path of ["/", "/workspace"]) {
    if (path !== "/") await p.goto(url + path + "?theme=light&lang=en");
    const button = p.locator(".themeToggle:visible").first();
    await button.waitFor();
    await button.focus();
    await button.press("Enter");
    const reveal = await p.evaluate(() => {
      const root = document.documentElement;
      const r = document.activeElement.getBoundingClientRect();
      const [x, y] = root.style
        .getPropertyValue("--reveal-origin")
        .split(" ")
        .map(parseFloat);
      return {
        enabled: !!document.startViewTransition,
        x,
        y,
        dx: r.x + r.width / 2,
        dy: r.y + r.height / 2,
        radius: parseFloat(root.style.getPropertyValue("--reveal-radius")),
        width: innerWidth,
        height: innerHeight,
      };
    });
    if (reveal.enabled) {
      assert.ok(
        Math.abs(reveal.x - reveal.dx) < 1 &&
          Math.abs(reveal.y - reveal.dy) < 1,
        JSON.stringify(reveal),
      );
      for (const x of [0, reveal.width])
        for (const y of [0, reveal.height])
          assert.ok(Math.hypot(reveal.x - x, reveal.y - y) <= reveal.radius);
    }
    await p.waitForFunction(() => !document.documentElement.dataset.switching);
  }
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.locator(".themeToggle:visible").first().click();
  assert.equal(await p.locator("html").getAttribute("data-switching"), null);
  await p.route("**/api/clarify", async (route) => {
    const req = route.request();
    if (req.method() === "GET")
      return route.fulfill({ json: { available: true } });
    requests.push(req.postDataJSON());
    return route.fulfill({ json: { topic: "quantity", quote: "two" } });
  });
  await p.setViewportSize({ width: 360, height: 800 });
  await p.goto(url + "/paste?new=1&lang=en&theme=light");
  const field = p.locator("dialog textarea").first();
  const chat = "I want three bags\nJust two for Mary";
  await field.fill(chat);
  await p.locator(".clarifier summary").click();
  const preview = p.locator(".clarifier input:not([type])");
  await preview.fill("Just two");
  const send = p.getByRole("button", { name: "Send preview once" });
  assert.equal(await send.isDisabled(), true);
  await p.locator(".clarifier input[type=password]").fill("a".repeat(32));
  await p.locator(".clarifier input[type=checkbox]").check();
  assert.equal(requests.length, 0);
  assert.equal(await p.locator(".gptMark").count(), 0);
  await send.click();
  const result = p.locator(".hintCard textarea");
  await result.waitFor();
  assert.ok((await p.locator(".gptMark").count()) > 0);
  assert.match(await result.inputValue(), /How many/);
  assert.equal(await field.inputValue(), chat);
  assert.deepEqual(requests, [{ line: "Just two", consent: true }]);
  assert.ok(
    await p
      .locator("dialog")
      .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
  );
  await field.fill("Three bags");
  assert.equal(await result.count(), 0);
  await p.getByRole("button", { name: "Create order", exact: true }).click();
  await p.locator(".record").waitFor();
  assert.equal(await p.getByLabel("Quantity Bag").inputValue(), "3");
}
