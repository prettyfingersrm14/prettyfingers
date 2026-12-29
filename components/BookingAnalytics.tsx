"use client";
import { useEffect } from "react";
import { trackAnalyticsOnce } from "@/lib/analytics";

export default function BookingAnalytics({ state, reference, value }: {
  state: "ok" | "paid" | "wait" | "pending" | "fail";
  reference: string;
  value: number;
}) {
  useEffect(() => {
    const key = `pf-ga:booking:${reference}:${state}`;
    if (state === "ok" || state === "paid") {
      trackAnalyticsOnce(key, "purchase", {
        transaction_id: reference,
        value,
        currency: "NGN",
      });
    } else if (state === "wait") {
      trackAnalyticsOnce(key, "generate_lead", {
        transaction_id: reference,
        currency: "NGN",
        value,
      });
    } else if (state === "fail") {
      trackAnalyticsOnce(key, "booking_failed", { transaction_id: reference });
    } else if (state === "pending") {
      trackAnalyticsOnce(key, "begin_checkout", {
        transaction_id: reference,
        currency: "NGN",
        value,
      });
    }
  }, [state, reference, value]);
  return null;
}
