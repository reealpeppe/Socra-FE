"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { chooseStatistics, useStatisticsChoice } from "@/lib/statistics-choice";
import styles from "./StatisticsChoice.module.css";

export function StatisticsChoice({ banner = false }: { banner?: boolean }) {
  const choice = useStatisticsChoice();
  if (banner && choice !== null) return null;

  const actions = (
    <div className={styles.actions}>
      {choice !== "no" && <button type="button" onClick={() => chooseStatistics("no")}>
        {choice === "yes" ? "Revoca" : "Rifiuta"}
      </button>}
      {choice !== "yes" && <button type="button" onClick={() => chooseStatistics("yes")}>Accetta</button>}
    </div>
  );

  if (!banner) return (
    <div className={styles.settings}>
      <p role="status">{choice === "unavailable"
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
        <p>Cookie tecnici. Se accetti, contiamo clic e interazioni per migliorare l’iscrizione, senza il testo digitato.{" "}
          <Link href="/cookie#preferenze" prefetch={false}>Cookie e preferenze</Link>
        </p>
        {actions}
        <button type="button" className={styles.close} aria-label="Chiudi senza accettare" onClick={() => chooseStatistics("no")}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
