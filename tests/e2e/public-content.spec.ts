import { expect, test } from "@playwright/test";

test("homepage presents the community without release jargon or fabricated metrics", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /Se lo sai insegnalo.*se non lo sai imparalo/i })).toBeVisible();
  await expect(page.getByText("02 — Incontra le persone giuste").first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/10\.000|2\.500|18\.547|4\.8\/5|78%|92%/);
  await expect(page.locator("body")).not.toContainText(/\bMVP\b|private beta|soglia consigliata/i);
  await expect(page.getByRole("link", { name: /Guarda il video/i })).toHaveCount(0);
});

test("levels and community keep internal product mechanics out of the user experience", async ({ page }) => {
  await page.goto("/livelli");

  await expect(page).toHaveURL(/\/come-funziona$/);
  await expect(page.locator("body")).not.toContainText(/\bL[0-5]\b/);
  await expect(page.locator("body")).not.toContainText(
    /soglie? di progressione|L0\s*→\s*L1|reputazione\s*≥|verifica admin|approvazione admin|\bMVP\b|private beta/i,
  );

  await page.goto("/community");
  await expect(page.getByRole("heading", { name: /La community nasce dallo scambio/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Una community utile, non rumorosa/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Oggi impari. Domani condividi/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Poche regole, per crescere insieme/i })).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/\bMVP\b|private beta|presto disponibile/i);
});

test("safety and FAQ do not promise recordings, instant moderation, chat or an SLA", async ({ page }) => {
  await page.goto("/sicurezza");

  await expect(page.getByText("Le tue conversazioni restano vostre")).toBeVisible();
  await expect(page.getByText(/oggi non acquisisce trascrizioni/i).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Le decisioni importanti non sono automatiche" })).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/senza consenso esplicito|rimossi immediatamente|sempre disponibile/i);

  await page.goto("/faq");
  await expect(page.getByText(/non hanno tempi di risposta garantiti/i)).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/\bMVP\b|private beta|parametri provvisori|almeno tre persone/i);
  await expect(page.locator("body")).not.toContainText(/risposta entro 24 ore|risposta in pochi minuti|avvia chat/i);
});

