import { motionChecks } from "./motion.mjs";
import { interactions } from "./interactions.mjs";
import { test } from "@playwright/test";
import { layout } from "./layout.mjs";
import { workflow } from "./workflow.mjs";
test("merchant workflow", async ({ page }) => {
  test.setTimeout(120000);
  await workflow(page, process.env.PREVIEW_URL || "http://localhost:3000");
});
test("locale and layout matrix", async ({ page }) => {
  test.setTimeout(120000);
  await layout(page, process.env.PREVIEW_URL || "http://localhost:3000");
});
test("interface interactions", async ({ page }) => {
  test.setTimeout(120000);
  await interactions(page, process.env.PREVIEW_URL || "http://localhost:3000");
});
test("pointer motion and preview", async ({ page }) => {
  await motionChecks(page, process.env.PREVIEW_URL || "http://localhost:3000");
});
