import assert from "node:assert/strict";
export async function examples(p, url, snap = async () => {}) {
  const errors = [],
    posts = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.method() === "POST" && r.url().includes("/api/analyse"))
      posts.push(r.url());
  });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.setViewportSize({ width: 1440, height: 940 });
  await p.goto(url + "/?lang=en&theme=dark", { timeout: 35000 });
  const totals = [
    "3,600",
    "1,020",
    "2,200",
    "4,050",
    "2,000",
    "600",
    "1,850",
    "0",
  ];
  const picker = p.locator(".picker select");
  const finalStep = async (n) => {
    await p.waitForFunction((i) => {
      const sl = document.querySelector(".demo .player input");
      return (
        sl &&
        +sl.value === +sl.max &&
        document.querySelector(".picker select").value === String(i)
      );
    }, n);
    await p.waitForFunction(
      (x) =>
        document.querySelector(".billtotal strong").innerText.trim() ===
        x + " ETB",
      totals[n],
    );
    assert.ok((await p.locator(".changeCue").innerText()).length > 10);
  };
  await finalStep(0);
  assert.equal(await picker.locator("option").count(), 8);
  for (let n = 1; n <= 8; n++) {
    await p.locator(".nextChat").click();
    await finalStep(n % 8);
    if (n === 5)
      assert.match(await p.locator(".changeCue").innerText(), /700 → 600 ETB/);
    if (n === 7)
      assert.equal(
        await p.locator(".cancelStamp").innerText(),
        "Order cancelled",
      );
  }
  const choices = p.locator("#product .caseButton");
  assert.equal(await choices.count(), 8);
  for (let i = 0; i < 8; i++) {
    await choices.nth(i).click();
    const quote = await p.locator(".caseQuote blockquote").innerText();
    await p.locator("#product .seg button").first().click();
    assert.ok(
      (await p.locator(".keyMessage").innerText()).includes(quote.slice(1, -1)),
    );
    await p.locator("#product .seg button").last().click();
    assert.equal(
      await p.locator(".chatResult h3.accent").innerText(),
      totals[i] + " ETB",
    );
  }
  await choices.nth(6).click();
  await p
    .locator("#product")
    .evaluate((el) =>
      el.scrollIntoView({ block: "start", behavior: "instant" }),
    );
  await snap("demo-gallery", 1440, 940);
  await p.locator("#product .link").click();
  await p.locator("#msg3").waitFor();
  assert.match(await p.locator("#msg2").innerText(), /39/);
  for (const i of [4, 5, 6, 7]) {
    await p.goto(url + "/workspace?demo=" + i + "&lang=en&theme=dark");
    await p.locator("#msg3").waitFor();
    await p.getByRole("button", { name: "Summary", exact: true }).click();
    await p.locator(".analysisSummary").waitFor();
    assert.equal(
      await p.locator(".analysisSummary strong .mono").innerText(),
      totals[i] + " ETB",
    );
    await p.keyboard.press("Escape");
  }
  await p.goto(url + "/paste?new=1&lang=en&theme=dark");
  await p.locator(".starterChoices").waitFor();
  assert.equal(await p.locator(".starterChoices button").count(), 3);
  await p.locator(".starterChoices button").nth(1).click();
  await p.locator("#msg3").waitFor();
  assert.equal(new URL(p.url()).searchParams.get("demo"), "4");
  await p.getByRole("button", { name: "Samples", exact: true }).click();
  assert.equal(await p.locator("dialog .caseButton").count(), 8);
  await p.locator("dialog .caseButton").last().click();
  await p.getByText("Cancelled", { exact: true }).first().waitFor();
  await p.goto(url + "/?lang=am&theme=light");
  await p.setViewportSize({ width: 360, height: 840 });
  for (let i = 0; i < 8; i++) {
    await picker.selectOption(String(i));
    await p.locator(".demoSwitch button").last().click();
    await finalStep(i);
    assert.ok(
      await p
        .locator(".demo")
        .evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth + 1 &&
            el.querySelector(".demoTop .icon").getBoundingClientRect().right <=
              el.getBoundingClientRect().right + 1,
        ),
    );
    if (i === 4) {
      await p
        .locator(".demo")
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
      await snap("demo-flowers", 360, 840);
    }
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(posts, []);
  console.log(
    "8 chat replays and galleries, 4 new workspace routes, sample shortcuts and Amharic phone checks passed",
  );
}
