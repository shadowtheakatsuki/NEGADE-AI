import { auditChecks } from "./audit.mjs";
import { pitchChecks } from "./pitch.mjs";
import { orderChecks } from "./review.mjs";
import { localAnalysis } from "./local-analysis.mjs";
import { examples } from "./examples.mjs";
import { motionChecks } from "./motion.mjs";
import { interactions } from "./interactions.mjs";
import { test } from "@playwright/test";
import { judge } from "./judge.mjs";
test("private judge login, consent, quota, sign out and public demo", async ({
  page,
}) => {
  await judge(page, process.env.PREVIEW_URL || "http://localhost:3000");
});
import { layout } from "./layout.mjs";
import { workflow } from "./workflow.mjs";
test("shared locales, sample review and browser-only processing", async ({
  page,
}) => {
  test.setTimeout(80000);
  await page.setViewportSize({ width: 1440, height: 940 });
  await localAnalysis(page, process.env.PREVIEW_URL || "http://localhost:3000");
});
test("all example chats and their order changes", async ({ page }) => {
  test.setTimeout(120000);
  await examples(page, process.env.PREVIEW_URL || "http://localhost:3000");
});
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

test("seller review, corrections, language and theme changes keep the draft intact", async ({
  page,
}) => {
  await orderChecks(page, process.env.PREVIEW_URL || "http://localhost:3000");
});

test("pitch, proposed price, manual approval and two timed tasks", async ({
  page,
}) => {
  test.setTimeout(80000);
  await pitchChecks(page, process.env.PREVIEW_URL || "http://localhost:3000");
});

test("keyboard correction, merchant edits, receipts, payments and exports", async ({
  page,
}) => {
  test.setTimeout(90000);
  await auditChecks(page, process.env.PREVIEW_URL || "http://localhost:3000");
});

import { assist } from "./assist.mjs";
test("theme origin, consent and isolated GPT suggestion", async ({ page }) => {
  await assist(page, process.env.PREVIEW_URL || "http://localhost:3000");
});

import { mobile } from "./mobile.mjs";
test("touch switching, review and invoice on mobile Chromium", async ({
  page,
}) => {
  test.setTimeout(60000);
  await mobile(page, process.env.PREVIEW_URL || "http://localhost:3000");
});

import { palette } from "./palette.mjs";
test("rendered light colours with auto-darkening and animated send controls", async ({
  page,
}) => {
  test.setTimeout(80000);
  await palette(page, process.env.PREVIEW_URL || "http://localhost:3000");
});
