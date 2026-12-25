import assert from "node:assert/strict";

// Auto darkening can change painted pixels without changing getComputedStyle.
async function pixel(page, selector) {
  const box = selector
    ? await page.locator(selector).first().boundingBox()
    : null;
  const x = box ? Math.round(box.x + 10) : 4;
  const y = box ? Math.round(box.y + 8) : 5;
  const png = await page.screenshot({
    clip: { x, y, width: 1, height: 1 },
    scale: "css",
  });
  return page.evaluate(async (data) => {
    const image = await createImageBitmap(
      new Blob([new Uint8Array(data)], { type: "image/png" }),
    );
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.drawImage(image, 0, 0);
    image.close();
    return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, Array.from(png));
}

export async function palette(page, url) {
  const client = await page.context().newCDPSession(page);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const flight = page.locator(".messageFlight");
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 820 });
    await client.send("Emulation.setAutoDarkModeOverride", {
      enabled: width === 375,
    });
    await page.emulateMedia({
      reducedMotion: "no-preference",
      colorScheme: "dark",
    });
    await page.goto(url + "/?theme=dark&lang=en");
    await page.locator(".pitch").waitFor();
    await page.waitForFunction(
      () => document.querySelector(".pitch").getAnimations().length === 0,
    );
    assert.deepEqual(await pixel(page), [9, 11, 10]);
    assert.deepEqual(
      await pixel(page, ".pitch .actions .btn"),
      [178, 238, 121],
    );
    await page.locator(".themeToggle:visible").first().click();
    await page.waitForFunction(
      () =>
        document.documentElement.dataset.theme === "light" &&
        !document.documentElement.dataset.switching,
    );
    assert.deepEqual(await pixel(page), [252, 249, 242]);
    assert.deepEqual(await pixel(page, ".pitch .actions .btn"), [0, 100, 94]);
    assert.deepEqual(await pixel(page, ".pitch .badge"), [255, 234, 218]);
    assert.deepEqual(await pixel(page, ".demo .bubble"), [255, 255, 255]);
    await page.locator('.demo [aria-label="Replay"]').click();
    await page.locator(".demo .playGlyph[data-playing=true]").waitFor();
    await page.locator(".demo .play").click();
    await page.locator(".demo .playGlyph[data-playing=false]").waitFor();
    await page.locator("#playground form input").fill("Remove delivery.");
    await page.locator("#playground .sendAction").click();
    await flight.waitFor({ state: "attached" });
    assert.equal(await flight.getAttribute("aria-hidden"), "true");
    await flight.waitFor({ state: "detached" });
    await page.goto(url + "/workspace?demo=0&lang=en&theme=light");
    const msg = page.locator(".compose form input");
    await msg.fill("I will pick them up");
    await msg.press("Enter");
    await flight.waitFor({ state: "attached" });
    await flight.waitFor({ state: "detached" });
    await page.locator(".record").waitFor();
    if (width === 375) await page.locator(".mobileTabs>button").click();
    assert.equal(await msg.inputValue(), "");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await msg.fill("Thanks");
    await page.locator(".compose .sendAction").click();
    await page.locator(".record").waitFor();
    assert.equal(await flight.count(), 0);
  }
  assert.deepEqual(errors, []);
}
