"use client";

import { useEffect } from "react";
import { useLaunchStatus } from "@/lib/prelaunch";
import { statisticsChoice, useStatisticsChoice } from "@/lib/statistics-choice";
import { StatisticsChoice } from "./StatisticsChoice";

type Interaction = "home_cta" | "email_visible" | "email_focused";

export function reportPrelaunchInteraction(event: Interaction) {
  // Recheck at dispatch, including delayed observer callbacks and changes in other tabs.
  if (statisticsChoice() !== "yes") return;
  void fetch("/api/prelaunch/interaction", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event }), keepalive: true, credentials: "omit",
    referrerPolicy: "no-referrer", cache: "no-store",
  }).catch(() => {});
}

export function HomeRegistrationMetrics() {
  const { state, error } = useLaunchStatus();
  const available = !error && state?.phase === "prelaunch" && state.interactions_enabled === true;
  const enabled = useStatisticsChoice() === "yes" && available;
  useEffect(() => {
    if (!enabled) return;
    function onClick(event: MouseEvent) {
      if (event.target instanceof Element && event.target.closest("[data-prelaunch-home-cta]")) {
        reportPrelaunchInteraction("home_cta");
      }
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [enabled]);
  return available ? <StatisticsChoice banner /> : null;
}
