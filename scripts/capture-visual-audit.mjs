import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.VISUAL_AUDIT_BASE_URL ?? "http://127.0.0.1:3000";
const outputDir = path.resolve("artifacts/visual-audit", process.env.VISUAL_AUDIT_LABEL ?? "iteration-3");
const widths = [390, 768, 1440, 1920];
const consoleErrors = [];

await fs.mkdir(outputDir, { recursive: true });

const browser = await chromium.launch();
try {
  for (const width of widths) {
    const context = await browser.newContext({
      viewport: { width, height: width < 768 ? 844 : 1080 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(`${width}px: ${message.text()}`);
    });
    page.on("pageerror", (error) => consoleErrors.push(`${width}px: ${error.message}`));
    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await page.screenshot({ path: path.join(outputDir, `home-${width}.png`), fullPage: true });
    await context.close();
  }

  const motionContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
  });
  const motionPage = await motionContext.newPage();
  await motionPage.goto(baseUrl, { waitUntil: "networkidle" });
  await motionPage.waitForTimeout(700);
  const normalMotionAnimations = await motionPage.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) => animation.playState === "running")
      .map((animation) => animation instanceof CSSAnimation ? animation.animationName : "timeline-animation"),
  );
  await motionContext.close();

  const reducedContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const reducedPage = await reducedContext.newPage();
  await reducedPage.goto(baseUrl, { waitUntil: "networkidle" });
  const activeAnimations = await reducedPage.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) => animation.playState === "running")
      .map((animation) => ({
        animationName: animation instanceof CSSAnimation ? animation.animationName : null,
        target: animation.effect instanceof KeyframeEffect
          ? (animation.effect.target instanceof Element ? animation.effect.target.className : null)
          : null,
      })),
  );
  await reducedContext.close();

  await fs.writeFile(
    path.join(outputDir, "audit.json"),
    `${JSON.stringify({ widths, consoleErrors, normalMotionAnimations, reducedMotionActiveAnimations: activeAnimations }, null, 2)}\n`,
  );

  if (consoleErrors.length > 0 || normalMotionAnimations.length === 0 || activeAnimations.length > 0) process.exitCode = 1;
} finally {
  await browser.close();
}
