"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CloudSun,
  Droplets,
  FileCheck2,
  Loader2,
  Lock,
  MapPin,
  Satellite,
} from "lucide-react";
import type { PourSession } from "@/lib/types";
import { TicketCamera } from "@/components/TicketCamera";

type DispatchPhase =
  | "idle"
  | "gps"
  | "dispatching"
  | "done"
  | "error";

const PHASE_COPY: Record<Exclude<DispatchPhase, "idle" | "error">, string> = {
  gps: "Pinning GPS coordinates…",
  dispatching:
    "Capturing weather telemetry, archiving ticket scan & dispatching PDF…",
  done: "Log locked and dispatched.",
};

/**
 * Module B — high-contrast, sunlight-readable on-site capture UI.
 * Module C — on "Lock and Dispatch", pins browser geolocation and hands the
 * payload to the backend telemetry engine.
 */
export function CaptureInterface({
  session,
  credits,
}: {
  session: PourSession;
  credits: number;
}) {
  const [ticketFile, setTicketFile] = useState<File | null>(null);
  const [mixCode, setMixCode] = useState("");
  const [waterAdded, setWaterAdded] = useState("");
  const [phase, setPhase] = useState<DispatchPhase>(
    session.status === "dispatched" ? "done" : "idle"
  );
  const [error, setError] = useState<string | null>(null);

  const busy = phase === "gps" || phase === "dispatching";
  const alreadyDispatched = session.status === "dispatched";

  function pinGps(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (!("geolocation" in navigator)) {
        reject(new Error("This device does not expose GPS geolocation."));
        return;
      }
      navigator.geolocation.getCurrentPosition(resolve, (geoError) => {
        reject(
          new Error(
            geoError.code === geoError.PERMISSION_DENIED
              ? "Location permission denied. Enable GPS access to lock this log."
              : "Could not acquire a GPS fix. Move to open sky and retry."
          )
        );
      }, {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      });
    });
  }

  async function handleLockAndDispatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ticketFile) {
      setError("Scan the paper plant ticket before dispatching.");
      return;
    }
    setError(null);

    try {
      // Module C, step 1 — GPS pinning via the browser.
      setPhase("gps");
      const position = await pinGps();

      // Steps 2–4 run server-side in /api/dispatch-log.
      setPhase("dispatching");
      const form = new FormData();
      form.set("sessionId", session.id);
      form.set("mixCode", mixCode.trim());
      form.set("waterAdded", waterAdded === "" ? "0" : waterAdded);
      form.set("lat", String(position.coords.latitude));
      form.set("lon", String(position.coords.longitude));
      form.set("ticketPhoto", ticketFile);

      const response = await fetch("/api/dispatch-log", {
        method: "POST",
        body: form,
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "Dispatch failed. Try again.");
      }

      setPhase("done");
    } catch (err) {
      setPhase("error");
      setError(err instanceof Error ? err.message : "Dispatch failed.");
    }
  }

  if (phase === "done") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center bg-ink px-6 py-10 text-center">
        <CheckCircle2 className="h-20 w-20 text-emerald-400" aria-hidden />
        <h1 className="mt-6 text-3xl font-black text-white">
          Log Locked &amp; Dispatched
        </h1>
        <p className="mt-3 text-sm font-semibold leading-relaxed text-white/70">
          The Municipal Pour Log for{" "}
          <span className="text-safety">{session.site_label}</span>{" "}
          {alreadyDispatched ? "was" : "has been"} compiled and emailed to{" "}
          <span className="text-safety">{session.inspector_email}</span>. The
          record is now non-editable.
        </p>
        <Link
          href="/dashboard"
          className="mt-10 flex w-full items-center justify-center gap-2 rounded-xl bg-safety px-6 py-4 text-lg font-black text-ink active:scale-[0.98]"
        >
          <FileCheck2 className="h-5 w-5" aria-hidden />
          Back to Project Ledger
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-ink px-5 py-6 text-white">
      <header className="mb-6">
        <Link
          href="/dashboard"
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-white/60"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Ledger
        </Link>
        <h1 className="text-2xl font-black leading-tight">
          {session.site_label}
        </h1>
        <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-white/60">
          <Satellite className="h-3.5 w-3.5" aria-hidden />
          Inspector: {session.inspector_email}
        </p>
      </header>

      <form onSubmit={handleLockAndDispatch} className="flex flex-1 flex-col gap-6">
        {/* Native camera component */}
        <TicketCamera onCapture={setTicketFile} />

        {/* The 2-field manual UI data form */}
        <label className="block">
          <span className="mb-2 block text-sm font-black uppercase tracking-wide text-safety">
            Design Mix Code (from paper ticket)
          </span>
          <input
            type="text"
            required
            inputMode="text"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            maxLength={40}
            value={mixCode}
            onChange={(e) => setMixCode(e.target.value)}
            className="w-full rounded-xl border-4 border-white/25 bg-white px-4 py-4 text-xl font-black tracking-wider text-ink focus:border-safety focus:outline-none"
            placeholder="e.g. 4000PSI-AE-67"
          />
        </label>

        <label className="block">
          <span className="mb-2 flex items-center gap-1.5 text-sm font-black uppercase tracking-wide text-safety">
            <Droplets className="h-4 w-4" aria-hidden />
            On-Site Water Added to Truck (Gallons)
          </span>
          <input
            type="number"
            required
            inputMode="numeric"
            pattern="[0-9]*"
            min={0}
            max={500}
            step={1}
            value={waterAdded}
            onChange={(e) => setWaterAdded(e.target.value)}
            className="w-full rounded-xl border-4 border-white/25 bg-white px-4 py-4 text-xl font-black text-ink focus:border-safety focus:outline-none"
            placeholder="0"
          />
        </label>

        <div className="mt-auto space-y-3 pb-2">
          {credits < 1 && (
            <p className="flex items-start gap-2 rounded-xl bg-amber-400/15 px-3 py-2.5 text-xs font-bold text-amber-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              No ledger credits available. Buy a job credit from the dashboard
              before dispatching.
            </p>
          )}

          {error && (
            <p className="flex items-start gap-2 rounded-xl bg-red-500/15 px-3 py-2.5 text-xs font-bold text-red-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {error}
            </p>
          )}

          {busy && (
            <p className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-bold text-white/80">
              {phase === "gps" ? (
                <MapPin className="h-4 w-4 shrink-0 animate-pulse text-safety" aria-hidden />
              ) : (
                <CloudSun className="h-4 w-4 shrink-0 animate-pulse text-safety" aria-hidden />
              )}
              {PHASE_COPY[phase as "gps" | "dispatching"]}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || credits < 1}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-safety px-6 py-5 text-xl font-black text-ink active:scale-[0.98] disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
            ) : (
              <Lock className="h-6 w-6" aria-hidden strokeWidth={2.5} />
            )}
            Lock and Dispatch Log
          </button>
          <p className="text-center text-[11px] font-semibold text-white/50">
            Dispatching consumes 1 ledger credit and permanently locks this record.
          </p>
        </div>
      </form>
    </main>
  );
}
