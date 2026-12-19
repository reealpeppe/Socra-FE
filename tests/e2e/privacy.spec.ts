import { test, expect, type Page, type Request } from "@playwright/test";

const status = {
  phase: "prelaunch", campaign_enabled: true, email_delivery_enabled: false,
  email_bonus: 1, registration_bonus: 2, redemption_days: 30, redeem_until: null,
  interactions_enabled: true,
};

async function watch(page: Page, enabled = true) {
  const events: Request[] = [];
  let checks = 0;
  await page.route("**/api/prelaunch/status", route => {
    checks++;
    return route.fulfill({ json: { ...status, interactions_enabled: enabled } });
  });
  await page.route("**/api/backend/auth/me", route => route.fulfill({ status: 401, json: {} }));
  await page.route("**/api/prelaunch/interaction", route => {
    events.push(route.request());
    return route.fulfill({ status: 204 });
  });
  return { events, checks: () => checks };
}

test("fresh public pages use only first-party resources, no storage or optional events", async ({ page, context, baseURL }) => {
  const { events } = await watch(page);
  const external: string[] = [];
  const fonts: string[] = [];
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(baseURL!).origin) {
      external.push(url.origin);
      return route.abort();
    }
    if (route.request().resourceType() === "font") fonts.push(url.pathname);
    return route.fallback();
  });
  for (const path of ["/", "/privacy", "/prelancio/privacy", "/cookie", "/accessibilita", "/prelancio", "/register", "/login"]) {
    const response = await page.goto(path);
    expect(response!.headers()["content-security-policy"]).toContain("frame-src 'none'");
    expect(response!.headers()["x-dns-prefetch-control"]).toBe("off");
    await expect(page.getByRole("main")).toBeVisible();
    if (["/", "/register", "/prelancio"].includes(path)) {
      await expect(page.getByRole("complementary", {name:"Statistiche facoltative"})).toBeVisible();
    }
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await expect(page.locator("iframe, video, embed, object, link[rel=preconnect], link[rel=dns-prefetch]")).toHaveCount(0);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)])).toEqual([[], []]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  expect(external).toEqual([]);
  expect(events).toHaveLength(0);
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.every(name => name.endsWith(".woff2"))).toBe(true);
});

for (const label of ["Rifiuta", "Chiudi senza accettare"]) {
  test(label + " keeps registration usable without tracking", async ({page}) => {
    const {events, checks} = await watch(page);
    await page.goto("/register");
    const email = page.locator("#launch-email");
    await email.fill("test@example.invalid");
    expect(checks()).toBe(1);
    const banner = page.getByRole("complementary", {name:"Statistiche facoltative"});
    await expect(banner).toBeVisible();
    await expect(banner).toContainText("Usiamo cookie tecnici e, con il tuo consenso, raccogliamo statistiche per migliorare il sito.");
    const policy = banner.getByRole("link", {name:"Cookie Policy"});
    await expect(policy).toHaveAttribute("href", "/cookie#preferenze");
    expect(await policy.evaluate(link => link.getClientRects().length)).toBe(1);
    expect(await banner.evaluate(el => el.getBoundingClientRect().top >= document.querySelector("form")!.getBoundingClientRect().bottom)).toBe(true);
    await page.getByRole("button", {name:label}).click();
    await expect(email).toHaveValue("test@example.invalid");
    await expect(page.locator("[name=updates_opt_in]")).not.toBeChecked();
    await expect(page.getByRole("button", { name: "Ricevi il link" })).toBeEnabled();
    await page.reload();
    await expect(email).toBeVisible();
    await expect(banner).toHaveCount(0);
    await email.focus();
    await page.locator("footer").getByRole("link", {name:"Cookie e preferenze"}).click();
    await expect(page.getByRole("main").getByRole("status")).toContainText("Hai rifiutato");
    expect(events).toHaveLength(0);
  });
}

test("statistics start after opt-in only, do not replay focus, and respect cross-tab revocation", async ({page,context}) => {
  const {events} = await watch(page);
  await page.goto("/prelancio");
  const email = page.locator("#launch-email");
  await email.fill("private@example.invalid");
  await page.getByRole("button", {name:"Accetta", exact:true}).click();
  await email.scrollIntoViewIfNeeded();
  await expect.poll(() => events.map(req => req.postDataJSON())).toEqual([{event:"email_visible"}]);
  await email.focus();
  await expect.poll(() => events.map(req => req.postDataJSON())).toEqual([{event:"email_visible"}, {event:"email_focused"}]);
  await page.goto("/");
  await page.locator("main [data-prelaunch-home-cta]").first().click();
  await expect.poll(() => events.some(req => req.postDataJSON().event === "home_cta")).toBe(true);
  await expect(email).toBeVisible();
  await expect.poll(() => events.length).toBe(4);
  for (const event of events) {
    expect(Object.keys(event.postDataJSON())).toEqual(["event"]);
    expect(await event.headerValue("cookie")).toBeNull();
    expect(await event.headerValue("referer")).toBeNull();
  }
  const preferences = await context.newPage();
  await preferences.goto("/cookie");
  await preferences.getByRole("button", {name:"Revoca"}).click();
  await expect(preferences.getByRole("main").getByRole("status")).toContainText("Hai rifiutato");
  await preferences.close();
  await email.focus();
  await page.goto("/");
  await expect(page.getByRole("button", {name:"Rifiuta"})).toHaveCount(0);
  await page.locator("main [data-prelaunch-home-cta]").first().click();
  await expect(email).toBeVisible();
  expect(events).toHaveLength(4);
});

test("expired preference and blocked storage fail closed", async ({page}) => {
  const {events} = await watch(page);
  await page.addInitScript(() => localStorage.setItem("socra:statistics:v1","yes:1"));
  await page.goto("/prelancio");
  await expect(page.getByRole("button",{name:"Rifiuta"})).toBeVisible();
  await page.locator("#launch-email").focus();
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {get: () => { throw new Error("disabled"); }});
  });
  await page.reload();
  await page.locator("#launch-email").focus();
  await expect(page.getByRole("complementary")).toHaveCount(0);
  expect(events).toHaveLength(0);
});

test("no banner when counters are disabled, policy reachable by keyboard", async ({page}) => {
  const {events} = await watch(page, false);
  await page.goto("/prelancio");
  await expect(page.getByRole("button", {name:"Ricevi il link"})).toBeEnabled();
  await expect(page.getByRole("complementary")).toHaveCount(0);
  const link = page.locator("footer").getByRole("link", {name:"Cookie e preferenze"});
  await link.focus();
  await link.press("Enter");
  await expect(page.getByRole("heading", {name:"Cookie e preferenze"})).toBeVisible();
  for (const name of ["socra_session","socra_invitation","socra_prelaunch_receipt"]) {
    await expect(page.getByText(name, {exact:true})).toBeVisible();
  }
  await expect(page.getByRole("main")).not.toContainText(/socra_monitoring|verifica aggiuntiva per il monitoraggio/i);
  await expect(page.locator("#preferenze")).toContainText("senza il testo digitato");
  expect(events).toEqual([]);
});
