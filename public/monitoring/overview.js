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
  const value = count => count == null ? "N/D" : numbers.format(count);
  const date = day => dateFormat.format(new Date(`${day}T12:00:00Z`));
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  let currentRequest;
  let expiryTimer;
  let report;
  let activeTab;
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

  function trend(days) {
    if (!days.some(day => day.emails_left != null)) return '<p class="support">Nessun dato di prelancio nel periodo.</p>';
    const top = Math.max(1, ...days.flatMap(day => [day.emails_left ?? 0, day.registrations ?? 0]));
    const column = (number, css) => `<i class="${css}" style="height:${(number ?? 0) / top * 100}%"></i>`;
    const interval = days.length <= 7 ? 1 : 6;
    const plot = days.map((day, index) => `<div class="plot-day">
      <div class="bars" title="${date(day.date)} · ${value(day.emails_left)} email · ${value(day.registrations)} account">${column(day.emails_left, "bar-email")}${column(day.registrations, "bar-account")}</div>
      ${index % interval === 0 || index === days.length - 1 ? `<time datetime="${day.date}">${Number(day.date.slice(-2))}</time>` : ""}
    </div>`).join("");
    return `<figure class="chart">
      <figcaption class="chart-key"><span><i class="bar-email"></i>Email lasciate</span><span><i class="bar-account"></i>Nuovi account</span></figcaption>
      <div class="plot" aria-hidden="true"><div class="axis"><span>${value(top)}</span><span>0</span></div><div class="plot-days">${plot}</div></div>
    </figure>
    <details><summary>Dati per giorno</summary>
      <table class="chart-table"><thead><tr><th scope="col">Giorno</th><th scope="col">Email</th><th scope="col">Account</th></tr></thead><tbody>
        ${days.map(day => `<tr><th scope="row">${date(day.date)}</th><td>${value(day.emails_left)}</td><td>${value(day.registrations)}</td></tr>`).join("")}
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
    ${panel("Andamento giornaliero", "", trend(days), true)}`;
  }

  function navigation({ days, cloudflare }) {
    const landings = labeledCounts(pages, Object.fromEntries(Object.keys(pages).map(key => [key, count(days, key)])));
    const interactions = labeledCounts(signals, Object.fromEntries(Object.keys(signals).map(key => [key, count(days, key)])));
    const targetDays = days.filter(day => day.home_cta != null).length;
    const coverage = landingCoverage(cloudflare, days);
    return `<div class="columns">
      ${panel("Pagine di ingresso", "Atterraggi stimati da Cloudflare. Una persona può tornare più volte.",
        bars(landings, Math.max(...landings.map(row => row.count ?? 0))) + (coverage ? `<p class="support">${coverage}</p>` : ""))}
      ${panel("Interazioni verso l’iscrizione", "Totali anonimi dei singoli eventi.",
        bars(interactions, Math.max(...interactions.map(row => row.count ?? 0))) +
        (targetDays < days.length ? `<p class="support">${targetDays ? `${targetDays} giorni con segnali registrati su ${days.length}.` : "Nessun segnale disponibile nel periodo."}</p>` : ""))}
    </div>`;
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
      link.href = `?tab=${link.dataset.tab}&range=${$("range").value}`;
    }
    if (report) $("report").innerHTML = views[activeTab](report);
  }

  function showStatus(message = "") {
    $("status").hidden = !message;
    $("status").textContent = message;
  }

  function expire() {
    locked = true;
    report = null;
    currentRequest?.abort();
    clearTimeout(expiryTimer);
    $("report").replaceChildren();
    $("export").hidden = true;
    location.replace("/admin/monitoraggio/verifica");
  }

  async function load() {
    if (locked) return;
    currentRequest?.abort();
    const controller = currentRequest = new AbortController();
    const today = new Date();
    const since = new Date(today);
    since.setUTCDate(since.getUTCDate() - Number($("range").value) + 1);
    const start = since.toISOString().slice(0, 10);
    const end = today.toISOString().slice(0, 10);
    const params = new URLSearchParams({ start, end });
    $("period").textContent = `${date(start)} – ${date(end)} · oggi parziale (UTC)`;
    $("report").innerHTML = '<p class="loading">Caricamento dei dati…</p>';
    $("report").setAttribute("aria-busy", "true");
    $("export").hidden = true;
    $("refresh").disabled = true;
    report = null;
    showStatus();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(`/api/monitoring/traffic?${params}`, { cache: "no-store", signal: controller.signal });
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

  function selectTab(params) {
    const tab = params.get("tab");
    activeTab = Object.hasOwn(tabs, tab) ? tab : "prelancio";
    $("range").value = params.get("range") === "30" ? "30" : "7";
  }

  function updateLocation() {
    history.pushState(null, "", `?tab=${activeTab}&range=${$("range").value}`);
  }

  for (const link of tabsLinks) {
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (link.dataset.tab !== activeTab) {
        activeTab = link.dataset.tab;
        updateLocation();
        render();
      }
    });
  }

  $("range").addEventListener("change", () => { updateLocation(); render(); void load(); });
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
    const range = $("range").value;
    selectTab(new URLSearchParams(location.search));
    render();
    if (range !== $("range").value) void load();
  });
  addEventListener("storage", event => { if (event.key === "socra-session-change") expire(); });
  addEventListener("pageshow", event => { if (event.persisted) expire(); });
  selectTab(new URLSearchParams(location.search));
  render();
  void load();
})();