test("public navigation remains complete and keyboard dismissible on mobile", async ({ page }, testInfo) => {
  await page.route("**/api/backend/auth/me", route => route.fulfill({ status: 401, json: { detail: "Non autenticato" } }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/community");

  const headerLogin = page.getByRole("navigation", { name: "Navigazione pubblica" }).getByRole("link", { name: "Accedi", exact: true });
  await expect(headerLogin).toBeVisible();
  await expect(headerLogin).toHaveAttribute("href", "/login");
  await headerLogin.focus();
  await expect(headerLogin).toBeFocused();
  await page.screenshot({ path: testInfo.outputPath("public-mobile-390.png") });

  const toggle = page.getByRole("button", { name: "Apri menu" });
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.getByRole("link", { name: "Accedi al tuo account" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sicurezza", exact: true }).last()).toBeVisible();
  await expect(page.locator('a[href="/community"][aria-current="page"]').last()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("link", { name: "Accedi al tuo account" })).toHaveCount(0);
  await expect(toggle).toBeFocused();
  await page.setViewportSize({ width: 320, height: 700 });
  await expect(headerLogin).toBeVisible();
  const widths = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
  expect(widths.scroll).toBeLessThanOrEqual(widths.client);
  await toggle.click();
  await expect(page.getByRole("link", { name: "Inizia ora", exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("public-mobile-320.png") });
});

test("terms and privacy are public, linked and transparent about pending validation", async ({ page }) => {
  await page.goto("/termini");
  await expect(page.getByRole("heading", { name: /Un patto chiaro tra persone/i })).toBeVisible();
  await expect(page.getByText(/Documento in validazione/i)).toBeVisible();
  await expect(page.getByRole("link", { name: "Privacy", exact: true }).last()).toHaveAttribute("href", "/privacy");

  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: /Privacy, senza zone d’ombra/i })).toBeVisible();
  await expect(page.getByText(/La trascrizione non è attiva/i)).toBeVisible();
  await expect(page.getByRole("link", { name: "Termini", exact: true }).last()).toHaveAttribute("href", "/termini");
});

test("privacy explains optional profile data consented contacts and conditional operational email", async ({ page }) => {
  await page.goto("/privacy");
  const main = page.getByRole("main");
  await expect(main.getByRole('heading',{name:'Titolare del trattamento e contatti'})).toBeVisible();
  await expect(main.getByRole('heading',{name:'Ingresso durante il pre-lancio'})).toBeVisible();
  await expect(main).toContainText(/seconda casella.*facoltativa e revocabile/i);
  await expect(main.getByRole("heading", { name: "Condivisione dei contatti nel percorso" })).toBeVisible();
  await expect(main).toContainText(/presentazione breve.*foto facoltativa/i);
  await expect(main).toContainText(/nome e cognome privati, username pubblico/i);
  await expect(main).toContainText(/saltare la sezione o salvare anche una sola risposta/i);
  await expect(main).toContainText(/non entrano nei suggerimenti di incontro/i);
  await expect(main).toContainText(/commento che l’apprendista sceglie di rendere pubblico/i);
  await expect(main).toContainText(/Cloudflare e Railway/i);
  await expect(main).toContainText(/nome e cognome.*soltanto nel tuo account.*non vengono condivisi/i);
  await expect(main).toContainText(/email non è pubblica/i);
  await expect(main).toContainText(/entrambe le persone.*condivisione/i);
  await expect(main.getByRole("heading", { name: "Email operative e fornitori" })).toBeVisible();
  await expect(main).toContainText(/Resend/);
  await expect(main).toContainText(/Scaleway Transactional Email come servizio di riserva/);
  await expect(main).toContainText(/quando l’invio è attivo/i);
  await expect(main).toContainText(/verifica.*recupero.*accettazione/i);
  await expect(main).toContainText(/non.*marketing/i);
});

test("terms explain explicit email sharing without promising an always available Meet integration", async ({ page }) => {
  await page.goto("/termini");
  const main = page.getByRole("main");
  await expect(main.getByText("Documento in validazione")).toBeVisible();
  await expect(main).toContainText(/entrambe le persone.*condivisione.*email/i);
  await expect(main).toContainText(/quando Google Meet è disponibile/i);
  await expect(main).not.toContainText("La prima sessione usa una stanza Google Meet collegata al percorso.");
  await expect(main.getByRole("link", { name: "Leggi la Privacy" })).toHaveAttribute("href", "/privacy");
});

test("FAQ category is reflected in the URL and answers expose their open state", async ({ page }) => {
  await page.goto("/faq");
  await page.getByRole("tab", { name: "Crediti" }).click();
  await expect(page).toHaveURL(/categoria=crediti/);
  await expect(page.getByRole("tab", { name: "Crediti" })).toHaveAttribute("aria-selected", "true");

  const question = page.getByText("I crediti Socra si possono acquistare?");
  await question.click();
  await expect(question.locator("xpath=ancestor::details")).toHaveAttribute("open", "");
  const timing = page.getByText("Quando vengono spostati i crediti?");
  await timing.click();
  await expect(timing.locator("xpath=ancestor::details")).toContainText(/dopo.*feedback di entrambi.*apprendista.*mentor/i);
});

test("public pages contain no placeholder hash links or unsupported population claims", async ({ page }) => {
  for (const path of ["/", "/come-funziona", "/community", "/livelli", "/sicurezza", "/faq", "/termini", "/privacy"]) {
    await page.goto(path);
    // Dynamic rendering can deliver this legacy redirect in the streamed HTML.
    if (path === "/livelli") {
      await page.waitForURL('**/come-funziona', { waitUntil: 'load' });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/oltre 10\.000|18\.547 percorsi/i);
    const viewport = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(viewport.scrollWidth).toBeLessThanOrEqual(viewport.clientWidth);
  }
});
