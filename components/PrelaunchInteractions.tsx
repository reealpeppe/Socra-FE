"use client";

import { useEffect } from "react";
import { useLaunchStatus } from "@/lib/prelaunch";

type Interaction = "home_cta" | "email_visible" | "email_focused";

export function reportPrelaunchInteraction(event: Interaction) {
  void fetch("/api/prelaunch/interaction", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event }), keepalive: true, credentials: "omit",
    referrerPolicy: "no-referrer", cache: "no-store",
  }).catch(() => {});
}

export function HomeRegistrationMetrics() {
  const { state } = useLaunchStatus();
  const enabled = state?.phase === "prelaunch" && state.interactions_enabled === true;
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
  return null;
}
