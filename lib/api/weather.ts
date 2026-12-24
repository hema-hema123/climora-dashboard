/**
 * Open-Meteo Real-Time & Historical Weather Integration
 * https://open-meteo.com/en/docs
 *
 * Free, no API key required. Returns current 2m air temperature matching
 * standard weather reports (e.g., Google Weather) and historical daily means
 * when the user inspects past dates.
 */

export interface LiveCityWeather {
  urbanTemp: number; // °C (current or selected-date daily mean)
  ruralTemp: number; // °C (point ~50km north of city center)
  heatIslandIntensity: number; // °C (urban - rural)
  maxTemp: number; // °C
  minTemp: number; // °C
  apparentTemp: number | null; // °C (current feels-like, live mode only)
  humidity: number | null; // % (live mode only)
  observedAt: string; // ISO string or YYYY-MM-DD
  mode: 'live' | 'historical' | 'forecast';
  source: 'open-meteo';
}

interface OpenMeteoPointResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
  };
  daily?: {
    time?: string[];
    temperature_2m_mean?: Array<number | null>;
    temperature_2m_max?: Array<number | null>;
    temperature_2m_min?: Array<number | null>;
  };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSameLocalDate(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export interface LiveHeatGridPoint {
  lat: number;
  lng: number;
  temperature: number;
  maxTemperature: number;
  minTemperature: number;
  mode: LiveCityWeather['mode'];
}

function diffDaysFromToday(requestedDate: string, todayStr: string): number {
  const req = new Date(`${requestedDate}T00:00:00Z`).getTime();
  const tod = new Date(`${todayStr}T00:00:00Z`).getTime();
  return Math.round((tod - req) / 86400000);
}

function resolveOpenMeteoDailyUrl(
  coords: string,
  requestedDate: string,
  todayStr: string,
): { url: string; mode: LiveCityWeather['mode'] } {
  if (requestedDate === todayStr) {
    return {
      mode: 'live',
      url: `https://api.open-meteo.com/v1/forecast?${coords}&current=temperature_2m,apparent_temperature,relative_humidity_2m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`,
    };
  }

  const daysAgo = diffDaysFromToday(requestedDate, todayStr);

  if (daysAgo > 0 && daysAgo <= 90) {
    // Open-Meteo Forecast API serves the recent ~90 days with zero archive lag.
    return {
      mode: 'historical',
      url: `https://api.open-meteo.com/v1/forecast?${coords}&start_date=${requestedDate}&end_date=${requestedDate}&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min&timezone=auto`,
    };
  }

  if (daysAgo > 90) {
    return {
      mode: 'historical',
      url: `https://archive-api.open-meteo.com/v1/archive?${coords}&start_date=${requestedDate}&end_date=${requestedDate}&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min&timezone=auto`,
    };
  }

  // Future forecast date
  return {
    mode: 'forecast',
    url: `https://api.open-meteo.com/v1/forecast?${coords}&start_date=${requestedDate}&end_date=${requestedDate}&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min&timezone=auto`,
  };
}

/**
 * Fetch real-time or selected-date weather for a city center and rural reference (~50km north).
 */
export async function fetchOpenMeteoCityWeather(
  lat: number,
  lng: number,
  dateStr?: string,
): Promise<LiveCityWeather> {
  const ruralLat = lat + 0.45; // ~50 km north
  const todayStr = formatIsoDate(new Date());
  const requestedDate = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : todayStr;
  const isPast = requestedDate < todayStr;

  // Batched two-location query: [urban, rural]
  const coords = `latitude=${lat.toFixed(4)},${ruralLat.toFixed(4)}&longitude=${lng.toFixed(4)},${lng.toFixed(4)}`;
  const { url, mode } = resolveOpenMeteoDailyUrl(coords, requestedDate, todayStr);

  const response = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    next: { revalidate: isPast ? 86400 : 300 },
  });

  if (!response.ok) {
    throw new Error(`Open-Meteo API error: ${response.status}`);
  }

  const raw = (await response.json()) as OpenMeteoPointResponse[] | OpenMeteoPointResponse;
  const points = Array.isArray(raw) ? raw : [raw];
  const urban = points[0];
  const rural = points[1];

  if (!urban) {
    throw new Error('Open-Meteo returned no urban location data');
  }

  if (mode === 'live') {
    const urbanTemp = urban.current?.temperature_2m;
    if (typeof urbanTemp !== 'number' || !Number.isFinite(urbanTemp)) {
      throw new Error('Open-Meteo returned invalid current urban temperature');
    }
    const ruralTemp =
      typeof rural?.current?.temperature_2m === 'number' &&
      Number.isFinite(rural.current.temperature_2m)
        ? rural.current.temperature_2m
        : urbanTemp - 1.5;

    const maxTemp =
      typeof urban.daily?.temperature_2m_max?.[0] === 'number'
        ? urban.daily.temperature_2m_max[0]
        : urbanTemp;
    const minTemp =
      typeof urban.daily?.temperature_2m_min?.[0] === 'number'
        ? urban.daily.temperature_2m_min[0]
        : urbanTemp;

    return {
      urbanTemp: round1(urbanTemp),
      ruralTemp: round1(ruralTemp),
      heatIslandIntensity: round1(urbanTemp - ruralTemp),
      maxTemp: round1(maxTemp),
      minTemp: round1(minTemp),
      apparentTemp:
        typeof urban.current?.apparent_temperature === 'number'
          ? round1(urban.current.apparent_temperature)
          : null,
      humidity:
        typeof urban.current?.relative_humidity_2m === 'number'
          ? Math.round(urban.current.relative_humidity_2m)
          : null,
      observedAt: urban.current?.time ?? new Date().toISOString(),
      mode: 'live',
      source: 'open-meteo',
    };
  }

  // Historical or forecast daily data
  const urbanMean = urban.daily?.temperature_2m_mean?.[0];
  const urbanMax = urban.daily?.temperature_2m_max?.[0];
  const urbanMin = urban.daily?.temperature_2m_min?.[0];

  const derivedUrban =
    typeof urbanMean === 'number' && Number.isFinite(urbanMean)
      ? urbanMean
      : typeof urbanMax === 'number' && typeof urbanMin === 'number'
        ? (urbanMax + urbanMin) / 2
        : null;

  if (derivedUrban === null) {
    throw new Error(`Open-Meteo returned no daily temperature for ${requestedDate}`);
  }

  const ruralMean = rural?.daily?.temperature_2m_mean?.[0];
  const ruralMax = rural?.daily?.temperature_2m_max?.[0];
  const ruralMin = rural?.daily?.temperature_2m_min?.[0];
  const derivedRural =
    typeof ruralMean === 'number' && Number.isFinite(ruralMean)
      ? ruralMean
      : typeof ruralMax === 'number' && typeof ruralMin === 'number'
        ? (ruralMax + ruralMin) / 2
        : derivedUrban - 1.5;

  return {
    urbanTemp: round1(derivedUrban),
    ruralTemp: round1(derivedRural),
    heatIslandIntensity: round1(derivedUrban - derivedRural),
    maxTemp: round1(typeof urbanMax === 'number' ? urbanMax : derivedUrban),
    minTemp: round1(typeof urbanMin === 'number' ? urbanMin : derivedUrban),
    apparentTemp: null,
    humidity: null,
    observedAt: urban.daily?.time?.[0] ?? requestedDate,
    mode,
    source: 'open-meteo',
  };
}

