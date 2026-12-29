type AnalyticsParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackAnalyticsEvent(name: string, params: AnalyticsParams = {}) {
  if (typeof window === "undefined") return;
  if (localStorage.getItem("pf-consent") !== "yes") return;
  if (typeof window.gtag !== "function") return;
  window.gtag("event", name, params);
}

export function trackAnalyticsOnce(key: string, name: string, params: AnalyticsParams = {}) {
  if (typeof window === "undefined") return;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // Tracking remains best-effort when storage is unavailable.
  }
  trackAnalyticsEvent(name, params);
}
