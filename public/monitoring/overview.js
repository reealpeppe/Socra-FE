(function overview() {
  "use strict";

  const $ = id => document.getElementById(id);
  const tabs = { prelancio: "Prelancio", navigazione: "Navigazione", registrazioni: "Registrazioni" };
  const tabsLinks = Array.from(document.querySelectorAll("[data-tab]"));
  const pages = { home: "Home", prelaunch: "Prelancio", register: "Registrazione" };
  const signals = { home_cta: "Clic sul pulsante in home", email_visible: "Campo email visto", email_focused: "Campo email selezionato" };
  const profileSteps = { details: "Dati personali", intent: "Scelta del ruolo", experience: "Esperienza", goal: "Obiettivo", email: "Conferma email" };
  const roles = { learn: "Apprendista", teach: "Mentor", both: "Entrambi", undecided: "Da scegliere" };
  const numbers = new Intl.NumberFormat("it-IT");
  const percent = new Intl.NumberFormat("it-IT", { style: "percent", maximumFractionDigits: 1 });
  const dateFormat = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", timeZone: "UTC" });
  const longDateFormat = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const regions = new Intl.DisplayNames(["it"], { type: "region" });
  const prelaunchSeries = [
    { field: "emails_left", label: "Email lasciate", short: "Email", color: "bar-email" },
    { field: "registrations", label: "Nuovi account", short: "Account", color: "bar-account" },
  ];
  const landingSeries = [{ field: "landings", label: "Atterraggi", short: "Atterraggi", color: "bar-account" }];
  const value = count => count == null ? "N/D" : numbers.format(count);
  const date = day => dateFormat.format(new Date(`${day}T12:00:00Z`));
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  let currentRequest;
  let currentParams;
  let countryRequest;
  let countries;
  let expiryTimer;
  let report;
  let activeTab;
  let selection;
  let locked = false;

  function count(days, field) {
    const observed = days.map(day => day[field]).filter(total => total != null);
    return observed.length ? observed.reduce((sum, total) => sum + total, 0) : null;
  }

  function metric(label, total, note) {
    return `<div class="metric"><dt>${label}</dt><dd>${value(total)}<span class="metric-note">${note}</span></dd></div>`;
  }

  function panel(title, note, content, wide = false) {
    return `<section class="panel${wide ? " panel-wide" : ""}"><header><h2>${title}</h2>${note ? `<p>${note}</p>` : ""}</header>${content}</section>`;
  }

  function bars(rows, scale) {
    return `<ul class="rows">${rows.map(({ label, count }) =>
      `<li><span>${escape(label)}</span><strong>${value(count)}</strong>${count == null ? "" :
        `<meter min="0" max="${Math.max(scale, 1)}" value="${count}" aria-hidden="true"></meter>`}</li>`).join("")}</ul>`;
  }

  function labeledCounts(labels, counts) {
    return Object.entries(labels).map(([key, label]) => ({ label, count: counts[key] }));
  }

  function conversion(funnel) {
    if (!funnel?.emails_left) {
      return `<p class="support">${funnel ? "Nessuna email lasciata nel periodo." : "Nessun dato di prelancio nel periodo."}</p>`;
    }
    const { emails_left: emails, registered_from_email: accounts } = funnel;
    return `<div class="conversion">
      <strong>${percent.format(accounts / emails)}</strong>
      <p>${value(accounts)} account su ${value(emails)} email lasciate</p>
      <meter min="0" max="${emails}" value="${accounts}" aria-label="Email con account collegato"></meter>
      <p class="support">${value(emails - accounts)} senza account collegato</p>
    </div>`;
  }

  function remainingProfiles(funnel) {
    if (!funnel) return '<p class="support">Nessun dato di prelancio nel periodo.</p>';
    const incomplete = labeledCounts(profileSteps, funnel.profiles).filter(row => row.count > 0);
    incomplete.sort((a, b) => b.count - a.count);
    if (incomplete.length) {
      const total = incomplete.reduce((sum, row) => sum + row.count, 0);
      return `<p class="remaining-total">${value(total)} da completare</p>` + bars(incomplete, Math.max(...incomplete.map(row => row.count)));
    }
    return `<p class="support">${funnel.profiles.ready ? "Tutti i profili attivi del periodo sono pronti." : "Nessun nuovo profilo attivo nel periodo."}</p>`;
  }

  function trend(days, series, empty) {
    if (!days.some(day => series.some(item => day[item.field] != null))) return `<p class="support">${empty}</p>`;
    const top = Math.max(1, ...days.flatMap(day => series.map(item => day[item.field] ?? 0)));
    const column = (number, css) => `<i class="${css}" style="height:${(number ?? 0) / top * 100}%"></i>`;
    const interval = Math.ceil(days.length / 7);
    const wide = days.length > 31;
    const plot = days.map((day, index) => `<div class="plot-day">
      <div class="bars" title="${date(day.date)} · ${series.map(item => `${item.label}: ${value(day[item.field])}`).join(" · ")}">${series.map(({ field, color }) => column(day[field], color)).join("")}</div>
      ${index % interval === 0 || index === days.length - 1 ? `<time datetime="${day.date}">${Number(day.date.slice(-2))}</time>` : ""}
    </div>`).join("");
    return `<figure class="chart">
      <figcaption class="chart-key">${series.map(item => `<span><i class="${item.color}"></i>${item.label}</span>`).join("")}</figcaption>
      <div class="plot"><div class="axis" aria-hidden="true"><span>${value(top)}</span><span>0</span></div>
        <div class="plot-scroll"${wide ? ' tabindex="0" role="region" aria-label="Grafico scorrevole per giorno"' : ""}>
          <div class="plot-days${days.length > 14 ? " plot-dense" : ""}" aria-hidden="true"${wide ? ` style="--chart-width:${days.length * 16}px"` : ""}>${plot}</div>
        </div>
      </div>
    </figure>
    <details><summary>Dati per giorno</summary>
      <table class="chart-table"><thead><tr><th scope="col">Giorno</th>${series.map(item => `<th scope="col">${item.short}</th>`).join("")}</tr></thead><tbody>
        ${days.map(day => `<tr><th scope="row">${date(day.date)}</th>${series.map(item => `<td>${value(day[item.field])}</td>`).join("")}</tr>`).join("")}
      </tbody></table>
    </details>`;
  }

  function landingCoverage({ status, from, through }, days) {
    if (status === "ok" && (from !== days[0].date || through !== days.at(-1).date)) {
      return `Cloudflare copre dal ${date(from)} al ${date(through)} per il periodo selezionato.`;
    }
    return {
      unconfigured: "Cloudflare Analytics da collegare.",
      outside_window: "Gli atterraggi Cloudflare sono disponibili per gli ultimi 30 giorni.",
      unavailable: "Cloudflare Analytics è temporaneamente indisponibile.",
    }[status] || "";
  }

  function countryContent(result, days) {
    if (result === undefined) return '<p class="support" role="status">Caricamento dei Paesi…</p>';
    const coverage = landingCoverage(result, days);
    if (result.status !== "ok") return `<p class="support">${coverage || "Provenienza non disponibile."}</p>`;
    const other = result.rows.filter(row => row.country && row.country !== "IT" && row.visits > 0);
    const italy = result.rows.find(row => row.country === "IT")?.visits ?? 0;
    const abroad = other.reduce((sum, row) => sum + row.visits, 0);
    const unknown = result.rows.find(row => row.country === null)?.visits ?? 0;
    const groups = [["Italia", italy], ["Estero", abroad], ["Non determinato", unknown]];
    const top = other.slice(0, 5).map(row => ({ label: regions.of(row.country), count: row.visits }));
    const remaining = other.slice(5).reduce((sum, row) => sum + row.visits, 0);
    if (remaining) top.push({ label: "Altri Paesi", count: remaining });
    return `<dl class="roles country-roles">${groups.map(([label, total]) => `<div><dt>${label}</dt><dd>${value(total)}</dd></div>`).join("")}</dl>
      ${top.length ? `<div class="country-list"><h3>Principali Paesi esteri</h3>${bars(top, Math.max(...top.map(row => row.count)))}</div>` : ""}
      ${coverage ? `<p class="support">${coverage}</p>` : ""}`;
  }

  function prelaunch({ days, funnel, cloudflare }) {
    const landings = count(days, "home") == null ? null : Object.keys(pages).reduce((sum, key) => sum + count(days, key), 0);
    const coverage = landingCoverage(cloudflare, days);
    return `<dl class="metrics">
      ${metric("Atterraggi", landings, "Stima Cloudflare · 3 pagine")}
      ${metric("Email lasciate", funnel?.emails_left, "Indirizzi distinti")}
      ${metric("Nuovi account", count(days, "registrations"), "Creati nel periodo")}
      ${metric("Profili pronti", funnel?.profiles.ready, "Completati e verificati")}
    </dl>
    ${coverage ? `<p class="support">${coverage}</p>` : ""}
    <div class="columns">
      ${panel("Dall’email all’account", "Email lasciate nel periodo, anche se l’account è stato creato dopo.", conversion(funnel))}
      ${panel("Dove si fermano i profili", "Prossimo passaggio dei nuovi account attivi nel periodo.", remainingProfiles(funnel))}
    </div>
    ${panel("Andamento giornaliero", "", trend(days, prelaunchSeries, "Nessun dato di prelancio nel periodo."), true)}`;
  }

  function navigation({ days, cloudflare }) {
    const landings = labeledCounts(pages, Object.fromEntries(Object.keys(pages).map(key => [key, count(days, key)])));
    const interactions = labeledCounts(signals, Object.fromEntries(Object.keys(signals).map(key => [key, count(days, key)])));
    const targetDays = days.filter(day => day.home_cta != null).length;
    const coverage = landingCoverage(cloudflare, days);
    const landingDays = days.filter(day => day.home != null).map(day => ({ date: day.date, landings: day.home + day.prelaunch + day.register }));
    return `<div class="columns">
      ${panel("Pagine di ingresso", "Atterraggi stimati da Cloudflare. Una persona può tornare più volte.",
        bars(landings, Math.max(...landings.map(row => row.count ?? 0))) + (coverage ? `<p class="support">${coverage}</p>` : ""))}
      ${panel("Interazioni verso l’iscrizione", "Totali anonimi dei singoli eventi.",
        bars(interactions, Math.max(...interactions.map(row => row.count ?? 0))) +
        (targetDays < days.length ? `<p class="support">${targetDays ? `${targetDays} giorni con segnali registrati su ${days.length}.` : "Nessun segnale disponibile nel periodo."}</p>` : ""))}
    </div>
    ${panel("Atterraggi per giorno", "Totale delle tre pagine nei giorni coperti da Cloudflare.", trend(landingDays, landingSeries, "Nessun dato sugli atterraggi nel periodo."), true)}
    ${panel("Provenienza per Paese", "Stima Cloudflare basata sugli IP. Per riconoscere i bot servono segnali dedicati.",
      `<div id="country-content">${countryContent(countries, days)}</div>`, true)}`;
  }

  function registration({ funnel }) {
    if (!funnel) return '<p class="empty-report">Nessun dato di prelancio nel periodo.</p>';
    const byRole = labeledCounts(roles, funnel.roles).map(({ label, count }) =>
      `<div><dt>${label}</dt><dd>${value(count)}</dd></div>`).join("");
    const topics = rows => rows.length ? bars(rows, rows[0].count) : '<p class="support">Nessun ambito indicato nel periodo.</p>';
    return `${panel("Come vogliono partecipare", "Scelte attuali dei nuovi account attivi nel periodo.", `<dl class="roles">${byRole}</dl>`)}
    <div class="columns">
      ${panel("Ambiti da imparare", "Primo obiettivo attivo, incluso chi ha scelto entrambi i ruoli.", topics(funnel.learning_topics))}
      ${panel("Ambiti offerti dai mentor", "Ogni mentor conta una volta per ambito, anche con entrambi i ruoli.", topics(funnel.mentor_topics))}
    </div>`;
  }

  const views = { prelancio: prelaunch, navigazione: navigation, registrazioni: registration };

  function render() {
    $("title").textContent = tabs[activeTab];
    document.title = `${tabs[activeTab]} · Monitoraggio Socra`;
    for (const link of tabsLinks) {
      if (link.dataset.tab === activeTab) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
      link.href = `?${locationParams(link.dataset.tab)}`;
    }
    if (report) $("report").innerHTML = views[activeTab](report);
  }

  function showStatus(message = "") {
    $("status").hidden = !message;
    $("status").textContent = message;
  }

  function expire() {
    if (locked) return;
    locked = true;
    report = null;
    countries = undefined;
    currentRequest?.abort();
    clearTimeout(expiryTimer);
    $("report").replaceChildren();
    $("export").hidden = true;
    location.replace("/admin/monitoraggio/verifica");
  }

  async function loadCountries() {
    const request = currentRequest;
    if (locked || !request || request === countryRequest || activeTab !== "navigazione") return;
    countryRequest = request;
    try {
      const response = await fetch(`/api/monitoring/traffic/countries?${currentParams}`, { cache: "no-store", signal: request.signal });
      if (request !== currentRequest || locked) return;
      if (response.status === 401 || response.status === 403) return expire();
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (request !== currentRequest || locked) return;
      countries = result;
    } catch {
      if (request !== currentRequest || locked) return;
      countries = { status: "unavailable" };
    }
    if ($("country-content") && report) $("country-content").innerHTML = countryContent(countries, report.days);
  }

  function lastDays(length) {
    const today = new Date();
    const since = new Date(today);
    since.setUTCDate(since.getUTCDate() - length + 1);
    return { start: since.toISOString().slice(0, 10), end: today.toISOString().slice(0, 10) };
  }

  function period() {
    if (selection.range !== "custom") return lastDays(Number(selection.range));
    return { start: selection.start, end: selection.end };
  }

  async function load() {
    if (locked) return;
    currentRequest?.abort();
    const controller = currentRequest = new AbortController();
    const { start, end } = period();
    const params = currentParams = new URLSearchParams({ start, end });
    const dateLabel = selection.range === "custom" ? day => longDateFormat.format(new Date(`${day}T12:00:00Z`)) : date;
    $("period").textContent = `${dateLabel(start)} – ${dateLabel(end)} · ${end === lastDays(1).end ? "oggi parziale (UTC)" : "UTC"}`;
    $("report").innerHTML = '<p class="loading">Caricamento dei dati…</p>';
    $("report").setAttribute("aria-busy", "true");
    $("export").hidden = true;
    $("refresh").disabled = true;
    report = null;
    countries = undefined;
    showStatus();
    void loadCountries();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(`/api/monitoring/traffic?${params}`, { cache: "no-store", signal: controller.signal });
      if (controller !== currentRequest || locked) return;
      if (response.status === 401 || response.status === 403) return expire();
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (controller !== currentRequest || locked) return;
      if (!Object.hasOwn(result, "funnel")) throw new Error();
      const remaining = Date.parse(result.grant_expires_at) - Date.now();
      if (!Number.isFinite(remaining) || remaining <= 0) return expire();
      clearTimeout(expiryTimer);
      expiryTimer = setTimeout(expire, remaining);
      report = result;
      render();
      $("export").href = `/api/monitoring/traffic.csv?${params}`;
      $("export").hidden = false;
    } catch {
      if (controller !== currentRequest || locked) return;
      showStatus("Dati non disponibili. Usa Aggiorna per riprovare.");
      $("report").replaceChildren();
    } finally {
      clearTimeout(timeout);
      if (controller === currentRequest && !locked) {
        $("report").setAttribute("aria-busy", "false");
        $("refresh").disabled = false;
      }
    }
  }

  function validDates(start, end) {
    const stamp = day => {
      if (!day || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(day) || day.startsWith("0000")) return NaN;
      const parsed = new Date(`${day}T00:00:00Z`);
      return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === day ? +parsed : NaN;
    };
    const distance = stamp(end) - stamp(start);
    return distance >= 0 && distance < 366 * 86400000 && end <= lastDays(1).end;
  }

  function dateControls(visible) {
    $("custom-dates").hidden = !visible;
    $("range-error").hidden = true;
    if (!visible) return;
    const { start, end } = period();
    $("start").value = start;
    $("end").value = end;
    $("start").max = $("end").max = lastDays(1).end;
  }

  function readLocation(params) {
    const tab = params.get("tab");
    activeTab = Object.hasOwn(tabs, tab) ? tab : "prelancio";
    const range = params.get("range");
    const start = params.get("start");
    const end = params.get("end");
    selection = range === "custom" && validDates(start, end) ? { range, start, end } : { range: range === "30" ? "30" : "7" };
    $("range").value = selection.range;
    dateControls(selection.range === "custom");
  }

  function locationParams(tab = activeTab) {
    return new URLSearchParams({ tab, ...selection });
  }

  function updateLocation() {
    const search = `?${locationParams()}`;
    if (location.search !== search) history.pushState(null, "", search);
  }

  for (const link of tabsLinks) {
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (link.dataset.tab !== activeTab) {
        activeTab = link.dataset.tab;
        updateLocation();
        render();
        void loadCountries();
      }
    });
  }

  $("range").addEventListener("change", () => {
    const range = $("range").value;
    dateControls(range === "custom");
    if (range === "custom" || range === selection.range) return;
    selection = { range };
    updateLocation();
    render();
    void load();
  });
  $("custom-dates").addEventListener("submit", event => {
    event.preventDefault();
    const start = $("start").value;
    const end = $("end").value;
    if (!validDates(start, end)) {
      $("range-error").hidden = false;
      $("range-error").textContent = "Scegli date valide in ordine, fino a oggi e per un massimo di 366 giorni.";
      return;
    }
    $("range-error").hidden = true;
    selection = { range: "custom", start, end };
    updateLocation();
    render();
    void load();
  });
  $("refresh").addEventListener("click", load);
  $("lock").addEventListener("click", async () => {
    $("lock").disabled = true;
    try {
      const response = await fetch("/api/monitoring/lock", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(12000),
      });
      if (response.ok || response.status === 401 || response.status === 403) expire();
      else throw new Error();
    } catch {
      $("lock").disabled = false;
      showStatus("Blocco non riuscito. Riprova.");
    }
  });
  addEventListener("popstate", () => {
    const previous = locationParams("");
    readLocation(new URLSearchParams(location.search));
    render();
    if (String(previous) !== String(locationParams(""))) void load();
    else void loadCountries();
  });
  addEventListener("storage", event => { if (event.key === "socra-session-change") expire(); });
  addEventListener("pageshow", event => { if (event.persisted) expire(); });
  readLocation(new URLSearchParams(location.search));
  render();
  void load();
})();
