"use client";

import { useSyncExternalStore } from "react";

type Choice = "yes" | "no";
const key = "socra:statistics:v1";
const changed = "socra:statistics-change";
const day = () => Math.floor(Date.now() / 86_400_000);
const validity = 185;
let unavailable = false;

// Only a choice and UTC day, never a visitor or account identifier.
export function statisticsChoice(): Choice | "unavailable" | null {
  if (unavailable) return "unavailable";
  try {
    const match = /^(yes|no):(\d+)$/.exec(localStorage.getItem(key) ?? "");
    if (!match) return null;
    const age = day() - Number(match[2]);
    return age >= 0 && age < validity ? match[1] as Choice : null;
  } catch {
    return "unavailable";
  }
}

export function chooseStatistics(value: Choice) {
  try {
    localStorage.setItem(key, value + ":" + day());
    unavailable = false;
  } catch {
    unavailable = true;
    // A failed refusal must not leave a previous opt-in in effect.
    try { localStorage.removeItem(key); } catch { /* Storage is blocked. */ }
  }
  window.dispatchEvent(new Event(changed));
}

function subscribe(notify: () => void) {
  function sync(event: StorageEvent) {
    if (!event.key || event.key === key) notify();
  }
  window.addEventListener(changed, notify);
  window.addEventListener("storage", sync);
  window.addEventListener("pageshow", notify);
  document.addEventListener("visibilitychange", notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener("storage", sync);
    window.removeEventListener("pageshow", notify);
    document.removeEventListener("visibilitychange", notify);
  };
}

export function useStatisticsChoice() {
  return useSyncExternalStore(subscribe, statisticsChoice, () => null);
}
