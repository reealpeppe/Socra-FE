// Run against a local production build with a dedicated API. No form submissions.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";

const port = Number(process.env.PLAYWRIGHT_PORT || 3212);
const ports = [port];
if (process.env.BASELINE_PORT) ports.push(Number(process.env.BASELINE_PORT));
const limited = process.env.LIMITED_NETWORK === "1";
const browser = await chromium.launch({channel: "chrome"});
const output = "output/playwright/public";
const rows = [];
try {
  await mkdir(output, {recursive:true});
  for (const width of limited ? [390] : [1366, 390]) {
    const viewport = {width, height:width === 390 ? 844 : 850};
    for (const path of ["/", "/register"]) {
      // Warm server caches, then measure separate empty browser profiles.
      for (let run = 0; run <= 5; run++) {
        for (const server of run % 2 ? ports : [...ports].reverse()) {
          const origin = new URL("http://127.0.0.1:" + server).origin;
          const context = await browser.newContext({viewport, locale:"it-IT", isMobile:width === 390, hasTouch:width === 390});
          const page = await context.newPage();
          if (limited) {
            const session = await context.newCDPSession(page);
            await session.send("Network.enable");
            await session.send("Network.emulateNetworkConditions", {
              offline: false, latency: 80, downloadThroughput: 375000, uploadThroughput: 125000,
            });
          }
          await page.addInitScript(() => {
            window.cls = 0;
            window.lcp = 0;
            new PerformanceObserver(list => {
              for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.cls += entry.value;
            }).observe({type:"layout-shift", buffered:true});
            new PerformanceObserver(list => {
              const last = list.getEntries().at(-1);
              window.lcp = last.startTime;
              window.lcpElement = last.element?.tagName;
            }).observe({type:"largest-contentful-paint", buffered:true});
          });
          await page.goto(origin + path);
          await page.locator(path === "/" ? "main h1" : "#launch-email").waitFor();
          // Fixed window includes speculative work even if a keepalive never goes idle.
          await page.waitForTimeout(1600);
          const metrics = await page.evaluate(() => {
            const resources = [...performance.getEntriesByType("navigation"), ...performance.getEntriesByType("resource")];
            return {
              requests:resources.length,
              bytes:resources.reduce((sum, item) => sum + item.transferSize, 0),
              lcp:Math.round(window.lcp),
              lcpElement:window.lcpElement,
              cls:Number(window.cls.toFixed(4)),
            };
          });
          if (run) rows.push({server,width,path,run,...metrics});
          await context.close();
        }
      }
      for (const server of ports) {
        const relevant = rows.filter(r => r.server === server && r.width === width && r.path === path);
        console.log(server, path, width, Object.fromEntries(["requests","bytes","lcp","cls"].map(key =>
          [key, relevant.map(r => r[key]).sort((a,b) => a-b)[2]])));
      }
    }
  }
  await writeFile(output + (limited ? "/limited.json" : "/metrics.json"), JSON.stringify(rows, null, 2));
} finally {
  await browser.close();
}
