"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { launchDate, launchPost, useLaunchStatus } from "@/lib/prelaunch";
import { reportPrelaunchInteraction } from "./PrelaunchInteractions";
import { useStatisticsChoice } from "@/lib/statistics-choice";
import { StatisticsChoice } from "./StatisticsChoice";
import styles from "./Prelaunch.module.css";

const invitationKey = "socra:prelaunch-invitation";

export function PrelaunchSignup() {
  const status = useLaunchStatus();
  return <PrelaunchSignupForm {...status} />;
}

export function PrelaunchSignupForm({ state, error: unavailable }: ReturnType<typeof useLaunchStatus>) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [website, setWebsite] = useState("");
  const [updates, setUpdates] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviter, setInviter] = useState<string | null>(null);
  const [inviteState, setInviteState] = useState<"idle" | "loading" | "invalid">("idle");
  const referral = useRef<string | null>(null);
  const submission = useRef(false);
  const emailField = useRef<HTMLInputElement>(null);
  const reported = useRef({ visible: false, focused: false });
  const available = !unavailable && state?.phase === "prelaunch" && state.interactions_enabled === true;
  const measure = useStatisticsChoice() === "yes" && available;
  const date = launchDate(state?.expected_launch_at);

  useEffect(() => {
    let active = true;
    if (referral.current === null) {
      const params = new URLSearchParams(window.location.hash.slice(1));
      referral.current = params.get("invito") || "";
      try {
        if (params.has("invito")) {
          if (referral.current) sessionStorage.setItem(invitationKey, referral.current);
          else sessionStorage.removeItem(invitationKey);
        } else referral.current = sessionStorage.getItem(invitationKey) || "";
      } catch { /* The original link remains usable without browser storage. */ }
      if (params.has("invito")) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    if (referral.current) {
      queueMicrotask(() => { if (active) setInviteState("loading"); });
      launchPost<{ inviter: string }>("referral", { token: referral.current })
        .then(value => { if (active) { setInviter(value.inviter); setInviteState("idle"); } })
        .catch(() => { if (active) setInviteState("invalid"); });
    }
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const field = emailField.current;
    if (!measure || !field || reported.current.visible || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      if (reported.current.visible || !entries.some(entry => entry.intersectionRatio >= 0.5)) return;
      reported.current.visible = true;
      reportPrelaunchInteraction("email_visible");
      observer.disconnect();
    }, { threshold: 0.5 });
    observer.observe(field);
    return () => observer.disconnect();
  }, [measure]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (submission.current) return;
    submission.current = true;
    setBusy(true);
    setError(null);
    try {
      const correction = new URLSearchParams(window.location.search).get("correggi") === "1";
      await launchPost("reserve", { email, accepted, website, updates_opt_in: updates, correction, referral: inviter ? referral.current : undefined });
      try { sessionStorage.removeItem(invitationKey); } catch { /* Reservation is already saved. */ }
      router.push("/prelancio/grazie");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Richiesta non riuscita. Riprova.");
    } finally {
      submission.current = false;
      setBusy(false);
    }
  }

  return <main className={styles.page} id="main-content" tabIndex={-1}><div className={styles.signup}>
    <header className={styles.signupIntro}>
      {date && <p className={styles.date}>Apertura prevista il {date}</p>}
      <h1>Socra sta arrivando.<br />Entra tra i primi.</h1>
      <p>La community dove la conoscenza finanziaria passa da persona a persona. Lascia la tua email per iniziare.</p>
      {state?.phase !== "open" ? <ul className={styles.signupBenefits}>
        <li>Ottieni il badge <strong>Membro fondatore</strong> quando completi il profilo e verifichi l’email.</li>
        {state && state.registration_bonus > 0 ? <li>Crea e verifica il tuo account prima del lancio per ricevere <strong>{state.registration_bonus} coin extra all’apertura</strong>.</li> : null}
      </ul> : null}
    </header>
    {state?.phase === "open" ? <div className={styles.success}><p>Socra è aperta. Puoi creare il tuo account.</p><Link className="button dark" href="/register">Entra nella community</Link></div> :
      <form onSubmit={submit} className={styles.reservationForm} aria-describedby={error || unavailable ? "launch-error" : undefined}>
        {inviter && <p className={styles.inviteNotice}><strong>{inviter} ti ha invitato su Socra.</strong> Lascia la tua email e accetta l’invito.</p>}
        {inviteState === "loading" && <p role="status">Verifica dell’invito…</p>}
        {inviteState === "invalid" && <p role="status">Questo invito non è disponibile. Puoi comunque richiedere il tuo link.</p>}
        <label className={styles.field} htmlFor="launch-email">La tua email</label>
        <div className={styles.reservationRow}>
          <input id="launch-email" aria-describedby="launch-hint" name="email" type="email" ref={emailField} autoComplete="email" spellCheck={false} placeholder="nome@esempio.it" required maxLength={255} value={email} onChange={e => setEmail(e.target.value)} disabled={busy}
            onFocus={() => {
              if (!measure || reported.current.focused) return;
              reported.current.focused = true;
              reportPrelaunchInteraction("email_focused");
            }} />
          <button className="button dark" type="submit" disabled={busy || !state || unavailable || inviteState === "loading"} aria-busy={busy}>
            {busy ? "Invio…" : inviter ? "Accetta l’invito" : "Ricevi il link"}
          </button>
        </div>
        <div className={styles.honeypot} aria-hidden="true"><label>Sito web
          <input name="website" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} />
        </label></div>
        <label className={styles.consent}><input name="accepted" type="checkbox" required checked={accepted} onChange={e => setAccepted(e.target.checked)} disabled={busy} />
          <span>Richiedo il link e dichiaro di aver letto l’<Link href="/prelancio/privacy" prefetch={false}>informativa privacy</Link> <span className={styles.optional}>(obbligatorio)</span>.</span>
        </label>
        <label className={styles.consent}><input name="updates_opt_in" type="checkbox" checked={updates} onChange={e => setUpdates(e.target.checked)} disabled={busy} />
          <span>Voglio ricevere aggiornamenti e promemoria sul lancio <span className={styles.optional}>(facoltativo)</span>.</span>
        </label>
        {error || unavailable ? <p className={styles.error} id="launch-error" role="alert">{error || "Il servizio non è disponibile. Riprova tra poco."}</p> : null}
        {inviter && <button type="button" className="button ghost" disabled={busy} onClick={() => {
          referral.current = "";
          try { sessionStorage.removeItem(invitationKey); } catch { /* The in-memory choice still applies. */ }
          setInviter(null); setError(null);
        }}>Continua senza invito</button>}
        <p className={styles.fine}><span id="launch-hint">Riceverai un link personale per confermare il tuo indirizzo.</span> <Link href="/prelancio/condizioni" prefetch={false}>Condizioni del pre-lancio</Link>.</p>
        {state && !state.email_delivery_enabled && <p className={styles.fine}>Anteprima locale. L’invio delle email è disattivato.</p>}
      </form>}
    <p className={styles.returnLink}>Hai già un account? <Link href="/login?accesso=1" prefetch={false}>Accedi</Link></p>
  </div>
    {available && <StatisticsChoice banner />}
  </main>;
}
