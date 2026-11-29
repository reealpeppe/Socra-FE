export const monitoringOverviewHTML = `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>Monitoraggio Socra</title>
  <link rel="icon" href="/monitoring/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/monitoring/overview.css">
  <script src="/monitoring/overview.js" defer></script>
</head>
<body>
  <a class="skip-link" href="#report">Vai ai dati</a>
  <header class="top">
    <div class="frame top-inner">
      <a class="brand" href="/admin/monitoraggio" aria-label="Socra, monitoraggio">socra<span>.</span></a>
      <span class="product">Monitoraggio</span>
      <button type="button" id="lock">Blocca</button>
    </div>
  </header>
  <div class="nav-shell">
    <nav class="frame tabs" aria-label="Sezioni di Monitoraggio">
      <a href="?tab=prelancio" data-tab="prelancio" aria-current="page">Prelancio</a>
      <a href="?tab=navigazione" data-tab="navigazione">Navigazione</a>
      <a href="?tab=registrazioni" data-tab="registrazioni">Registrazioni</a>
    </nav>
  </div>
  <main class="frame">
    <header class="heading">
      <div><h1 id="title">Prelancio</h1><p id="period"></p></div>
      <div class="controls">
        <select id="range" aria-label="Periodo">
          <option value="7">Ultimi 7 giorni</option>
          <option value="30">Ultimi 30 giorni</option>
          <option value="custom">Personalizzato</option>
        </select>
        <button type="button" id="refresh">Aggiorna</button>
      </div>
    </header>
    <form id="custom-dates" class="custom-dates" aria-label="Periodo personalizzato" hidden>
      <div class="date-fields">
        <label>Dal <input id="start" type="date" required></label>
        <label>Al <input id="end" type="date" required></label>
        <button type="submit">Applica</button>
      </div>
      <p id="range-error" role="alert" hidden></p>
    </form>
    <p id="status" role="status" hidden></p>
    <section id="report" tabindex="-1" aria-label="Dati di monitoraggio" aria-busy="true">
      <p class="loading">Caricamento dei dati…</p>
    </section>
    <footer>
      <a id="export" hidden>Scarica CSV giornaliero</a>
      <a href="?view=overview">Metriche della community</a>
    </footer>
  </main>
</body>
</html>`;
