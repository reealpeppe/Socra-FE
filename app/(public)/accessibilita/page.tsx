import type { Metadata } from "next";
import styles from "../privacy/legal.module.css";

export const metadata: Metadata = {
  title: "Accessibilità",
  description: "Come navigare su Socra da tastiera, segnalare una barriera o chiedere un contenuto in un formato accessibile.",
};

export default function AccessibilityPage() {
  return (
    <main className={styles.main} id="main-content" tabIndex={-1}>
      <header className={`${styles.hero} ${styles.cookieHero}`}>
        <div className={styles.heroInner}>
          <p className={styles.eyebrow}>Aiuto</p>
          <h1>Accessibilità</h1>
          <p className={styles.lead}>
            Se trovi un ostacolo su Socra, puoi segnalarlo anche senza un account.
            Puoi anche chiedere aiuto per completare un’operazione o leggere un contenuto in un altro formato.
          </p>
        </div>
      </header>
      <div className={`${styles.content} ${styles.cookieContent}`}>
        <section className={styles.section}>
          <h2>Segnala una difficoltà</h2>
          <p>
            Scrivi a <a href="mailto:info@socra.it?subject=Accessibilit%C3%A0">info@socra.it</a>.
            Indica il titolo della pagina, cosa volevi fare e dove hai incontrato il problema.
            Se ti è utile, specifica il dispositivo o la tecnologia assistiva che usi e quale formato preferisci.
          </p>
          <p>Evita di inviare password, codici, link personali o informazioni finanziarie.</p>
        </section>
        <section className={styles.section}>
          <h2>Naviga con la tastiera</h2>
          <ul>
            <li>Premi Tab a inizio pagina e poi Invio su «Vai al contenuto principale» per saltare la navigazione.</li>
            <li>Usa Tab per avanzare e Maiusc + Tab per tornare indietro. Con Esc puoi chiudere il menu mobile.</li>
            <li>Nelle domande frequenti, usa le frecce destra e sinistra per cambiare categoria. Premi Tab per raggiungere la prima domanda e Invio per aprirla.</li>
          </ul>
          <p>Puoi ingrandire la pagina con lo zoom del browser e ridurre le animazioni nelle impostazioni del dispositivo.</p>
        </section>
        <section className={styles.section}>
          <h2>Cosa abbiamo verificato</h2>
          <p>
            Il nostro obiettivo è il livello AA delle linee guida internazionali WCAG 2.2.
            Abbiamo controllato pagine pubbliche, iscrizione e alcune aree della community, tra cui il portafoglio e la ricerca di persone.
          </p>
          <p>
            I controlli coprono solo una parte delle operazioni disponibili. Restano da completare le prove
            con lettori di schermo e altri strumenti di assistenza. La conformità dell’intero sito non è stata accertata.
          </p>
          <p>Ultimo aggiornamento del <time dateTime="2026-12-19">19 dicembre 2026</time>.</p>
        </section>
      </div>
    </main>
  );
}
