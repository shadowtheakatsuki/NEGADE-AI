import assert from "node:assert/strict";

export async function judge(page, url) {
  const pass = "TEST-JUDG-KEYS-ABCD";
  let signed = false,
    attempts = 0;
  await page.route("**/api/judge?status=1", (route) =>
    route.fulfill({ json: { signedIn: signed } }),
  );
  await page.route("**/api/judge", async (route) => {
    const req = route.request();
    if (req.method() === "DELETE") signed = false;
    if (req.method() === "POST") {
      signed = req.headers()["x-judge-invite"] === pass;
      if (!signed) return route.fulfill({ status: 403, json: {} });
    }
    return route.fulfill({
      status: signed || req.method() === "DELETE" ? 200 : 401,
      json: signed
        ? {
            remaining: 10 - attempts,
            limit: 10,
            slot: 1,
            until: Date.now() + 86400000,
          }
        : {},
    });
  });
  await page.route("**/api/clarify", async (route) => {
    const req = route.request();
    assert.equal(req.headers()["x-negade-judge"], "1");
    assert.equal(req.headers()["x-negade-code"], undefined);
    assert.deepEqual(req.postDataJSON(), {
      chat: "Three bags\nI paid 250 birr.",
      lang: "en",
      consent: true,
    });
    attempts++;
    return route.fulfill({
      json: {
        customer: "",
        items: [{ name: "Bags", quantity: 3, unitPrice: 150 }],
        delivery: "",
        deliveryFee: 0,
        adjustment: 0,
        quotedTotal: null,
        reportedPaid: 250,
        paymentNote: "Buyer reports 250 ETB",
        changes: [],
        missing: ["Pickup time"],
        reply: "When will you pick up the three bags?",
      },
    });
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(url + "/login?lang=en&theme=light#judge=" + pass);
  await page.getByText("Invitation loaded").waitFor();
  assert.ok(!page.url().includes(pass));
  await page.getByRole("button", { name: "Enter Judge Mode" }).click();
  await page.locator(".landing .pitch").waitFor();
  assert.equal(await page.locator(".judgeGrid").count(), 0);
  const openAI = () =>
    page.getByRole("button", { name: "AI Mode", exact: true }).click();
  await openAI();
  await page.getByText("10 / 10 requests left").waitFor();
  assert.equal(await page.locator("input[type=password]").count(), 0);
  const send = page.getByRole("button", { name: "Analyze with AI" });
  assert.ok(await send.isDisabled());
  await page
    .locator(".aiTools textarea")
    .first()
    .fill("Three bags\nI paid 250 birr.");
  assert.equal(await page.locator(".aiTools select").count(), 0);
  await page.getByRole("checkbox").check();
  await send.click();
  await page.getByText("9 / 10 requests left").waitFor();
  await page
    .locator(".aiReceipt")
    .getByText("200 ETB", { exact: true })
    .waitFor();
  assert.match(
    await page.locator(".hintCard textarea").inputValue(),
    /three bags/,
  );
  assert.equal(attempts, 1);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator(".aiTools textarea").first().fill("Another chat");
  assert.equal(await page.locator(".aiReport").count(), 0);
  assert.equal(await send.isDisabled(), true);
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Try an example", exact: true })
    .click();
  await page.locator(".desk .topbar .aiLaunch").waitFor();
  await openAI();
  await page.locator(".aiTools").waitFor();
  assert.match(
    await page.locator(".aiTools textarea").first().inputValue(),
    /black hoodies/,
  );
  await page.keyboard.press("Escape");
  await page.locator(".topbar .brand:visible").click();
  await page
    .getByRole("button", { name: "Paste my chat", exact: true })
    .click();
  await page
    .getByLabel("Conversation", { exact: true })
    .fill("Two bags\nI paid 250 birr.");
  await page.locator("dialog .clarifier summary").click();
  await page.getByText("9 / 10 requests left").waitFor();
  assert.equal(await page.locator("input[type=password]").count(), 0);
  assert.equal(attempts, 1);
  await page.keyboard.press("Escape");
  await openAI();
  await page
    .locator("dialog")
    .getByRole("button", { name: "Sign out" })
    .click();
  await page.locator(".accessTitle").waitFor();
  assert.equal(signed, false);
  await page.getByRole("link", { name: "Explore demos" }).click();
  await page.locator("#ai").waitFor();
  assert.equal(new URL(page.url()).hash, "#ai");
  assert.equal(attempts, 1);
}
