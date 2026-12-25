import assert from "node:assert/strict";
export async function pitchChecks(p, url) {
  const posts = [];
  p.on("request", (r) => {
    if (r.method() === "POST" || r.url().includes("/api/analyse"))
      posts.push(r.url());
  });
  const btn = (name) => p.getByRole("button", { name, exact: true }).first();
  for (const [width, lang] of [
    [360, "am"],
    [1280, "en"],
  ]) {
    await p.setViewportSize({ width, height: 820 });
    await p.emulateMedia({
      reducedMotion: width === 360 ? "reduce" : "no-preference",
    });
    await p.goto(
      url + "/?lang=" + lang + "&theme=" + (lang === "am" ? "light" : "dark"),
    );
    await p.locator("#check").waitFor();
    assert.match(await p.locator(".checkSum").innerText(), /1,600/);
    await p.locator("#check .chip").last().click();
    await p.locator("#check .warn").waitFor();
    await p.locator("#check .chip").nth(2).click();
    await p.locator(".checkSum strong", { hasText: "3,200" }).waitFor();
    await p.waitForFunction(
      () => document.querySelectorAll(".bagRun svg").length === 4,
    );
    assert.equal(
      await p.locator(".choiceRail button[aria-pressed=true]").count(),
      1,
    );
    if (width === 360)
      assert.equal(
        await p
          .locator(".checkSum strong")
          .evaluate((el) => getComputedStyle(el).animationName),
        "none",
      );
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(url + "/paste?new=1&lang=en&theme=light");
  await p
    .locator("dialog textarea")
    .fill("Three bags at 800 birr each, please.\nሁለት ብቻ");
  await btn("Create order").click();
  const approval = p.getByRole("button", { name: /^Approve price/ });
  await approval.waitFor();
  assert.equal(await p.getByLabel("Quantity Bag").inputValue(), "2");
  assert.match(await p.locator(".deltaReceipt").innerText(), /-800/);
  await p.locator(".tabs button").nth(1).click();
  await btn("Review latest order").waitFor();
  assert.equal(await btn("PDF").count(), 0);
  await btn("Review latest order").click();
  await approval.click();
  await p.locator(".tabs button").nth(1).click();
  await btn("PDF").waitFor();
  assert.match(await p.locator(".invoice").innerText(), /1,600/);
  await p.goto(url + "/evaluation?lang=en&theme=dark");
  await p.locator(".trial summary").click();
  for (let i = 1; i <= 2; i++) {
    await btn("Start task " + i + " / 2").click();
    const task = await p.locator(".trial pre").innerText();
    await p
      .locator(".trial input")
      .fill(task.includes("bags") ? "1600" : "1950");
    await btn("Submit total").click();
  }
  await btn("Download this trial").waitFor();
  assert.equal(await p.locator(".trial .accent").count(), 2);
  await btn("Clear and restart").click();
  await btn("Run all 50").click();
  await p.getByText(/50 \/ 50 matched/).waitFor({ timeout: 18000 });
  assert.equal(await p.locator(".case .accent").count(), 50);
  assert.deepEqual(posts, []);
}
