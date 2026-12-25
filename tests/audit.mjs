import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Measure actual foreground/background pairs on opaque surfaces after hydration.
async function readable(locator) {
  const ratio = await locator.first().evaluate((el) => {
    const css = getComputedStyle(el);
    const luminance = (color) => {
      const [r, g, b] = color
        .match(/\d+/g)
        .map(Number)
        .map((v) => {
          const c = v / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    if (!css.backgroundColor.startsWith("rgb(")) return 0;
    const fg = luminance(css.color),
      bg = luminance(css.backgroundColor);
    return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
  });
  assert.ok(ratio >= 4.5, locator.toString() + " contrast " + ratio);
}

export async function auditChecks(p, url) {
  const outbound = [];
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  p.on("request", (r) => {
    const u = new URL(r.url());
    if (
      r.method() === "POST" ||
      (u.protocol.startsWith("http") && u.origin !== new URL(url).origin) ||
      u.pathname.startsWith("/api/")
    )
      outbound.push(u.pathname);
  });
  p.on("dialog", (d) => d.accept());
  const btn = (name) => p.getByRole("button", { name, exact: true }).first();
  const pane = (index) => p.locator(".tabs button").nth(index).click();
  const paste = async (chat) => {
    await p.goto(url + "/paste?new=1&lang=en&theme=light");
    await p.locator("dialog textarea").fill(chat);
    await btn("Create order").click();
    await p.locator(".record").waitFor();
  };
  const readDownload = async (name) => {
    const [file] = await Promise.all([
      p.waitForEvent("download", { timeout: 20000 }),
      btn(name).click(),
    ]);
    return readFile(await file.path());
  };
  for (const [w, lang, theme] of [
    [360, "am", "dark"],
    [390, "en", "light"],
    [768, "am", "light"],
    [1440, "en", "dark"],
  ]) {
    await p.setViewportSize({ width: w, height: 820 });
    await p.goto(url + "/?lang=" + lang + "&theme=" + theme);
    const trigger = p.locator(".demoLinks button.link");
    await p.waitForFunction((l) => document.documentElement.lang === l, lang);
    await p.waitForFunction(
      (t) => document.documentElement.dataset.theme === t,
      theme,
    );
    const primary = p.locator(".pitch .actions .btn").first();
    await primary.waitFor({ state: "attached" });
    await readable(primary);
    const ink = await primary.evaluate((el) => getComputedStyle(el).color);
    assert.equal(
      ink,
      theme === "light" ? "rgb(255, 255, 255)" : "rgb(16, 22, 8)",
    );
    await trigger.focus();
    await p.keyboard.press("Enter");
    const field = p.locator("#liveSheet input");
    await field.fill("፬ ብቻ");
    await field.press("Enter");
    await p
      .locator("#liveSheet .checkSum strong", { hasText: "3,200" })
      .waitFor();
    assert.ok(
      await p
        .locator("dialog")
        .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
    );
    await p.keyboard.press("Escape");
    await p.locator("dialog").waitFor({ state: "detached" });
    assert.ok(await trigger.evaluate((e) => document.activeElement === e));
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await paste("Three bags and a cap\nSeller: 800 per bag, cap 100\nሁለት ብቻ");
  const question = p.locator(".clarifyReply textarea");
  assert.match(await question.inputValue(), /Bag × 3.*Cap × 1/);
  await question.fill("Which item should be two?");
  assert.equal(await p.getByLabel("Quantity Bag").inputValue(), "3");
  await btn("Reset question").click();
  assert.match(await question.inputValue(), /Which product/);
  await p
    .locator(".review")
    .getByRole("button", { name: "Bag", exact: true })
    .click();
  await pane(1);
  assert.match(await p.locator(".invoice").innerText(), /1,700 ETB/);
  await paste("Three bags at 800 birr each, please.\nሁለት ብቻ");
  const change = p.locator(".deltaReceipt");
  await readable(change);
  await readable(p.locator(".record .status"));
  assert.match(await change.innerText(), /ሁለት ብቻ/);
  await p.getByRole("button", { name: /^Approve price/ }).click();
  await pane(1);
  const bill = await p.locator(".invoice").innerText();
  assert.match(bill, /2 × 800/);
  assert.match(bill, /1,600 ETB/);
  await readable(p.locator(".invoice"));
  const exported = await readDownload("PDF");
  assert.equal(exported.subarray(0, 5).toString(), "%PDF-");
  assert.ok(exported.length > 8000);
  await p.setViewportSize({ width: 1440, height: 940 });
  await paste("Three bags\nSeller: 800 each\nሁለት ብቻ\nI paid 1600");
  await pane(1);
  const claim = await p.locator(".invoice").innerText();
  assert.match(claim, /Confirmed\s+0/);
  assert.match(claim, /Balance due\s+1,600/);
  assert.match(claim, /Unverified claims\s+1,600/);
  await pane(0);
  await btn("Verify receipt").click();
  await pane(1);
  const verified = await p.locator(".invoice").innerText();
  assert.match(verified, /Balance due\s+0/);
  assert.match(verified, /Confirmed\s+1,600/);
  await paste("Three bags\nSeller: 800 each\nJust two");
  const price = p.getByLabel("Price Bag");
  await price.fill("725.50");
  await price.press("Enter");
  await btn("Edit message 3").click();
  await p.locator("dialog textarea").fill("Just one");
  await btn("Save changes").click();
  assert.equal(await price.inputValue(), "725.5");
  assert.equal(await p.getByLabel("Quantity Bag").inputValue(), "1");
  await pane(1);
  assert.match(await p.locator(".invoice").innerText(), /725.50/);
  await p.goto(url + "/evaluation?lang=en&theme=light");
  await p
    .locator(".coverage button")
    .filter({ hasText: "Payment handling" })
    .click();
  await p.getByText(/5 \/ 5 matched/).waitFor();
  const report = JSON.parse((await readDownload("JSON")).toString());
  assert.equal(report.tested, 5);
  assert.equal(report.available, 50);
  assert.equal(
    report.groups.find((g) => g.group === "Payment handling").passed,
    5,
  );
  assert.equal(report.results.length, 5);
  assert.ok(report.results.every((r) => r.passed && r.actual && r.expected));
  await p.locator(".trial summary").click();
  for (let i = 1; i <= 2; i++) {
    await btn("Start task " + i + " / 2").click();
    await p.locator(".trial input").fill("1");
    await btn("Submit total").click();
  }
  const trial = JSON.parse(
    (await readDownload("Download this trial")).toString(),
  );
  assert.equal(trial.runs.length, 2);
  assert.notEqual(trial.runs[0].assisted, trial.runs[1].assisted);
  assert.ok(trial.runs.every((r) => !r.correct && r.seconds >= 0));
  for (const r of trial.runs)
    assert.deepEqual(Object.keys(r).sort(), [
      "answerSantim",
      "assisted",
      "correct",
      "expectedSantim",
      "seconds",
      "task",
    ]);
  assert.deepEqual(outbound, []);
  assert.deepEqual(errors, []);
}
