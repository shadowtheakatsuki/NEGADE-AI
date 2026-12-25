import assert from "node:assert/strict";
export async function interactions(p, url) {
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.setViewportSize({ width: 1366, height: 860 });
  await p.goto(url, { timeout: 25000 });
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.locator(".demo .verify").waitFor({ timeout: 12000 });
  const btn = (s) => p.getByRole("button", { name: s, exact: true }).first();
  const click = (s) => btn(s).click();
  const nav = (i) => p.locator("aside nav button").nth(i).click();
  await p.locator('.demo [aria-label="Replay"]').click();
  await p.locator('.demo [aria-label="Pause"]').click();
  await p.locator('.demo [aria-label="Play"]').click();
  await p.locator("#product .chip").nth(1).click();
  await p.locator("#product .seg button").first().click();
  assert.match(await p.locator("#product .surface").innerText(), /cupcakes/);
  await p.locator("#product .seg button").last().click();
  await p.locator(".features article").nth(3).locator("button").click();
  await p.locator(".features article").nth(4).locator("button").click();
  await p.locator(".features article").nth(7).locator("button").click();
  await p.locator(".steps button").last().click();
  for (const b of await p.locator("#playground .chip").all()) await b.click();
  await click("Reset");
  await p.locator("summary").first().click();
  await p.locator("header .btn").click();
  await click("New order");
  await click("Add product");
  await p.locator(".newItem [name=name]").fill("Scarf");
  await p.locator(".newItem [name=qty]").fill("2");
  await p.locator(".newItem [name=price]").fill("350.50");
  await click("Save product");
  const change = async (label, value) => {
    const el = p.getByLabel(label, { exact: true });
    await el.fill(value);
    await el.blur();
  };
  await change("Discount", "11");
  await change("Delivery fee", "70");
  await p.waitForTimeout(500);
  assert.match(await p.locator(".record .total").innerText(), /760/);
  if (await btn("Close evidence").count()) await click("Close evidence");
  await click("Confirm order");
  await nav(3);
  await click("Product");
  const dlg = p.locator("dialog");
  for (const [s, value] of [
    ["name", "Scarf"],
    ["price", "350.50"],
    ["stock", "12"],
  ])
    await dlg.locator("[name=" + s + "]").fill(value);
  await click("Save product");
  await click("Apply & lock");
  await nav(1);
  await p.locator("button.orderList").click();
  await click("Invoice");
  await p.locator(".invoice").waitFor();
  await nav(6);
  await change("Business name", "QA Merchant");
  await nav(2);
  await p.locator("button.orderList").click();
  await p.locator(".invoice").getByText("QA Merchant").waitFor();
  await nav(5);
  await p.locator(".case button").first().click();
  await p.locator(".case .accent").first().waitFor();
  await click("Run all 40");
  await p.getByText(/40 \/ 40 matched/).waitFor();
  assert.equal(await p.locator(".case .accent").count(), 40);
  await nav(0);
  await click("Try demo");
  await p.locator("dialog button").filter({ hasText: "Clothing" }).click();
  await click("30s tour");
  await click("Next tour step");
  await click("Skip");
  await click("Collapse sidebar");
  await p.locator("aside .brand").click();
  await p.locator(".pitch .secondary").click();
  await p.keyboard.press("Escape");
  await p.locator(".empty").first().waitFor();
  await nav(6);
  await click("Delete all local data");
  await p.locator(".pitch").waitFor();
  assert.equal(await p.evaluate(() => localStorage.getItem("negade.v1")), null);
  for (const k of ["am", "light", "negade.results"])
    assert.equal(await p.evaluate((key) => localStorage.getItem(key), k), null);
  assert.deepEqual(errors, []);
  console.log("Interactions passed");
}
