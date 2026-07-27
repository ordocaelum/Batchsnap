import Link from "next/link";
import {
  ArrowRight,
  CloudSun,
  Droplets,
  FileCheck2,
  MapPin,
  Thermometer,
  Wind,
} from "lucide-react";
import type { PourLog, PourSession } from "@/lib/types";

/**
 * Module A — minimalist ledger of active (awaiting capture) and historical
 * (dispatched) pours.
 */
export function PourLedger({
  sessions,
  logs,
}: {
  sessions: PourSession[];
  logs: PourLog[];
}) {
  const active = sessions.filter((s) => s.status === "awaiting_capture");
  const logsById = new Map(logs.map((log) => [log.id, log]));
  const dispatched = sessions.filter((s) => s.status === "dispatched");

  if (active.length === 0 && dispatched.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-ink/20 p-8 text-center">
        <FileCheck2 className="mx-auto h-8 w-8 text-ink/30" aria-hidden />
        <p className="mt-2 text-sm font-semibold text-ink-soft/60">
          No pours logged yet. Initiate your first site pour log above.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {active.map((session) => (
        <Link
          key={session.id}
          href={`/capture/${session.id}`}
          className="flex items-center justify-between gap-3 rounded-2xl border-2 border-safety-dark bg-white p-4 active:scale-[0.99]"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-black">{session.site_label}</p>
            <p className="mt-0.5 truncate text-xs font-semibold text-ink-soft/60">
              Awaiting on-site capture · Inspector: {session.inspector_email}
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-safety px-3 py-1.5 text-xs font-black">
            Capture <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </span>
        </Link>
      ))}

      {dispatched.map((session) => {
        const log = session.pour_log_id
          ? logsById.get(session.pour_log_id)
          : undefined;
        return (
          <article
            key={session.id}
            className="rounded-2xl border-2 border-ink/10 bg-white p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-black">{session.site_label}</p>
                <p className="mt-0.5 truncate text-xs font-semibold text-ink-soft/60">
                  {log
                    ? new Date(log.created_at).toLocaleString()
                    : new Date(session.created_at).toLocaleString()}{" "}
                  · {session.inspector_email}
                </p>
              </div>
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-black text-emerald-800">
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden />
                Dispatched
              </span>
            </div>

            {log && (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-ink/10 pt-3 text-xs font-semibold text-ink-soft/80 sm:grid-cols-4">
                <div>
                  <dt className="text-[10px] uppercase tracking-wide text-ink-soft/50">
                    Mix Code
                  </dt>
                  <dd className="font-black text-ink">{log.mix_code}</dd>
                </div>
                <div className="flex items-end gap-1">
                  <Droplets className="h-3.5 w-3.5 text-sky-600" aria-hidden />
                  <dd>{log.water_added} gal added</dd>
                </div>
                {log.weather_snapshot?.conditions && (
                  <>
                    <div className="flex items-end gap-1">
                      <Thermometer className="h-3.5 w-3.5 text-red-500" aria-hidden />
                      <dd>{log.weather_snapshot.conditions.temperature_f}°F</dd>
                    </div>
                    <div className="flex items-end gap-1">
                      <Wind className="h-3.5 w-3.5 text-slate-500" aria-hidden />
                      <dd>{log.weather_snapshot.conditions.wind_speed_mph} mph</dd>
                    </div>
                  </>
                )}
              </dl>
            )}

            {log?.weather_snapshot?.meta && (
              <p className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-ink-soft/50">
                <MapPin className="h-3 w-3" aria-hidden />
                {log.weather_snapshot.meta.lat}, {log.weather_snapshot.meta.lon}
                <CloudSun className="ml-2 h-3 w-3" aria-hidden />
                {log.weather_snapshot.conditions.relative_humidity_pct}% RH
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
