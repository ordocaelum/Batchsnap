import type { WeatherSnapshot } from "@/lib/types";

interface OpenMeteoCurrentResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
  };
}

/**
 * Open-Meteo Weather Capture (Module C, step 2).
 *
 * Hits the Open-Meteo current-conditions endpoint for the pinned GPS
 * coordinates and normalizes the response into the exact JSONB schema
 * stored on pour_logs.weather_snapshot.
 */
export async function captureWeatherSnapshot(
  lat: number,
  lon: number
): Promise<WeatherSnapshot> {
  const endpoint = new URL("https://api.open-meteo.com/v1/forecast");
  endpoint.searchParams.set("latitude", lat.toFixed(6));
  endpoint.searchParams.set("longitude", lon.toFixed(6));
  endpoint.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,wind_speed_10m"
  );
  endpoint.searchParams.set("temperature_unit", "fahrenheit");
  endpoint.searchParams.set("wind_speed_unit", "mph");

  const response = await fetch(endpoint, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Open-Meteo request failed with status ${response.status}`);
  }

  const payload = (await response.json()) as OpenMeteoCurrentResponse;
  const current = payload.current;
  if (
    !current ||
    current.temperature_2m === undefined ||
    current.relative_humidity_2m === undefined ||
    current.wind_speed_10m === undefined
  ) {
    throw new Error("Open-Meteo response missing current conditions");
  }

  return {
    meta: {
      engine: "BatchSnap Compliance Engine v1.0",
      lat: lat.toFixed(6),
      lon: lon.toFixed(6),
    },
    conditions: {
      temperature_f: current.temperature_2m.toFixed(1),
      relative_humidity_pct: current.relative_humidity_2m.toFixed(0),
      wind_speed_mph: current.wind_speed_10m.toFixed(1),
    },
  };
}
