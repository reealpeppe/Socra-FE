import type { Metadata } from "next";
import Link from "next/link";
import publicStyles from "@/components/PublicLayout.module.css";
import styles from "./legal.module.css";
import {PrivacyIdentity} from '@/components/PrivacyIdentity';

export const metadata: Metadata = {
  title: "Privacy Socra — Come trattiamo i dati",
  description: "Informazioni sul trattamento dei dati nella community peer-to-peer Socra.",
};

export default function PrivacyPage() {
  return (
    <>      <main className={styles.main} id="main-content" tabIndex={-1}>
        <header className={styles.hero}>
          <div className={styles.heroInner}>
            <p className={styles.eyebrow}>Informativa privacy · 12 dicembre 2026</p>
            <h1>Privacy, senza zone d’ombra.</h1>
            <p className={styles.lead}>
              Socra usa i dati necessari per creare l’account, proporre incontri coerenti,
              gestire i percorsi e proteggere la community. Non vende dati e non pubblica
              le risposte dettagliate della survey.
            </p>
            <nav className={styles.index} aria-label="Informazioni sulla privacy">
              <Link href="/cookie" prefetch={false}>Cookie e preferenze</Link>
              <a href="#navigazione">Dati di navigazione</a>
              <a href="#diritti">Esercita i tuoi diritti</a>
            </nav>
          </div>
        </header>

        <div className={styles.content}>
          <section className={styles.section}>
            <h2>Titolare del trattamento e contatti</h2>
            <PrivacyIdentity />
            <p>Questa informativa riguarda chi visita il sito, chi si iscrive e chi riceve un invito,
              ai sensi degli articoli 13 e 14 del Regolamento (UE) 2016/679.</p>
          </section>

          <section className={styles.section}>
            <h2>1. Che cos’è Socra</h2>
            <p>
              Socra è una community peer-to-peer che mette in contatto persone interessate
              a confrontarsi su obiettivi di educazione e consapevolezza finanziaria.
              Socra non partecipa ordinariamente agli incontri e non decide come le persone
              usano le informazioni scambiate.
            </p>
          </section>

          <section className={styles.section}>
            <h2>2. Quali dati trattiamo</h2>
            <ul>
              <li>Account: nome e cognome privati, username pubblico, email, password protetta, identificativo interno, stato account e verifica email. La conferma password serve soltanto a controllare l’inserimento e non viene conservata.</li>
              <li>Profilo: username, presentazione breve e foto facoltativa, modificabili dalle impostazioni. Nome e cognome sono visibili soltanto nel tuo account e non vengono condivisi con gli altri membri.</li>
              <li>Onboarding: risposte alla survey, valutazioni interne per argomento ed esperienza pratica.</li>
              <li>Obiettivi e percorsi: argomento, descrizione generalizzata, proposte, stati, crediti interni e conferme per lo scambio dei contatti.</li>
              <li>Feedback e sicurezza: risposte strutturate, note private, badge e segnalazioni.</li>
              <li>Prima sessione: stanza, presenza e durata quando disponibili dal provider.</li>
              <li>Dati tecnici necessari a sessioni, sicurezza, errori e audit amministrativi.</li>
            </ul>
            <p>
              La presentazione può contenere al massimo 500 caratteri. La foto viene
              ritagliata in quadrato e ricodificata senza i metadati del file originale;
              puoi rimuoverla dalle impostazioni. Sono accettate foto statiche JPEG,
              PNG o WebP fino a 2 MiB, non SVG o immagini animate.
            </p>
            <p className={styles.callout}>
              Non chiediamo di pubblicare portafogli, allocazioni o importi personali.
              Evita di inserire credenziali, documenti, dati di terzi o informazioni
              finanziarie non necessarie.
            </p>
          </section>

          <section className={styles.section}>
            <h2>3. Perché li usiamo</h2>
            <p>
              Usiamo i dati per creare e proteggere l’account, completare onboarding e
              matching, aprire e chiudere i percorsi, gestire crediti e feedback, prevenire
              abusi e rispondere a obblighi applicabili. Le funzioni facoltative richiedono
              una scelta separata quando vengono proposte.
            </p>
            <p>La creazione dell’account e le funzioni richieste si fondano sull’esecuzione del servizio e sulle attività precontrattuali richieste dall’utente, ai sensi dell’articolo 6, paragrafo 1, lettera b) del GDPR. I trattamenti necessari per obblighi di legge seguono la lettera c); sicurezza e prevenzione degli abusi si fondano sul legittimo interesse a proteggere utenti e servizio, lettera f). Per le comunicazioni facoltative usiamo il consenso, lettera a), separato dalla registrazione.</p>
            <h3>Ingresso durante il pre-lancio</h3><p>Il modulo iniziale raccoglie l’email per inviarti il link di registrazione che richiedi. Solo se selezioni una seconda casella riceverai aggiornamenti, eventuali promemoria e comunicazioni sul pre-lancio. La scelta è facoltativa e revocabile. Puoi iniziare il profilo dal browser e confermare l’indirizzo via email alla fine, oppure partire dal link personale e verificarlo durante la registrazione. Puoi poi preparare esperienza e obiettivi in base al ruolo che scegli. L’inserimento dell’email da solo non crea un account. Finalità, conservazione e revoca sono descritte nell’<Link href="/prelancio/privacy">informativa del pre-lancio</Link>.</p>
            <h3>Dati necessari e scelte facoltative</h3>
            <p>Senza i dati obbligatori di registrazione non possiamo creare l’account.
              Senza indicazioni su esperienza, attività e obiettivi non possiamo suggerire
              incontri pertinenti. Foto, presentazione e avvisi sulla disponibilità dei mentor
              sono facoltativi. Se attivi gli avvisi, usiamo la tua email e gli obiettivi selezionati
              per segnalarti nuove disponibilità. Puoi disattivarli anche dal link nell’email.</p>
            <h3>Inviti ricevuti</h3>
            <p>Se una persona della community ti invita direttamente, riceviamo da lei il tuo
              indirizzo email e i dati della proposta. Li usiamo per recapitarti l’invito,
              verificarne il destinatario e prevenire abusi. Il link dura sette giorni.
              Puoi ignorarlo o rifiutare la proposta. L’invito non ti iscrive a una mailing list.</p>
            <h3>Sezione di contesto personale</h3>
            <p>
              Il contesto personale include professione, fascia di reddito, risparmio mensile,
              debiti e fondo di emergenza. Puoi saltare la sezione o salvare anche una sola risposta.
              Puoi modificare le risposte dalle impostazioni e scriverci per revocare il consenso.
              Con il tuo consenso usiamo le risposte per conoscere la community in forma aggregata.
              Non entrano nei suggerimenti di incontro. Le informazioni che scegli di condividere
              restano riservate e non sono visibili agli altri utenti. Questa scelta
              non attiva comunicazioni marketing o usi commerciali.
            </p>
          </section>

          <section className={styles.section}>
            <h2>4. Matching e visibilità</h2>
            <p>Per distribuire le opportunità di incontro registriamo le schede effettivamente visualizzate: utente che cerca, profilo mostrato, ruolo, argomento e momento della visualizzazione. Questi dati operativi restano privati e sono conservati per un massimo di 30 giorni. Non modificano le recensioni né i punteggi di competenza.</p>
            <p>
              Le valutazioni per argomento e il matching servono a rendere più pertinenti gli incontri.
              La persona sceglie sempre se inviare o accettare una proposta. Il profilo
              nella community può mostrare username, presentazione breve, foto facoltativa, disponibilità mentor,
              argomenti generalizzati, percorsi completati, badge e risultati aggregati.
            </p>
            <p>I suggerimenti sono ordinati automaticamente in base ad attività richieste e offerte,
              compatibilità e disponibilità. Non concludono un accordo al posto tuo.
              Il profilo può mostrare le attività offerte, i risultati per argomento e le conferme ricevute.
              Quando entrambe le persone completano il percorso, il commento che l’apprendista
              sceglie di rendere pubblico può comparire sul profilo del mentor.
              Le segnalazioni sono esaminate da persone autorizzate.</p>
            <p>
              Risposte dettagliate, importi, descrizioni private, valutazioni interne e
              note del percorso non vengono pubblicati.
            </p>
            <h3>Condivisione dei contatti nel percorso</h3>
            <p>
              La tua email non è pubblica: non compare nel profilo, nei suggerimenti
              di matching o nelle proposte in attesa o rifiutate. Prima di avviare un
              nuovo percorso, entrambe le persone devono accettare esplicitamente la
              condivisione della propria email per organizzare gli incontri. Dopo
              l’accettazione, i recapiti sono disponibili soltanto alla coppia nel
              dettaglio del percorso.
            </p>
            <p>
              I percorsi già aperti non autorizzano automaticamente lo scambio:
              anche qui servono entrambe le conferme prima che i contatti diventino
              visibili, senza nuovi addebiti di crediti. Questa scelta è distinta dal
              marketing e non autorizza usi commerciali o la diffusione dei recapiti.
            </p>
          </section>

          <section className={styles.section}>
            <h2>5. Prima sessione e trascrizione</h2>
            <p>
              Socra non registra audio o video. Per la prima sessione può conservare dati
              tecnici di presenza e durata necessari a gestire il percorso e rilevare
              anomalie. Questi dati non costituiscono una verifica forte dell’identità.
            </p>
            <p>Quando disponibile, Google Meet fornisce la stanza e può restituire i metadati
              dell’incontro. Se apri il collegamento, ti connetti a Google e si applicano anche
              le <a href="https://policies.google.com/privacy?hl=it" rel="noreferrer">informazioni sulla privacy di Google</a>.</p>
            <p className={styles.callout}>
              La trascrizione non è attiva. Non verrà acquisito testo finché non saranno
              completate la valutazione privacy, le misure tecniche e una scelta esplicita
              separata di entrambe le persone.
            </p>
          </section>

          <section className={styles.section} id="navigazione">
            <h2>Dati di navigazione e statistiche</h2>
            <p>Quando visiti Socra, Cloudflare e Railway trattano dati tecnici come l’indirizzo IP,
              l’orario, la risorsa richiesta e l’esito della richiesta per consegnare le pagine e
              proteggere il servizio. Per limitare gli abusi Socra può ricavare dall’IP un codice
              pseudonimo. In caso di errori di rete il browser può inviare un rapporto a Cloudflare.</p>
            <p>Per il legittimo interesse a mantenere e migliorare il servizio consultiamo conteggi
              aggregati di Cloudflare sugli arrivi, anche per Paese stimato dall’IP, su una finestra
              di 30 giorni. Per capire dove si interrompe la registrazione confrontiamo anche
              prenotazioni e account collegati e osserviamo in forma aggregata le fasi completate.</p>
            <p>Solo se acconsenti contiamo anche i clic e le interazioni con il campo email durante
              il pre-lancio. Puoi rifiutare o revocare il consenso da{" "}
              <Link href="/cookie" prefetch={false}>Cookie e preferenze</Link>, dove trovi i dettagli
              sui cookie tecnici e sugli altri dati salvati nel browser.</p>
          </section>
          <section className={styles.section}>
            <h2>6. Conservazione e sicurezza</h2>
            <p>
              I dati dell’account restano disponibili per erogare il servizio finché mantieni
              l’account. Puoi richiederne la cancellazione scrivendo al contatto privacy.
              Le informazioni necessarie a obblighi di legge, sicurezza, documentazione delle
              scelte e tutela di diritti sono conservate soltanto per il tempo necessario
              alle rispettive finalità, con accessi limitati. Le copie di sicurezza cifrate
              su Cloudflare R2 nell’Unione europea hanno un ciclo di 30 giorni.
              Socra usa controlli di accesso, password protette, sessioni sicure e audit
              delle attività amministrative; nessun sistema è privo di rischi.
            </p>
            <h3>Email operative e fornitori</h3>
            <p>
              Quando l’invio è attivo, Socra usa Resend come servizio principale e
              Scaleway Transactional Email come servizio di riserva per le email di verifica
              dell’indirizzo, recupero password richiesto dall’utente e comunicazione
              di accettazione di un nuovo percorso. Il servizio utilizzato riceve l’indirizzo del
              destinatario e il contenuto necessario al messaggio. Per l’accettazione
              vengono preparati due messaggi individuali, senza destinatari in copia,
              con il contatto della controparte e il collegamento al percorso; il link
              Google Meet compare solo se disponibile. Questi invii non sono marketing.
            </p>
            <p>
              Scaleway tratta contenuto e metadati degli invii nella regione di Parigi, in Francia.
              Il contenuto viene eliminato al termine dell’elaborazione secondo i criteri del servizio;
              i metadati sono conservati finché il dominio resta attivo. Consulta le
              {" "}<a href="https://www.scaleway.com/en/docs/transactional-email/reference-content/data-privacy/" rel="noreferrer">informazioni sul trattamento di Scaleway Transactional Email</a>.
            </p>
            <p>
              Se l’invio è disattivato, Socra non spedisce queste email e i messaggi
              soppressi non vengono recuperati alla riattivazione. I contatti già
              autorizzati restano consultabili nel percorso. Non sono previsti invii
              per proposte ricevute o feedback. I promemoria e aggiornamenti del pre-lancio
              richiedono invece la scelta facoltativa dedicata. La conferma tecnica del
              provider non garantisce la consegna nella casella di posta.
            </p>
            <p>
              I link di verifica email e recupero password sono personali, monouso
              e soggetti a scadenza: rispettivamente 24 ore e 30 minuti. Il recupero
              password chiude tutte le sessioni precedenti. Il link per completare la
              prenotazione durante il pre-lancio dura 48 ore e consente di verificare l’indirizzo.
            </p>
            <p>Railway fornisce l’infrastruttura della piattaforma. I servizi tecnici possono
              comportare trattamenti fuori dallo Spazio economico europeo. Gli accordi prevedono,
              per i trasferimenti a cui si applicano, clausole contrattuali standard. Consulta
              gli accordi di <a href="https://railway.com/legal/dpa" rel="noreferrer">Railway</a>,{" "}
              <a href="https://www.cloudflare.com/cloudflare-customer-dpa/" rel="noreferrer">Cloudflare</a> e{" "}
              <a href="https://resend.com/legal/dpa" rel="noreferrer">Resend</a> o chiedici copia
              delle garanzie applicabili.</p>
          </section>

          <section className={styles.section} id="diritti">
            <h2>7. Scelte e diritti</h2>
            <p>
              Puoi chiedere accesso, rettifica, cancellazione, limitazione, portabilità
              quando applicabile e opposizione. Puoi revocare un consenso facoltativo
              senza modificare la liceità del trattamento già svolto.
            </p>
            <p className={styles.callout}>
              Puoi opporti in qualsiasi momento ai trattamenti basati sul legittimo interesse
              per motivi legati alla tua situazione particolare. Per le comunicazioni promozionali
              puoi opporti in ogni momento senza fornire motivazioni.
            </p>
            <p>
              Per esercitare questi diritti scrivi a <a href="mailto:info@socra.it">info@socra.it</a>.
              Puoi proporre reclamo al <a href="https://www.garanteprivacy.it/" rel="noreferrer">Garante per la protezione dei dati personali</a>.
              La community è riservata a persone maggiorenni.
            </p>
            <div className={styles.linkRow}>
              <Link className={publicStyles.actionDark} href="/termini">Leggi i Termini</Link>
              <Link className={publicStyles.textLink} href="/register">Torna alla registrazione</Link>
            </div>
          </section>
        </div>
      </main>    </>
  );
}
