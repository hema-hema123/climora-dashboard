import { describe, expect, it, mock } from 'bun:test';
import { fetchNASATemperatureData, formatNASADate } from '../lib/api/nasa';
import {
  calculateUHIIntensity,
  calculateVulnerabilityScore,
  classifyHeatSeverity,
  generateHeatZones,
  generateRecommendations,
  INDIAN_CITIES,
  seededRandom,
} from '../lib/data';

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
