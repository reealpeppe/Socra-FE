"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { chooseStatistics, useStatisticsChoice } from "@/lib/statistics-choice";
import styles from "./StatisticsChoice.module.css";

export function StatisticsChoice({ banner = false }: { banner?: boolean }) {
  const choice = useStatisticsChoice();
  const status = useRef<HTMLParagraphElement>(null);
  if (banner && choice !== null) return null;

  function save(value: "yes" | "no") {
    chooseStatistics(value);
    // Keep the keyboard in the preferences section when its button disappears.
    if (!banner) status.current?.focus();
  }

  const actions = (
    <div className={styles.actions}>
      {choice !== "no" && <button type="button" onClick={() => save("no")}>
        {choice === "yes" ? "Revoca" : "Rifiuta"}
      </button>}
      {choice !== "yes" && <button type="button" onClick={() => save("yes")}>Accetta</button>}
    </div>
  );

  if (!banner) return (
    <div className={styles.settings}>
      <p ref={status} role="status" tabIndex={-1}>{choice === "unavailable"
        ? "Statistiche disattivate. Il browser non permette di salvare la scelta."
        : choice === "yes" ? "Statistiche facoltative attive in questo browser."
        : choice === "no" ? "Hai rifiutato le statistiche in questo browser."
        : "Statistiche facoltative disattivate. Non hai ancora scelto."}</p>
      {choice !== "unavailable" && actions}
    </div>
  );

  return (
    <aside className={styles.banner} aria-label="Statistiche facoltative">
      <div className={styles.inner}>
        <p>Usiamo cookie tecnici e, con il tuo consenso, raccogliamo statistiche per migliorare il sito.{" "}
          <Link href="/cookie#preferenze" prefetch={false}>Cookie Policy</Link>
        </p>
        {actions}
        <button type="button" className={styles.close} aria-label="Chiudi senza accettare" onClick={() => chooseStatistics("no")}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
