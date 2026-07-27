import Link from "next/link";
import { HardHat, FileCheck2, Satellite, CloudSun } from "lucide-react";

export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 py-10">
      <header className="flex items-center gap-2">
        <HardHat className="h-7 w-7 text-safety-dark" aria-hidden />
        <span className="text-xl font-black tracking-tight">BatchSnap</span>
      </header>

      <section>
        <h1 className="text-4xl font-black leading-tight tracking-tight">
          The pour happened.
          <br />
          <span className="bg-safety px-1">Prove it.</span>
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-soft/80">
          Log concrete pours on-site in under a minute. BatchSnap pins your GPS,
          captures live curing-weather telemetry, scans the plant ticket, and
          dispatches a locked Municipal Pour Log PDF straight to your city
          inspector.
        </p>

        <ul className="mt-8 space-y-4 text-sm font-semibold">
          <li className="flex items-center gap-3">
            <Satellite className="h-5 w-5 shrink-0 text-safety-dark" aria-hidden />
            GPS-pinned, time-stamped field records
          </li>
          <li className="flex items-center gap-3">
            <CloudSun className="h-5 w-5 shrink-0 text-safety-dark" aria-hidden />
            Automatic temperature, humidity &amp; wind capture
          </li>
          <li className="flex items-center gap-3">
            <FileCheck2 className="h-5 w-5 shrink-0 text-safety-dark" aria-hidden />
            Un-editable PDF dispatched to the inspector
          </li>
        </ul>
      </section>

      <footer className="space-y-3">
        <Link
          href="/login"
          className="block w-full rounded-xl bg-ink px-6 py-4 text-center text-lg font-bold text-safety active:scale-[0.98]"
        >
          Contractor Sign In
        </Link>
        <p className="text-center text-xs text-ink-soft/60">
          Pay per project. No subscriptions. $9 a pour log.
        </p>
      </footer>
    </main>
  );
}
