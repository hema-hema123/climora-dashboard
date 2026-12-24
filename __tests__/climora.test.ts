import { describe, expect, it, mock } from 'bun:test';
import {
  buildFallbackInsights,
  buildFallbackOptimization,
  parseGeminiJsonResponse,
  parseGeminiOptimizeResponse,
  resolveGeminiEndpoint,
} from '../lib/ai-insights';
import { fetchNASATemperatureData, formatNASADate } from '../lib/api/nasa';
import {
  fetchOpenMeteoCityWeather,
  fetchOpenMeteoHeatGrid,
  formatIsoDate,
} from '../lib/api/weather';
import {
  calculateUHIIntensity,
  calculateVulnerabilityScore,
  classifyHeatSeverity,
  generateHeatZones,
  generateRecommendations,
  generateUHIDotGrid,
  getSeasonalBaselineTemp,
  getUHIIntensityColor,
  INDIAN_CITIES,
  seededRandom,
} from '../lib/data';
import { getThermalColor, getThermalLabel } from '../lib/utils';

describe('Climora Core Computational Routines (Table 6.4)', () => {
  // UT-01: fetchNASATemperatureData returns valid TemperatureData objects
  it('UT-01: fetchNASATemperatureData returns TemperatureData list for valid coords', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = mock(async () =>
      new Response(
        JSON.stringify({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [77.209, 28.6139] },
          properties: {
            parameter: {
              T2M: { '20261117': 25.4, '20261118': 26.1 },
              T2M_MAX: { '20261117': 30.2, '20261118': 31.0 },
              T2M_MIN: { '20261117': 18.5, '20261118': 19.2 },
            },
          },
        }),
        { status: 200 },
      ),
    ) as unknown as typeof fetch;

    try {
      const result = await fetchNASATemperatureData(28.6139, 77.209, '20261117', '20261118');
      expect(result.length).toBe(2);
      expect(result[0]).toEqual({
        date: '20261117',
        temperature: 25.4,
        maxTemperature: 30.2,
        minTemperature: 18.5,
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  // UT-02: fetchNASATemperatureData filters -999 sentinel values
  it('UT-02: fetchNASATemperatureData filters -999 missing entries', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = mock(async () =>
      new Response(
        JSON.stringify({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [77.209, 28.6139] },
          properties: {
            parameter: {
              T2M: { '20261117': -999, '20261118': 26.5 },
              T2M_MAX: { '20261117': -999, '20261118': -999 },
              T2M_MIN: { '20261117': -999, '20261118': 19.0 },
            },
          },
        }),
        { status: 200 },
      ),
    ) as unknown as typeof fetch;

    try {
      const result = await fetchNASATemperatureData(28.6139, 77.209, '20261117', '20261118');
      expect(result.length).toBe(1);
      expect(result[0].date).toBe('20261118');
      expect(result[0].temperature).toBe(26.5);
      expect(result[0].maxTemperature).toBe(26.5);
      expect(result[0].minTemperature).toBe(19.0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  // UT-03: seededRandom produces deterministic output
  it('UT-03: seededRandom produces identical sequences for the same seed', () => {
    const rng1 = seededRandom('delhi');
    const rng2 = seededRandom('delhi');
    expect([rng1(), rng1(), rng1()]).toEqual([rng2(), rng2(), rng2()]);
  });

  // UT-04: generateHeatZones is deterministic for same city and date
  it('UT-04: generateHeatZones returns identical zones sorted by temperature desc', () => {
    const delhi = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
    const date = new Date(2026, 6, 15);
    const z1 = generateHeatZones(delhi, date);
    const z2 = generateHeatZones(delhi, date);
    expect(z1.length).toBe(6);
    expect(z1).toEqual(z2);
    for (let i = 1; i < z1.length; i++) {
      expect(z1[i - 1].avgTemperature).toBeGreaterThanOrEqual(z1[i].avgTemperature);
    }
  });

  // UT-05: generateRecommendations returns 8 valid prioritized recommendations
  it('UT-05: generateRecommendations returns 8 recommendations for delhi', () => {
    const delhi = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
    const recs = generateRecommendations(delhi, new Date(2026, 6, 15));
    expect(recs.length).toBe(8);
    const validPriorities = new Set(['critical', 'high', 'medium', 'low']);
    for (const r of recs) {
      expect(validPriorities.has(r.priority)).toBe(true);
      expect(r.estimatedCost).toBeGreaterThan(0);
      expect(r.benefitScore).toBeGreaterThanOrEqual(0);
      expect(r.benefitScore).toBeLessThanOrEqual(100);
    }
  });

  // UT-06: formatNASADate formats YYYYMMDD
  it('UT-06: formatNASADate returns 20261118 for 2026-11-18', () => {
    expect(formatNASADate(new Date(2026, 10, 18))).toBe('20261118');
  });
});

describe('Report Mathematical Equations & Coverage', () => {
  it('Equation 4.1: calculateUHIIntensity guards against null/empty/-999', () => {
    expect(calculateUHIIntensity([34, 36], [30, 32])).toBe(4);
    expect(calculateUHIIntensity([30, -999], [32, -999])).toBe(-2);
    expect(calculateUHIIntensity([], [30])).toBe(0);
    expect(calculateUHIIntensity(null, undefined)).toBe(0);
  });

  it('Equation 4.2: classifyHeatSeverity matches IMD/NDMA thresholds', () => {
    expect(classifyHeatSeverity(44)).toBe('extreme');
    expect(classifyHeatSeverity(46.2)).toBe('extreme');
    expect(classifyHeatSeverity(43.9)).toBe('high');
    expect(classifyHeatSeverity(40)).toBe('high');
    expect(classifyHeatSeverity(39.9)).toBe('moderate');
    expect(classifyHeatSeverity(36)).toBe('moderate');
    expect(classifyHeatSeverity(35.9)).toBe('low');
    expect(classifyHeatSeverity(22)).toBe('low');
  });

  it('Equation 4.3: calculateVulnerabilityScore matches weighted formula', () => {
    // Tmax=48 -> 1.0, NDVI=0 -> 1.0, albedo=0 -> 1.0 => 100
    expect(calculateVulnerabilityScore(48, 0, 0)).toBe(100);
    // Tmax=32 -> 0.0, NDVI=1 -> 0.0, albedo=1 -> 0.0 => 0
    expect(calculateVulnerabilityScore(32, 1, 1)).toBe(0);
    // Tmax=40 -> 0.5*0.5=0.25, NDVI=0.5 -> 0.3*0.5=0.15, albedo=0.5 -> 0.2*0.5=0.10 => 50
    expect(calculateVulnerabilityScore(40, 0.5, 0.5)).toBe(50);
  });

  it('Table 7.2: Supports 100+ Indian cities', () => {
    expect(INDIAN_CITIES.length).toBeGreaterThanOrEqual(100);
  });
});

describe('AI Insights Helpers', () => {
  it('buildFallbackInsights generates grounded offline analysis for a city', () => {
    const delhi = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
    const zones = generateHeatZones(delhi, new Date(2026, 6, 15));
    const recs = generateRecommendations(delhi, new Date(2026, 6, 15));
    const result = buildFallbackInsights({
      city: delhi,
      stats: {
        avgUrbanTemp: 41.2,
        avgRuralTemp: 36.8,
        heatIslandIntensity: 4.4,
        hotspotCount: 6,
        greenCoverage: 14.2,
        vulnerablePopulation: 1200000,
      },
      heatZones: zones,
      recommendations: recs,
      mode: 'report',
      focusQuestion: 'Prioritize schools',
    });

    expect(result.source).toBe('fallback');
    expect(result.summary).toContain('Delhi');
    expect(result.summary).toContain('Prioritize schools');
    expect(result.topActions.length).toBe(3);
    expect(result.policyNote.length).toBeGreaterThan(20);
  });

  it('parseGeminiJsonResponse parses fenced JSON and rejects invalid payloads', () => {
    const valid = parseGeminiJsonResponse(
      '```json\n{"summary":"Test summary.","topActions":[{"title":"Action 1","rationale":"Reason 1","expectedImpact":"-1.5°C"}],"policyNote":"Deploy in phases."}\n```',
    );
    expect(valid).not.toBeNull();
    expect(valid?.summary).toBe('Test summary.');
    expect(valid?.topActions.length).toBe(1);
    expect(valid?.policyNote).toBe('Deploy in phases.');

    expect(parseGeminiJsonResponse('not json')).toBeNull();
    expect(parseGeminiJsonResponse('{"summary":"Missing fields"}')).toBeNull();
  });

  it('resolveGeminiEndpoint routes AQ. keys to Vertex AI Express and standard keys to AI Studio', () => {
    const vertex = resolveGeminiEndpoint('AQ.exampleKey', 'gemini-2.5-flash');
    expect(vertex.providerLabel).toBe('Vertex AI Express');
    expect(vertex.endpoint).toBe(
      'https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent',
    );

    const studio = resolveGeminiEndpoint('AIzaExampleKey', 'gemini-2.5-flash');
    expect(studio.providerLabel).toBe('Gemini API');
    expect(studio.endpoint).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    );
  });

  it('buildFallbackOptimization and parseGeminiOptimizeResponse snap sliders cleanly', () => {
    const delhi = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
    const zones = generateHeatZones(delhi, new Date(2026, 6, 15));
    const fallback = buildFallbackOptimization({
      mode: 'optimize',
      city: delhi,
      stats: {
        avgUrbanTemp: 41.2,
        avgRuralTemp: 36.8,
        heatIslandIntensity: 4.4,
        hotspotCount: 6,
        greenCoverage: 12.5,
        vulnerablePopulation: 2500000,
      },
      heatZones: zones,
      currentPlan: { treeCanopyBoost: 25, coolRoofsPercent: 30, waterMistingUnits: 12 },
    });

    expect(fallback.treeCanopyBoost).toBe(45);
    expect(fallback.coolRoofsPercent).toBe(60);
    expect(fallback.waterMistingUnits).toBe(22);

    const parsed = parseGeminiOptimizeResponse(
      '```json\n{"treeCanopyBoost":99,"coolRoofsPercent":42,"waterMistingUnits":17,"reasoning":"Balanced mix."}\n```',
    );
    expect(parsed).toEqual({
      treeCanopyBoost: 60,
      coolRoofsPercent: 40,
      waterMistingUnits: 18,
      reasoning: 'Balanced mix.',
    });
    expect(parseGeminiOptimizeResponse('invalid')).toBeNull();
  });
});

describe('Live Weather & Anchored Heat Zones', () => {
  it('generateHeatZones anchors zone temperatures cleanly to live baselineTemp', () => {
    const blr = INDIAN_CITIES.find((c) => c.id === 'bengaluru')!;
    const decDate = new Date(2026, 11, 24);
    const liveZones = generateHeatZones(blr, decDate, 22.0, 26.0);
    expect(liveZones.length).toBe(6);
    for (const z of liveZones) {
      expect(z.avgTemperature).toBeGreaterThanOrEqual(21.0);
      expect(z.avgTemperature).toBeLessThanOrEqual(25.5);
    }

    const seasonalDec = getSeasonalBaselineTemp(blr, decDate);
    expect(seasonalDec).toBeGreaterThanOrEqual(19);
    expect(seasonalDec).toBeLessThanOrEqual(26);
  });

  it('fetchOpenMeteoCityWeather parses live two-location Open-Meteo response', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = mock(async () =>
      new Response(
        JSON.stringify([
          {
            current: {
              time: '2026-12-24T10:00',
              temperature_2m: 22.4,
              apparent_temperature: 23.1,
              relative_humidity_2m: 58,
            },
            daily: {
              time: ['2026-12-24'],
              temperature_2m_max: [27.2],
              temperature_2m_min: [16.5],
            },
          },
          {
            current: {
              time: '2026-12-24T10:00',
              temperature_2m: 20.6,
            },
          },
        ]),
        { status: 200 },
      ),
    ) as unknown as typeof fetch;

    try {
      const todayStr = formatIsoDate(new Date());
      const weather = await fetchOpenMeteoCityWeather(12.9716, 77.5946, todayStr);
      expect(weather.mode).toBe('live');
      expect(weather.urbanTemp).toBe(22.4);
      expect(weather.ruralTemp).toBe(20.6);
      expect(weather.heatIslandIntensity).toBe(1.8);
      expect(weather.maxTemp).toBe(27.2);
      expect(weather.minTemp).toBe(16.5);
      expect(weather.humidity).toBe(58);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('routes recent past dates to Open-Meteo forecast API and parses batched 3x3 heat grid', async () => {
    const originalFetch = globalThis.fetch;
    const requestedUrls: string[] = [];
    globalThis.fetch = mock(async (input: string | URL) => {
      const url = String(input);
      requestedUrls.push(url);
      if (url.includes('daily=temperature_2m_mean') && url.split('latitude=')[1].split('&')[0].split(',').length === 9) {
        return new Response(
          JSON.stringify(
            Array.from({ length: 9 }, (_, i) => ({
              daily: {
                time: ['2026-12-23'],
                temperature_2m_mean: [21 + i * 0.2],
                temperature_2m_max: [26 + i * 0.2],
                temperature_2m_min: [16 + i * 0.2],
              },
            })),
          ),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify([
          {
            daily: {
              time: ['2026-12-23'],
              temperature_2m_mean: [21.5],
              temperature_2m_max: [26.8],
              temperature_2m_min: [16.2],
            },
          },
          {
            daily: {
              time: ['2026-12-23'],
              temperature_2m_mean: [19.8],
              temperature_2m_max: [25.0],
              temperature_2m_min: [14.9],
            },
          },
        ]),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    try {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yStr = formatIsoDate(yesterday);

      const cityWeather = await fetchOpenMeteoCityWeather(12.9716, 77.5946, yStr);
      expect(cityWeather.mode).toBe('historical');
      expect(requestedUrls[0]).toContain('api.open-meteo.com/v1/forecast');
      expect(cityWeather.urbanTemp).toBe(21.5);

      const grid = await fetchOpenMeteoHeatGrid(12.9716, 77.5946, yStr, 3);
      expect(grid.length).toBe(9);
      expect(grid[0].temperature).toBe(21);
      expect(grid[8].temperature).toBe(22.6);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('getThermalColor maps real temperatures accurately (18°C cool blue, 45°C dark red)', () => {
    expect(getThermalColor(10)).toBe('#1e40af');
    expect(getThermalColor(15)).toBe('#2563eb');
    expect(getThermalColor(18)).toBe('#06b6d4');
    expect(getThermalColor(21)).toBe('#14b8a6');
    expect(getThermalColor(23)).toBe('#22c55e');
    expect(getThermalColor(25)).toBe('#84cc16');
    expect(getThermalColor(27)).toBe('#facc15');
    expect(getThermalColor(30)).toBe('#f59e0b');
    expect(getThermalColor(34)).toBe('#f97316');
    expect(getThermalColor(39)).toBe('#dc2626');
    expect(getThermalColor(44)).toBe('#7f1d1d');
    expect(getThermalColor(46)).toBe('#7f1d1d');
    // Distinct colors across a small Bengaluru December range (21.5 vs 23.3 vs 24.7°C)
    expect(getThermalColor(21.5)).not.toBe(getThermalColor(23.3));
    expect(getThermalColor(23.3)).not.toBe(getThermalColor(24.7));
    expect(getThermalLabel(18)).toBe('Cool');
    expect(getThermalLabel(23)).toBe('Mild');
    expect(getThermalLabel(35)).toBe('Hot');
    expect(getThermalLabel(44.5)).toBe('Extreme');
  });

  it('generateUHIDotGrid creates radial green->yellow->orange->red UHI matrix anchored to live temp', () => {
    const blr = INDIAN_CITIES.find((c) => c.id === 'bengaluru')!;
    const zones = generateHeatZones(blr, new Date(2026, 11, 24), 22.0, 26.5);
    const grid = generateUHIDotGrid(blr, zones, 22.0, 19.5, 13);

    expect(grid.length).toBe(169);
    const bands = new Set(grid.map((p) => p.band));
    expect(bands.has('Cool Outskirts')).toBe(true);
    expect(bands.has('Mild')).toBe(true);
    expect(bands.has('Warm Urban')).toBe(true);
    expect(bands.has('Hotspot Core')).toBe(true);

    // Colors match screenshot green -> yellow -> orange -> red progression
    expect(getUHIIntensityColor(0)).toBe('#22c55e');
    expect(getUHIIntensityColor(0.52)).toBe('#facc15');
    expect(getUHIIntensityColor(0.74)).toBe('#f97316');
    expect(getUHIIntensityColor(1)).toBe('#dc2626');

    // Anchored realistically to Bengaluru's 22°C live weather (never 44°C)
    const maxTemp = Math.max(...grid.map((p) => p.temperature));
    const minTemp = Math.min(...grid.map((p) => p.temperature));
    expect(minTemp).toBeGreaterThanOrEqual(19);
    expect(maxTemp).toBeLessThanOrEqual(27);
  });
});
