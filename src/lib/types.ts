/** Weather telemetry schema persisted to pour_logs.weather_snapshot (JSONB). */
export interface WeatherSnapshot {
  meta: {
    engine: "BatchSnap Compliance Engine v1.0";
    lat: string;
    lon: string;
  };
  conditions: {
    temperature_f: string;
    relative_humidity_pct: string;
    wind_speed_mph: string;
  };
}

export interface PourLog {
  id: string;
  created_at: string;
  contractor_id: string;
  mix_code: string;
  water_added: number;
  /** Postgres `point` — serialized by PostgREST as "(lon,lat)". */
  gps_coordinates: string;
  weather_snapshot: WeatherSnapshot;
  ticket_photo_url: string;
  inspector_email: string;
  is_dispatched: boolean;
}

export type PourSessionStatus = "awaiting_capture" | "dispatched";

export interface PourSession {
  id: string;
  created_at: string;
  contractor_id: string;
  inspector_email: string;
  site_label: string;
  status: PourSessionStatus;
  pour_log_id: string | null;
}

export interface ContractorProfile {
  id: string;
  created_at: string;
  credits: number;
}

/** Credit packages sold through Stripe Hosted Checkout. */
export const CREDIT_PACKAGES = {
  single: {
    name: "BatchSnap — 1 Job Credit",
    credits: 1,
    amountCents: 900,
    label: "Buy 1 Job Credit ($9)",
  },
  pack5: {
    name: "BatchSnap — 5 Job Site Pack",
    credits: 5,
    amountCents: 3500,
    label: "Buy 5 Job Site Pack ($35)",
  },
} as const;

export type CreditPackageId = keyof typeof CREDIT_PACKAGES;
