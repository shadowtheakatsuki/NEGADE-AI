import assert from "node:assert/strict";
export async function layout(p, url, snap = async () => {}) {
  p.setDefaultTimeout(15000);
  await p.goto(url, { timeout: 30000 });
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForTimeout(1000);
  let total = 0;
  const errors = [];
  async function matrix(section) {
    for (const [a, b] of [
      [false, false],
      [true, false],
      [true, true],
      [false, true],
    ]) {
      await p.setViewportSize({ width: 1440, height: 960 });
      if (((await p.locator("html").getAttribute("lang")) === "am") !== a)
        await p.locator(".lang:visible").first().click();
      if (
        ((await p.locator("html").getAttribute("data-theme")) === "light") !==
        b
      )
        await p.locator('[aria-label="Toggle theme"]:visible').first().click();
      for (const width of [360, 390, 430, 768, 1024, 1440, 1920]) {
        await p.setViewportSize({ width, height: 900 });
        await p.waitForTimeout(90);
        const extra = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        if (extra > 1) errors.push({ section, a, b, width, extra });
        total++;
        if (width === 390 && a && b) await snap(section + "-am", 390, 920);
        if (width === 1440 && !a && b)
          await snap(section + "-light", 1440, 960);
      }
    }
  }
  await matrix("home");
  await p.locator('[aria-label="Toggle theme"]:visible').first().click();
  for (const link of ["#product", "#how", "#playground", "#faq"]) {
    await p
      .locator('nav a[href="' + link + '"]')
      .first()
      .click();
    assert.equal(new URL(p.url()).hash, link);
  }
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(400);
  await p.locator(".pitch .secondary").click();
  await p.locator("dialog textarea").waitFor();
  await snap("paste", 1440, 960);
  await snap("paste-phone", 360, 880);
  await p.keyboard.press("Escape");
  await snap("blank-phone", 360, 880);
  await p.setViewportSize({ width: 1440, height: 960 });
  await snap("blank");
  await p.getByText("Upload", { exact: true }).click();
  await p
    .locator("dialog input[type=file]")
    .first()
    .setInputFiles({
      name: "bad.png",
      mimeType: "image/png",
      buffer: Buffer.from("bad"),
    });
  await p.locator("dialog [role=alert]").waitFor();
  await p
    .locator("dialog input[type=file]")
    .first()
    .setInputFiles("docs/screens/mobile.png");
  await p.locator(".drop img").waitFor();
  await p.locator("dialog").getByText("Rotate").click();
  await p.waitForTimeout(400);
  await snap("upload");
  await p.keyboard.press("Escape");
  await p.getByText("Samples", { exact: true }).click();
  await p.locator("dialog button").filter({ hasText: "Electronics" }).click();
  await matrix("workspace");
  await p.locator('[aria-label="Toggle theme"]:visible').first().click();
  await p.locator(".tabs button").nth(1).click();
  await snap("invoice");
  await snap("invoice-phone", 390, 890);
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.locator(".tabs button").nth(0).click();
  await p.getByText("USB-C cable", { exact: true }).first().click();
  await p.getByLabel("Price USB-C cable").click();
  await snap("evidence");
  await p
    .locator(".mobileTabs button")
    .nth(1)
    .evaluate((b) => b.click());
  await snap("evidence-phone", 360, 860);
  console.log("Layout checks", total, errors);
  assert.equal(errors.length, 0);
}