/**
 * Fetch a real batched grid of temperatures around a city center for the selected date.
 * Uses a single Open-Meteo request (much faster and fresher than 25 NASA POWER calls).
 */
export async function fetchOpenMeteoHeatGrid(
  centerLat: number,
  centerLng: number,
  dateStr?: string,
  gridSize: number = 5,
): Promise<LiveHeatGridPoint[]> {
  const safeSize = Math.min(7, Math.max(3, Math.floor(gridSize)));
  const spread = 0.08; // covers city neighborhoods smoothly (~8-9 km radius)
  const half = (safeSize - 1) / 2;
  const gridCoords: Array<{ lat: number; lng: number }> = [];

  for (let i = 0; i < safeSize; i++) {
    for (let j = 0; j < safeSize; j++) {
      const lat = centerLat + (i - half) * (spread / half);
      const lng = centerLng + (j - half) * (spread / half) * 1.15;
      gridCoords.push({ lat, lng });
    }
  }

  const lats = gridCoords.map((p) => p.lat.toFixed(4)).join(',');
  const lngs = gridCoords.map((p) => p.lng.toFixed(4)).join(',');
  const todayStr = formatIsoDate(new Date());
  const requestedDate = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : todayStr;
  const isPast = requestedDate < todayStr;
  const { url, mode } = resolveOpenMeteoDailyUrl(
    `latitude=${lats}&longitude=${lngs}`,
    requestedDate,
    todayStr,
  );

  const response = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    next: { revalidate: isPast ? 86400 : 300 },
  });

  if (!response.ok) {
    throw new Error(`Open-Meteo grid error: ${response.status}`);
  }

  const raw = (await response.json()) as OpenMeteoPointResponse[] | OpenMeteoPointResponse;
  const list = Array.isArray(raw) ? raw : [raw];

  const results: LiveHeatGridPoint[] = [];
  for (let idx = 0; idx < gridCoords.length; idx++) {
    const point = list[idx];
    const coord = gridCoords[idx];
    if (!point) continue;

    if (mode === 'live') {
      const temp = point.current?.temperature_2m;
      if (typeof temp !== 'number' || !Number.isFinite(temp)) continue;
      const maxT = point.daily?.temperature_2m_max?.[0];
      const minT = point.daily?.temperature_2m_min?.[0];
      results.push({
        lat: coord.lat,
        lng: coord.lng,
        temperature: round1(temp),
        maxTemperature: typeof maxT === 'number' ? round1(maxT) : round1(temp),
        minTemperature: typeof minT === 'number' ? round1(minT) : round1(temp),
        mode,
      });
    } else {
      const meanT = point.daily?.temperature_2m_mean?.[0];
      const maxT = point.daily?.temperature_2m_max?.[0];
      const minT = point.daily?.temperature_2m_min?.[0];
      const resolvedTemp =
        typeof meanT === 'number' && Number.isFinite(meanT)
          ? meanT
          : typeof maxT === 'number' && typeof minT === 'number'
            ? (maxT + minT) / 2
            : null;
      if (resolvedTemp === null) continue;
      results.push({
        lat: coord.lat,
        lng: coord.lng,
        temperature: round1(resolvedTemp),
        maxTemperature: typeof maxT === 'number' ? round1(maxT) : round1(resolvedTemp),
        minTemperature: typeof minT === 'number' ? round1(minT) : round1(resolvedTemp),
        mode,
      });
    }
  }

  if (results.length === 0) {
    throw new Error(`Open-Meteo returned no grid data for ${requestedDate}`);
  }

  return results;
}
