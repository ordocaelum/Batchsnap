"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, Loader2, Plus, X } from "lucide-react";

interface CreatedSession {
  id: string;
  url: string;
}

/**
 * Module A — "➕ Initiate New Site Pour Log".
 * Opens a setup view for the Inspector Email, then mints a unique
 * mobile-friendly capture URL for that specific job record.
 */
export function NewPourLogLauncher({ hasCredits }: { hasCredits: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [inspectorEmail, setInspectorEmail] = useState("");
  const [siteLabel, setSiteLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedSession | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/pour-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inspectorEmail, siteLabel }),
      });
      const payload = (await response.json()) as CreatedSession & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Could not create the job record.");
      }
      setCreated(payload);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the job record.");
    } finally {
      setBusy(false);
    }
  }

  async function copyUrl() {
    if (!created) return;
    await navigator.clipboard.writeText(created.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border-4 border-ink bg-safety px-6 py-5 text-lg font-black text-ink shadow-[4px_4px_0_0_#0c0f14] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
      >
        <Plus className="h-6 w-6" aria-hidden strokeWidth={3} />
        Initiate New Site Pour Log
      </button>
    );
  }

  return (
    <div className="rounded-2xl border-2 border-ink/15 bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-black">New Site Pour Log</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={() => {
            setOpen(false);
            setCreated(null);
            setInspectorEmail("");
            setSiteLabel("");
            setError(null);
          }}
          className="rounded-lg p-1.5 text-ink-soft/60 hover:bg-ink/5"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      {created ? (
        <div>
          <p className="text-sm font-semibold text-emerald-700">
            Job record created. Open this link on your phone at the job site:
          </p>
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-ink/5 p-3">
            <code className="min-w-0 flex-1 truncate text-xs font-bold">
              {created.url}
            </code>
            <button
              type="button"
              onClick={copyUrl}
              className="shrink-0 rounded-lg bg-ink px-3 py-2 text-xs font-bold text-safety"
            >
              {copied ? (
                <Check className="h-4 w-4" aria-hidden />
              ) : (
                <Copy className="h-4 w-4" aria-hidden />
              )}
            </button>
          </div>
          <a
            href={`/capture/${created.id}`}
            className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3.5 text-sm font-bold text-safety active:scale-[0.98]"
          >
            Start On-Site Capture Now
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {!hasCredits && (
            <p className="rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-900">
              Heads up: you have no ledger credits. You can set up the job now,
              but dispatching the final log requires 1 credit.
            </p>
          )}
          <label className="block">
            <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-soft/70">
              Job Site Label
            </span>
            <input
              type="text"
              required
              maxLength={120}
              value={siteLabel}
              onChange={(e) => setSiteLabel(e.target.value)}
              className="w-full rounded-xl border-2 border-ink/20 px-4 py-3.5 text-base font-semibold focus:border-ink focus:outline-none"
              placeholder="e.g. 4412 Alameda St — Driveway Slab"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-soft/70">
              Inspector Email
            </span>
            <input
              type="email"
              required
              value={inspectorEmail}
              onChange={(e) => setInspectorEmail(e.target.value)}
              className="w-full rounded-xl border-2 border-ink/20 px-4 py-3.5 text-base font-semibold focus:border-ink focus:outline-none"
              placeholder="inspector@cityhall.gov"
            />
          </label>
          {error && (
            <p className="rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-800">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3.5 text-sm font-bold text-safety active:scale-[0.98] disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Generate Job Record URL
          </button>
        </form>
      )}
    </div>
  );
}
