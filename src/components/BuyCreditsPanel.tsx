"use client";

import { useState } from "react";
import { CreditCard, Loader2 } from "lucide-react";
import { CREDIT_PACKAGES, type CreditPackageId } from "@/lib/types";

/**
 * Module A — conversion CTAs. Each button creates a Stripe Hosted Checkout
 * session server-side and redirects the contractor straight to it.
 */
export function BuyCreditsPanel() {
  const [pending, setPending] = useState<CreditPackageId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout(pack: CreditPackageId) {
    setPending(pack);
    setError(null);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pack }),
      });
      const payload = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !payload.url) {
        throw new Error(payload.error ?? "Unable to start checkout.");
      }
      window.location.assign(payload.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
      setPending(null);
    }
  }

  return (
    <div className="mt-4">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {(Object.keys(CREDIT_PACKAGES) as CreditPackageId[]).map((id) => (
          <button
            key={id}
            type="button"
            disabled={pending !== null}
            onClick={() => startCheckout(id)}
            className="flex items-center justify-center gap-2 rounded-xl bg-safety px-4 py-3.5 text-sm font-black text-ink active:scale-[0.98] disabled:opacity-60"
          >
            {pending === id ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <CreditCard className="h-4 w-4" aria-hidden />
            )}
            {CREDIT_PACKAGES[id].label}
          </button>
        ))}
      </div>
      {error && (
        <p className="mt-2 rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
