import { db } from "./db";

interface WeatherDay {
  date: string;
  tempMax: number;
  tempMin: number;
  weatherCode: number;
}

export interface WeatherData {
  location: string;
  units: "fahrenheit" | "celsius";
  currentTemp: number;
  apparentTemp: number;
  windSpeed: number;
  weatherCode: number;
  daily: WeatherDay[];
  source: string;
}

let cachedWeather: { data: WeatherData; fetchedAt: number; key: string } | null = null;
const CACHE_TTL_MS = 15 * 60 * 1000;

function getSetting(key: string, fallback: string): string {
  const row = db.query("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | null;
  return row?.value?.trim() || fallback;
}

export async function handleGetWeather(_req: Request): Promise<Response> {
  const lat = getSetting("weather_lat", "40.7128");
  const lon = getSetting("weather_lon", "-74.0060");
  const location = getSetting("weather_location", "Local");
  const unitsRaw = getSetting("weather_units", "fahrenheit").toLowerCase();
  const units: "fahrenheit" | "celsius" = unitsRaw === "celsius" ? "celsius" : "fahrenheit";
  const cacheKey = `${lat},${lon},${units},${location}`;

  if (cachedWeather && cachedWeather.key === cacheKey && Date.now() - cachedWeather.fetchedAt < CACHE_TTL_MS) {
    return Response.json(cachedWeather.data);
  }

  try {
    const apiUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}` +
      `&longitude=${encodeURIComponent(lon)}` +
      `&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m` +
      `&daily=temperature_2m_max,temperature_2m_min,weather_code` +
      `&temperature_unit=${units}&wind_speed_unit=mph&timezone=auto&forecast_days=5`;

    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const json = (await res.json()) as any;

    const daily: WeatherDay[] = (json.daily?.time || []).map((date: string, i: number) => ({
      date,
      tempMax: Math.round(json.daily.temperature_2m_max?.[i] ?? 0),
      tempMin: Math.round(json.daily.temperature_2m_min?.[i] ?? 0),
      weatherCode: json.daily.weather_code?.[i] ?? 0,
    }));

    const data: WeatherData = {
      location,
      units,
      currentTemp: Math.round(json.current?.temperature_2m ?? 0),
      apparentTemp: Math.round(json.current?.apparent_temperature ?? 0),
      windSpeed: Math.round(json.current?.wind_speed_10m ?? 0),
      weatherCode: json.current?.weather_code ?? 0,
      daily,
      source: "Open-Meteo",
    };

    cachedWeather = { data, fetchedAt: Date.now(), key: cacheKey };
    return Response.json(data);
  } catch {
    if (cachedWeather) {
      return Response.json({ ...cachedWeather.data, source: "Cached" });
    }
    return Response.json({
      location,
      units,
      currentTemp: 72,
      apparentTemp: 72,
      windSpeed: 5,
      weatherCode: 1,
      daily: [],
      source: "Offline Fallback",
    } satisfies WeatherData);
  }
}
