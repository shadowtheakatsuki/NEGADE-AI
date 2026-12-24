import assert from "node:assert/strict";

export async function orderChecks(p, url) {
  await p.setViewportSize({ width: 390, height: 844 });
  const btn = (name) => p.getByRole("button", { name, exact: true }).first();
  const posts = [];
  p.on("request", (r) => {
    if (r.method() === "POST" || r.url().includes("/api/analyse"))
      posts.push(r.url());
  });
  await p.goto(url + "/paste?new=1&lang=en&theme=dark");
  await p
    .locator("dialog textarea")
    .fill(
      "Two black shirts and a red cap\nSeller: 300 each, cap 100. Delivery 50 birr.\nActually, make it four.",
    );
  await btn("Create order").click();
  await p.locator(".review").first().waitFor();
  await p.locator(".tabs button").nth(1).click();
  await btn("Review latest order").waitFor();
  assert.equal(await btn("PDF").count(), 0);
  await btn("Review latest order").click();
  await p
    .locator(".review")
    .getByRole("button", { name: "Black shirt", exact: true })
    .click();
  assert.equal(await p.getByLabel("Quantity Black shirt").inputValue(), "4");
  await p.locator(".tabs button").nth(1).click();
  await btn("PDF").waitFor();
  assert.match(await p.locator(".invoice").innerText(), /1,350/);
  await p.setViewportSize({ width: 1366, height: 840 });
  await p.locator(".tabs button").first().click();
  const input = p.locator(".compose input");
  const send = async (text) => {
    await input.fill(text);
    await input.press("Enter");
    await p.waitForFunction(
      () => document.querySelector(".compose input").value === "",
    );
  };
  await send("Cancel the red one.");
  await send("ራሴ እወስዳለሁ");
  await send("1,000 ብር ልኬያለሁ");
  await p.getByLabel("Quantity Red cap").waitFor({ state: "detached" });
  assert.match(await p.locator(".record .total").innerText(), /1,200/);
  assert.match(await p.locator(".notice").last().innerText(), /200/);
  await input.fill("Cancel the whole order.");
  for (const selector of [
    ".lang:visible",
    '[aria-label="Toggle theme"]:visible',
    ".lang:visible",
  ]) {
    await p.locator(selector).first().click();
    await p.waitForFunction(() => !document.documentElement.dataset.switching);
    assert.equal(await input.inputValue(), "Cancel the whole order.");
  }
  assert.equal(await p.locator("html").getAttribute("data-theme"), "light");
  await input.press("Enter");
  await p.locator(".tabs button").nth(1).click();
  await btn("Review latest order").waitFor();
  assert.equal(await btn("PDF").count(), 0);
  await p.goto(url + "/paste?new=1&lang=en&theme=dark");
  await p
    .locator("dialog textarea")
    .fill("Two shirts and a bag\nSeller: 250 each, delivery 60");
  await btn("Create order").click();
  await p
    .locator(".review")
    .getByRole("button", { name: "Shirt", exact: true })
    .click();
  assert.equal(await p.getByLabel("Price Shirt").inputValue(), "250");
  assert.equal(await p.getByLabel("Price Bag").inputValue(), "");
  assert.deepEqual(posts, []);
}
