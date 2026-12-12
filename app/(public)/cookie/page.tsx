import type { Metadata } from "next";
import Link from "next/link";
import { PrivacyIdentity } from "@/components/PrivacyIdentity";
import { StatisticsChoice } from "@/components/StatisticsChoice";
import styles from "../privacy/legal.module.css";

export const metadata: Metadata = {
  title: "Cookie e preferenze",
  description: "Come Socra usa i cookie tecnici e la memoria del browser. Scegli se contribuire alle statistiche del pre-lancio.",
};

const cookies = [
  ["socra_session", "Mantiene l’accesso dopo il login o la registrazione. Di norma dura un’ora e termina al logout. Il limite è di 8 ore."],
  ["socra_prelaunch_receipt", "Ti permette di proseguire una nuova prenotazione nello stesso browser. Dura fino a 48 ore e viene eliminato quando completi la registrazione."],
  ["socra_invitation", "Conserva la prova di un invito personale mentre accedi o ti registri. Scade insieme all’invito, entro 7 giorni. Puoi anche abbandonare l’invito."],
  ["socra_monitoring", "Solo per il personale autorizzato, ricorda la verifica aggiuntiva per il monitoraggio. Dura al massimo 8 ore ed entro la sessione."],
];

export default function CookiePage() {
  return (
    <main className={styles.main} id="main-content" tabIndex={-1}>
      <header className={`${styles.hero} ${styles.cookieHero}`}>
        <div className={styles.heroInner}>
          <p className={styles.eyebrow}>Privacy del browser</p>
          <h1>Cookie e preferenze</h1>
          <p className={styles.lead}>
            Socra usa cookie tecnici per le funzioni che richiedi. Puoi rifiutare le statistiche
            facoltative e continuare a usare il sito. Non usiamo cookie pubblicitari.
          </p>
        </div>
      </header>
      <div className={`${styles.content} ${styles.cookieContent}`}>
        <section className={styles.section} id="preferenze">
          <h2>Statistiche facoltative</h2>
          <p>Per migliorare l’iscrizione durante il pre-lancio, possiamo contare i clic sui pulsanti
            di registrazione della home e le volte in cui il campo email viene visto o selezionato.</p>
          <StatisticsChoice />
          <p>Se accetti, Socra riceve solo il tipo di evento, senza il testo
            digitato, cookie o indirizzo della pagina di provenienza. Conserviamo totali per giorno
            e tipo di evento, senza un profilo del visitatore.
          </p>
          <p>
            Puoi cambiare idea qui in qualsiasi momento. La revoca interrompe l’invio di eventi statistici.
            I conteggi già aggregati non permettono di risalire al tuo contributo.
            Questa preferenza è indipendente dagli aggiornamenti via email.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Cookie tecnici di Socra</h2>
          <p>
            Li impostiamo quando usi la funzione corrispondente. Sul sito pubblico viaggiano solo
            su connessioni protette e il codice della pagina non può leggerli.
          </p>
          <dl className={styles.cookies}>
            {cookies.map(([name, description]) => (
              <div key={name}><dt><code>{name}</code></dt><dd>{description}</dd></div>
            ))}
          </dl>
        </section>

        <section className={styles.section}>
          <h2>Altri dati nel browser</h2>
          <p>
            Nella memoria della scheda (sessionStorage) possiamo salvare il riferimento di un invito
            di pre-lancio, bozze del questionario e avvisi già visti. Questi dati di norma si cancellano
            alla chiusura della scheda. Il riferimento viene rimosso anche alla prenotazione o alla rinuncia.
          </p>
          <p>
            Nella memoria locale (localStorage) il valore <code>socra-session-change</code> cambia
            quando cambia la sessione, per evitare che un’altra scheda mostri ancora i dati dell’account
            precedente. Resta fino alla sostituzione o alla cancellazione dei dati del sito.
          </p>
          <p>
            Quando scegli, <code>socra:statistics:v1</code> memorizza la risposta e il giorno, senza
            identificativi. Vale per 185 giorni in questo browser sullo stesso dominio. Chiudere il
            banner equivale a rifiutare. Senza una scelta valida le statistiche facoltative restano spente.
          </p>
          <p>
            Puoi eliminare o bloccare i dati di Socra nelle impostazioni del browser. Potresti
            dover accedere di nuovo e perdere bozze, preferenze o la possibilità di riprendere una prenotazione.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Servizi esterni e traffico di rete</h2>
          <p>
            Il carattere Manrope viene scaricato dal dominio di Socra. Le pagine non incorporano mappe
            o lettori video. I link esterni, compresi quelli per gli incontri, aprono il servizio
            di destinazione quando li selezioni.
          </p>
          <p>
            Anche con le statistiche facoltative spente, Cloudflare gestisce e protegge il traffico.
            Socra consulta conteggi aggregati degli arrivi, anche per Paese. In caso di problemi di
            connessione, i browser compatibili possono inviare a Cloudflare un{" "}
            <a href="https://developers.cloudflare.com/network-error-logging/" rel="noreferrer">rapporto tecnico di rete</a>.
            Queste funzioni sono distinte dai contatori del modulo.
          </p>
        </section>
        <section className={styles.section}>
          <h2>Titolare e diritti</h2>
          <PrivacyIdentity />
          <p>
            Leggi l’<Link href="/privacy" prefetch={false}>informativa privacy</Link> e
            l’<Link href="/prelancio/privacy" prefetch={false}>informativa del pre-lancio</Link> per
            finalità, basi giuridiche, fornitori, trasferimenti e diritti.
          </p>
        </section>
      </div>
    </main>
  );
}
