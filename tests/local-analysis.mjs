import assert from "node:assert/strict";

export async function localAnalysis(p, url, snap = async () => {}) {
  const problems = [],
    posts = [];
  p.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("Failed to load resource"))
      problems.push(m.text().slice(0, 250));
  });
  p.on("pageerror", (e) => problems.push(e.message));
  p.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/api/analyse"))
      posts.push(r.url());
  });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.route("**/api/analyse", (route) =>
    route.fulfill({ json: { available: false } }),
  );
  const btn = (name) => p.getByRole("button", { name, exact: true }).first();
  for (const lang of ["am", "en"])
    for (const theme of ["light", "dark"]) {
      await p.goto(url + "/?lang=" + lang + "&theme=" + theme, {
        timeout: 30000,
      });
      const am = lang === "am";
      await p
        .locator('html[lang="' + lang + '"][data-theme="' + theme + '"] .pitch')
        .waitFor();
      await p.locator(".actions .btn").first().click();
      await p.locator(".record").first().waitFor();
      assert.match(p.url(), /demo=0/);
      await btn(am ? "ማጠቃለያ" : "Summary").click();
      const box = p.locator("dialog .analysisSummary");
      await box.waitFor();
      for (const value of [/3,600/, /1,000/, /2,600/])
        assert.match(await box.innerText(), value);
      assert.equal(
        await p.locator("dialog .danger,dialog .geminiDetails").count(),
        0,
      );
      if (lang === "en" && theme === "dark") await snap("analysis", 1440, 960);
      if (lang === "am" && theme === "light") {
        await snap("analysis-am", 390, 870);
        await p.setViewportSize({ width: 1440, height: 940 });
      }
      await btn(am ? "ትዕዛዝ ይመልከቱ" : "View order").click();
      await p.reload();
      await p
        .locator(
          'html[lang="' + lang + '"][data-theme="' + theme + '"] .record',
        )
        .waitFor();
      assert.equal(
        await p.getByLabel("Quantity Black hoodie").inputValue(),
        "2",
      );
    }
  assert.equal(posts.length, 0);
  await p.route("**/api/analyse", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({ json: { available: true } })
      : route.fulfill({ status: 503, json: { error: "Synthetic outage" } }),
  );
  await p.goto(url + "/workspace?demo=0&lang=en&theme=dark");
  await p.getByText("Gemini configured").first().waitFor();
  await btn("Summary").click();
  await p.locator(".geminiDetails summary").click();
  assert.equal(posts.length, 0);
  await btn("Send to Gemini").click();
  await p.getByText("Synthetic outage").waitFor();
  assert.equal(posts.length, 1);
  await btn("View order").click();
  assert.equal(await p.getByLabel("Quantity Black hoodie").inputValue(), "2");
  assert.deepEqual(problems, []);
  console.log(
    "Shared locale links, local analysis, consent and simulated API failure passed",
  );
}
