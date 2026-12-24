import assert from "node:assert/strict";

export async function motionChecks(p, url, snap = async () => {}) {
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.emulateMedia({ reducedMotion: "no-preference" });
  const start = new URL(url);
  start.searchParams.set("lang", "en");
  start.searchParams.set("theme", "dark");
  await p.goto(start.toString(), { timeout: 35000 });
  await p.locator(".demo .verify").waitFor({ timeout: 12000 });
  const initial = await p.locator(".landscape path").first().getAttribute("d");
  await p.mouse.move(140, 360);
  await p.waitForFunction(
    (d) => document.querySelector(".landscape path").getAttribute("d") !== d,
    initial,
  );
  await p.waitForFunction(() =>
    getComputedStyle(
      document.querySelector(".wovenField"),
    ).transform.startsWith("matrix"),
  );
  await p.locator(".demo .billitem").nth(1).hover();
  await p.locator(".chat [data-trace=true]").waitFor();
  assert.match(await p.locator(".chat [data-trace=true]").innerText(), /white/);
  assert.equal(await p.locator(".demo input[type=range]").inputValue(), "4");
  await snap("pointer-invoice", 1440, 960);
  await p.locator(".features article").first().hover();
  await p.waitForFunction(() =>
    document
      .querySelector(".features article")
      .style.getPropertyValue("--pointer-x"),
  );
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.locator(".demo .billitem").first().hover();
  assert.equal(
    await p.locator(".landscape path").first().getAttribute("d"),
    initial,
  );
  assert.equal(
    await p
      .locator(".wovenField")
      .evaluate((el) => getComputedStyle(el).transform),
    "none",
  );
  await p.locator(".actions .btn").first().click();
  await p.locator("#event0").hover();
  assert.match(await p.locator(".change").innerText(), /Preview #1/);
  assert.equal(
    await p.locator(".track [aria-current=step]").getAttribute("id"),
    "event4",
  );
  assert.equal(await p.getByLabel("Quantity Black hoodie").inputValue(), "2");
  assert.match(await p.locator(".change").innerText(), /Price pending/);
  await snap("timeline-preview", 1440, 960);
  await p.locator("#event0").click();
  assert.equal(await p.getByLabel("Quantity Black hoodie").inputValue(), "3");
  await p.mouse.move(1, 1);
  await p.keyboard.press("Tab");
  assert.match(await p.locator(".change").innerText(), /Preview #2/);
  await p.keyboard.press("Enter");
  assert.equal(
    await p.locator(".track [aria-current=step]").getAttribute("id"),
    "event1",
  );
  assert.deepEqual(errors, []);
  console.log("Pointer, keyboard, reduced motion and replay checks passed");
}
