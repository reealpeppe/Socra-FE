# Esperienza pubblica, privacy e prestazioni

Candidata locale del 12/12/2026 su `local/privacy-web-20261212`, basi FE `7714cac` e BE `111a075`. Il rapporto descrive le misure locali precedenti al rilascio. Dettagli sul controllo del dominio pubblico, limiti dell’edge e verifiche legali nel rapporto omonimo di Socra-BE. Regole nelle wiki 06, 07, 11 e 14 della stessa candidata.

## Versione approvata il 18 dicembre

La frase approvata è «Usiamo cookie tecnici e, con il tuo consenso, raccogliamo statistiche per migliorare il sito.» Il link «Cookie Policy» apre le preferenze. L’audit del 18/12 ha richiesto la correzione di semver indicata nella [baseline](../security-baseline.md). Verificati installazione pulita, audit completo e runtime a zero, 148 test di sicurezza, tipi e build. Nessuna modifica a provider o schema.

## Revisione del 13 dicembre

Il banner riassume la finalità delle statistiche. La pagina delle preferenze conserva i dettagli sugli eventi e mostra soltanto i tre cookie della community. Cookie del personale, permessi, contratti, componenti e collegamenti della wiki 13 restano invariati. Build, 12 test Playwright per la privacy e 148 test di sicurezza superati. Le misure e la revisione indipendente sotto si riferiscono alla versione del 12 dicembre.

## Metodo

Consultate le guide performance, font, preload, accessibilità, privacy e riduzione delle interruzioni mediante il CLI di [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance). Nessuna nuova libreria di analisi. Le pagine mantengono il font variabile con i 678 caratteri mappati e pesi 200–800 del sorgente OFL. Sorgente TTF 164700 byte, risorsa TTF trasferita compressa 68860 byte, WOFF2 53892 byte. La differenza sul trasferimento del font è del 21,7%.

Misure con build Next production e Chrome in locale, stesso backend SQLite dedicato in pre-lancio con interazioni abilitate e invii spenti. Eseguire `node scripts/measure-public.mjs` con `PLAYWRIGHT_PORT` e, per il confronto, `BASELINE_PORT` su due server di loopback. Home e registrazione, 1366×850 e 390×844, una visita di riscaldamento e cinque profili vuoti per combinazione. Ordine alternato. Mediane del numero di voci Navigation e Resource Timing e della somma di transferSize a 1,6 secondi dalla disponibilità del titolo o campo email. LCP osservato nella finestra, spostamenti di layout senza input sommati sulla finestra breve. Nessuna misura INP sul campo, nessuna stima dei tempi su rete mobile reale.

## Risultati

Mediane di cinque visite, dalla release alla candidata. Le richieste includono i precaricamenti. Una risorsa risparmiata al primo accesso può essere scaricata al clic successivo.

| Pagina e larghezza | Richieste | Byte trasferiti | LCP (ms) | Spostamenti (CLS) |
|---|---:|---:|---:|---:|
| Home 1366 | 38 → 24 | 415436 → 313073 (−24,6%) | 136 → 220 | 0,001 → 0,001 |
| Home 390 | 29 → 24 | 348097 → 313073 (−10,1%) | 92 → 132 | 0 → 0 |
| Registrazione 1366 | 47 → 22 | 443330 → 301659 (−32,0%) | 220 → 220 | 0,0423 → 0,001 |
| Registrazione 390 | 47 → 22 | 443330 → 301659 (−32,0%) | 348 → 492 | 0 → 0 |

Il risparmio di rete è ripetibile e il modulo desktop è più stabile al caricamento. Sulla rete locale la mediana del tempo di comparsa dell’elemento principale (LCP) è aumentata in tre casi e rimasta uguale in uno. Variazioni ampie anche all’interno della stessa versione. Per esempio, sulla registrazione a 390 px i tempi oscillano tra 324 e 1232 ms nella release e tra 212 e 1224 ms nella candidata. Dati grezzi locali in `output/playwright/public/metrics.json`. Non si può concludere che il sito sia sempre più veloce.

### Rete limitata in Chrome

Seconda serie indipendente a 390 px con `LIMITED_NETWORK=1` e lo stesso protocollo. Chrome simula 3 Mbit/s in ricezione, 1 Mbit/s in invio e 80 ms di latenza, senza rallentamento CPU. La finestra temporale fissa può escludere alcuni precaricamenti tardivi. Risultati locali in `output/playwright/public/limited.json`.

| Pagina | Richieste | Byte trasferiti | LCP (ms) | Spostamenti (CLS) |
|---|---:|---:|---:|---:|
| Home | 29 → 24 | 348097 → 313073 (−10,1%) | 564 → 564 | 0,0012 → 0,0012 |
| Registrazione | 43 → 22 | 402817 → 301659 (−25,1%) | 1488 → 1456 | 0,1047 → 0,0012 |

Gli elementi principali sono sempre il paragrafo della home e il titolo della registrazione. Lo spostamento del modulo si riduce in tutte e cinque le visite. Lo scarto di 32 ms nel caricamento del titolo è piccolo rispetto alla variabilità. Questa prova misura due pagine in laboratorio. Per valutare la velocità percepita in produzione restano da verificare dispositivi reali, rete e navigazione dopo il primo clic.

## Verifiche

- Chrome e API locali su dodici percorsi pubblici, senza token o inviti. Nessun dominio esterno, cookie, chiave di memoria, POST facoltativo, embed o errore CSP al primo caricamento. La prova non copre ogni browser o configurazione dell’edge.
- [Regressioni browser](../../tests/e2e/privacy.spec.ts) su rifiuto, chiusura, consenso, revoca in altra scheda, assenza di recupero del focus, preferenza scaduta, storage bloccato, funzione spenta, collegamenti da tastiera, domini e font. Casi simulati separati dalla prova con API FastAPI e origine edge sintetica del rapporto BE.
- 104 test Playwright desktop e mobile su privacy, contenuti pubblici, prestazioni, navigazione, sicurezza e pre-lancio. 98 superati in parallelo con la build di confronto. I sei rimanenti hanno esaurito i tempi di attesa, poi sono passati tutti in sequenza a build terminata con le stesse soglie e senza modifiche al codice. Log locali `final-e2e.log` e `retry.log` nella cartella della candidata.
- 148 test di sicurezza. Audit npm completo e runtime senza vulnerabilità note, nessuna deroga. Build e controllo tipi riusciti. ESLint senza errori, due avvisi preesistenti di navigazione piena in MonitoringMfa, fuori dai percorsi pubblici.
- Revisione visiva indipendente delle schermate locali a 1366 e 390 px, con controllo aggiuntivo a 320 px. Nessun impedimento nei percorsi esaminati. Il banner del modulo è in fondo, fuori dai campi. Su schermi molto piccoli anche l’avviso della home resta nel flusso. Testo affinato per esplicitare l’esclusione del testo digitato e l’effetto della revoca. Le immagini e il giudizio specifico sono in `output/playwright/review` nella copia locale. La verifica riguarda i flussi pubblici, separata dal gate autenticato della community.
