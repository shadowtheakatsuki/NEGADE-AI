import assert from "node:assert/strict";
export async function workflow(p, url, store = "test-results") {
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(12000);
  const btn = (s) => p.getByRole("button", { name: s, exact: true }).first(),
    click = (s) => btn(s).click();
  const heading = async (s) =>
    p.getByText(s, { exact: true }).first().waitFor();
  const nav = (i) => p.locator("aside nav button").nth(i).click();
  const tab = (i) => p.locator(".tabs button").nth(i).click();
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.goto(url, { timeout: 35000 });
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForSelector(".demo");
  await p.locator('.demo [aria-label="Replay"]').click();
  await p.locator('.demo [aria-label="Next"]').click();
  await p.locator('.demo [aria-label="Previous"]').click();
  for (const i of [1, 2, 3, 0])
    await p.getByLabel("Switch example").selectOption(String(i));
  await click("Try Live Demo");
  await heading("Conversation Time Machine");
  await p.getByLabel("Price Black hoodie").click();
  assert.match(await p.locator(".evidence").innerText(), /1,200 birr each/);
  await click("Close evidence");
  await click("Increase Black hoodie");
  await p.getByText(/manual · Black hoodie × 3/).waitFor();
  assert.equal(await p.getByLabel("Quantity Black hoodie").inputValue(), "3");
  await click("Previous");
  assert.equal(await p.getByLabel("Quantity Black hoodie").inputValue(), "2");
  await click("Latest");
  await p.keyboard.press("Control+z");
  assert.equal(await p.getByLabel("Quantity Black hoodie").inputValue(), "2");
  await p.keyboard.press("Control+y");
  assert.equal(await p.getByLabel("Quantity Black hoodie").inputValue(), "3");
  await click("Compare");
  await p.getByLabel("From", { exact: true }).selectOption("1");
  assert.match(await p.locator(".timeline pre").innerText(), /1,200 ETB/);
  await click("Reset demo");
  await p.getByLabel("Payment amount").fill("1000");
  await click("Verify receipt");
  await p.locator(".record").getByText("2,600 ETB", { exact: true }).waitFor();
  await click("Confirm order");
  await nav(4);
  await p.locator(".metrics").waitFor();
  assert.match(await p.locator(".metrics").innerText(), /1,000/);
  await nav(3);
  await click("Apply & lock");
  await heading("10 left");
  await nav(0);
  await click("Samples");
  await p.locator("dialog button").filter({ hasText: "Electronics" }).click();
  await click("USB-C cable");
  assert.equal(await p.getByLabel("Quantity USB-C cable").inputValue(), "4");
  await click("Samples");
  await p.locator("dialog button").filter({ hasText: "Coffee" }).click();
  await p.locator(".lang:visible").first().click();
  await tab(1);
  await p.locator(".invoice").waitFor();
  const pdf = p.waitForEvent("download", { timeout: 30000 });
  await click("PDF");
  await (await pdf).saveAs(store + "/coffee.pdf");
  await p.locator(".lang:visible").first().click();
  await click("Exit demo");
  await click("Paste conversation");
  await p
    .locator("textarea")
    .fill(
      "Customer: I need 3 black hoodies.\nSeller: 1,200 birr each.\nCustomer: Actually make one of them white.\nCustomer: I’ll pick them up myself.\nCustomer: 1000 ብር ልኬያለሁ",
    );
  await click("Add to conversation");
  await click("Analyse");
  await click("Analyse locally");
  await p.locator(".record .notice").waitFor();
  assert.match(await p.locator(".record .notice").innerText(), /2,600/);
  await p.getByLabel("Customer name").fill("Demo QA");
  await p.getByLabel("Customer name").blur();
  await p.waitForTimeout(150);
  await p.reload();
  await p.locator(".record").waitFor();
  assert.equal(await p.getByLabel("Customer name").inputValue(), "Demo QA");
  await click("Analyse");
  if (await p.getByText("Gemini unavailable.", { exact: false }).count()) {
    await click("Send to Gemini");
    await heading(
      "Gemini is not configured. Use a sample or edit the order manually.",
    );
  }
  await click("Edit manually");
  await p.keyboard.press("Control+k");
  await p.locator("dialog input").first().fill("search orders");
  await p.keyboard.press("Enter");
  await p.locator("button.orderList").waitFor();
  assert.equal(await p.locator("button.orderList").count(), 1);
  const csv = p.waitForEvent("download");
  await click("CSV");
  await (await csv).saveAs(store + "/orders.csv");
  await nav(5);
  await click("Run all 30");
  await p.getByText(/^30 \/ 30/).waitFor();
  assert.equal(await p.locator(".case .accent").count(), 30);
  await nav(0);
  await click("Cancel order");
  await heading("Cancelled");
  await p.context().setOffline(true);
  await click("Try demo");
  await p.locator("dialog button").filter({ hasText: "Bakery" }).click();
  await click("Previous");
  await click("Latest");
  assert.equal(await p.getByLabel("Quantity Cupcake").inputValue(), "12");
  await p.context().setOffline(false);
  assert.deepEqual(errors, []);
  console.log("Workflow passed");
}
