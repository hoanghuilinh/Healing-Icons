"use client";

import { useEffect } from "react";

/** Registers /sw.js in production (offline support, instant repeat visits). */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* unsupported or blocked: the site works without it */
    });
  }, []);
  return null;
}
