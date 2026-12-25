import assert from "node:assert/strict";
export async function assist(p, url) {
  const requests = [];
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.goto(url + "/?theme=dark&lang=en");
  await p.locator(".demo .verify").waitFor();
  assert.match(await p.title(), /^NEGADÉ AI/);
  const providerCalls = [];
  p.on("request", (req) => {
    if (req.url().endsWith("/api/clarify")) providerCalls.push(req.method());
  });
  await p.locator('a[href="#ai"]').first().click();
  const demo = p.locator("#ai");
  assert.equal(await demo.locator("mark").innerText(), "I paid");
  await demo.locator("textarea").fill("Which order?");
  await demo.getByRole("button", { name: "Quantity" }).click();
  assert.equal(await demo.locator("mark").innerText(), "ሁለት ብቻ");
  assert.match(await demo.locator("textarea").inputValue(), /How many/);
  await demo.getByRole("button", { name: "Price" }).click();
  assert.match(await demo.locator("textarea").inputValue(), /per item/);
  assert.deepEqual(providerCalls, []);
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
  let checks = 0;
  await p.route("**/api/clarify", async (route) => {
    const req = route.request();
    if (req.method() === "GET")
      return route.fulfill({ json: { available: ++checks > 1 } });
    requests.push(req.postDataJSON());
    if (requests.length === 1) return route.fulfill({ status: 502, json: {} });
    return route.fulfill({
      json: {
        customer: "Mary",
        items: [{ name: "Bag", quantity: 2, unitPrice: null }],
        delivery: "",
        deliveryFee: null,
        adjustment: 0,
        quotedTotal: null,
        reportedPaid: null,
        paymentNote: "",
        changes: ["Two instead of three"],
        missing: ["Collection time"],
        reply: "When will Mary collect the two bags?",
      },
    });
  });
  await p.setViewportSize({ width: 360, height: 800 });
  await p.goto(url + "/paste?new=1&lang=en&theme=light");
  const field = p.locator("dialog textarea").first();
  const chat = "I want three bags\nJust two for Mary";
  await field.fill(chat);
  await p.locator(".clarifier summary").click();
  await p.getByRole("button", { name: "Check again" }).click();
  const send = p.getByRole("button", { name: "Analyze with AI" });
  assert.equal(await send.isDisabled(), true);
  await p.locator(".clarifier input[type=password]").fill("a".repeat(32));
  await p.locator(".clarifier input[type=checkbox]").check();
  assert.equal(requests.length, 0);
  assert.ok((await p.locator(".gptMark").count()) > 0);
  assert.equal(await p.locator(".hintCard").count(), 0);
  await send.click();
  const retry = p.getByRole("button", { name: "Retry once" });
  await retry.waitFor();
  assert.equal(await retry.isDisabled(), true);
  assert.equal(await field.inputValue(), chat);
  assert.equal(
    await p.locator(".clarifier input[type=password]").inputValue(),
    "a".repeat(32),
  );
  assert.equal(requests.length, 1);
  await p.locator(".clarifier input[type=checkbox]").check();
  await retry.click();
  const result = p.locator(".hintCard textarea");
  await result.waitFor();
  assert.ok((await p.locator(".gptMark").count()) > 0);
  assert.match(await result.inputValue(), /Mary/);
  assert.equal(await field.inputValue(), chat);
  assert.deepEqual(
    requests,
    Array(2).fill({ chat, lang: "en", consent: true }),
  );
  assert.ok(
    await p
      .locator("dialog")
      .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
  );
  await p.getByRole("button", { name: "Ask again" }).click();
  assert.equal(await send.isDisabled(), true);
  assert.equal(await field.inputValue(), chat);
  await field.fill("Three bags");
  assert.equal(await result.count(), 0);
  await p.getByRole("button", { name: "Create order", exact: true }).click();
  await p.locator(".record").waitFor();
  assert.equal(await p.getByLabel("Quantity Bag").inputValue(), "3");
}
