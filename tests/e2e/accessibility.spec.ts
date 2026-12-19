import { expect, test } from "@playwright/test";
import axe from "axe-core";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/backend/auth/me", route => route.fulfill({ status: 401, json: {} }));
  await page.route("**/api/prelaunch/status", route => route.fulfill({ json: {
    phase: "prelaunch", campaign_enabled: true, email_delivery_enabled: false,
    interactions_enabled: true, registration_bonus: 2, email_bonus: 1, redemption_days: 30,
  }}));
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("footer leads to accessible help, skip link focuses main and the report address is available", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("contentinfo").getByRole("link", { name: "Accessibilità" });
  await expect(link).toHaveAttribute("href", "/accessibilita");
  await link.click();
  await expect(page.getByRole("heading", { name: "Accessibilità", exact: true })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "info@socra.it" })).toHaveAttribute("href", /^mailto:info@socra\.it\?/);
  for (const path of ["/accessibilita", "/prelancio/condizioni", "/register"]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main-content")).toBeFocused();
  }
  await expect(page.locator("#launch-email")).toHaveAccessibleDescription(/link personale/);
});

test("a short landscape viewport allows reaching and leaving every mobile menu link", async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto("/faq");
  const nav = page.getByRole("navigation", { name: "Navigazione pubblica" });
  await expect(nav.getByRole("link", {name: "Accedi", exact: true})).toBeVisible();
  const toggle = nav.locator("button[aria-expanded]");
  await toggle.focus();
  await page.keyboard.press("Enter");
  const panel = page.locator("#public-mobile-menu");
  await expect(panel).toBeVisible();
  expect(await panel.evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(321);
  const links = panel.getByRole("link");
  const count = await links.count();
  expect(count).toBeGreaterThanOrEqual(5);
  for (let i=0; i<count; i++) {
    await page.keyboard.press("Tab");
    await expect(links.nth(i)).toBeFocused();
    await expect(links.nth(i)).toBeInViewport();
  }
  await page.keyboard.press("Tab");
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole("tab", {name:"Tutte"})).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", {name:"Percorso"})).toHaveAttribute("aria-selected","true");
  await page.keyboard.press("Tab");
  await expect(page.locator("#faq-panel summary").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#faq-panel details").first()).toHaveAttribute("open","");
});

test("changing preferences leaves focus on the updated status", async ({ page }) => {
  await page.goto("/cookie#preferenze");
  const prefs = page.locator("#preferenze");
  for (const label of ["Rifiuta", "Accetta", "Revoca"]) {
    await prefs.getByRole("button", {name:label}).press("Enter");
    await expect(prefs.getByRole("status")).toBeFocused();
  }
});

test("public pages pass automated WCAG checks and reflow at 320px with increased text spacing", async ({ page }) => {
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript({content:axe.source});
  for (const path of ["/", "/faq", "/register", "/cookie", "/accessibilita"]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    if (path === "/register") await expect(page.locator("#launch-email")).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const issues = await page.evaluate(async () => {
      const result = await (window as unknown as { axe: typeof axe }).axe.run(document, {
        runOnly: {type:"tag", values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]},
      });
      return result.violations.map(rule => [rule.id, rule.nodes.map(n => n.target)]);
    });
    expect(issues, path).toEqual([]);
    await page.addStyleTag({ content: "*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
    if (path === "/faq") expect(await page.getByRole("tablist").evaluate(el=>el.scrollWidth <= el.clientWidth)).toBe(true);
  }
});
