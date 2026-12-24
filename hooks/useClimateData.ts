'use client';

import { useQuery } from '@tanstack/react-query';
import {
  fetchNASAHeatGrid,
  fetchNASAMonthlyData,
  fetchNASATemperatureData,
  formatNASADate,
} from '@/lib/api/nasa';
import { formatIsoDate, type LiveCityWeather, type LiveHeatGridPoint } from '@/lib/api/weather';
import { calculateUHIIntensity } from '@/lib/data';
import type { City, HeatDataPoint } from '@/types';

/**
 * Hook to fetch real-time current weather (for today) or selected-date daily
 * temperature (for past/future dates) via Open-Meteo proxy (/api/weather).
 */
export function useLiveCityWeather(city: City, date: Date = new Date()) {
  const dateStr = formatIsoDate(date);
  const isToday = dateStr === formatIsoDate(new Date());

  return useQuery<LiveCityWeather>({
    queryKey: ['live-city-weather', city.id, dateStr],
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: String(city.coordinates[0]),
        lng: String(city.coordinates[1]),
        date: dateStr,
      });
      const response = await fetch(`/api/weather?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Weather endpoint error: ${response.status}`);
      }
      return (await response.json()) as LiveCityWeather;
    },
    staleTime: isToday ? 1000 * 60 * 5 : 1000 * 60 * 60 * 6,
    retry: 1,
  });
}

/**
 * Hook to fetch a real 5x5 batched temperature grid from Open-Meteo for the
 * selected city and date (works for today, recent past dates, and archive dates).
 */
export function useLiveHeatGrid(city: City, date: Date = new Date(), gridSize: number = 5) {
  const dateStr = formatIsoDate(date);
  const isToday = dateStr === formatIsoDate(new Date());

  return useQuery<LiveHeatGridPoint[]>({
    queryKey: ['live-heat-grid', city.id, dateStr, gridSize],
    queryFn: async () => {
      const params = new URLSearchParams({
        type: 'grid',
        lat: String(city.coordinates[0]),
        lng: String(city.coordinates[1]),
        date: dateStr,
        gridSize: String(gridSize),
      });
      const response = await fetch(`/api/weather?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Weather grid endpoint error: ${response.status}`);
      }
      const data = (await response.json()) as { points?: LiveHeatGridPoint[] };
      return data.points ?? [];
    },
    staleTime: isToday ? 1000 * 60 * 5 : 1000 * 60 * 60 * 6,
    retry: 1,
  });
}

/**
 * Hook to fetch daily temperature data from NASA POWER API
 */
export function useNASADailyTemperature(city: City, days: number = 30) {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  return useQuery({
    queryKey: ['nasa-daily-temp', city.id, days],
    queryFn: async () => {
      const data = await fetchNASATemperatureData(
        city.coordinates[0],
        city.coordinates[1],
        formatNASADate(startDate),
        formatNASADate(endDate),
      );
      return data;
    },
    staleTime: 1000 * 60 * 60, // 1 hour
    retry: 2,
  });
}

/**
 * Hook to fetch monthly temperature averages from NASA POWER API
 */
export function useNASAMonthlyTemperature(city: City, year?: number) {
  const targetYear = year || new Date().getFullYear() - 1; // Use last year for complete data

  return useQuery({
    queryKey: ['nasa-monthly-temp', city.id, targetYear],
    queryFn: async () => {
      const data = await fetchNASAMonthlyData(city.coordinates[0], city.coordinates[1], targetYear);
      return data;
    },
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
    retry: 2,
  });
}

/**
 * Hook to fetch temperature comparison data (urban point vs nearby rural point)
 * Simulates heat island effect by comparing city center to a point 50km away
 */
export function useHeatIslandComparison(city: City) {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30);

  // Rural offset (approximately 50km north)
  const ruralLat = city.coordinates[0] + 0.45;
  const ruralLon = city.coordinates[1];

  return useQuery({
    queryKey: ['heat-island-comparison', city.id],
    queryFn: async () => {
      const [urbanData, ruralData] = await Promise.all([
        fetchNASATemperatureData(
          city.coordinates[0],
          city.coordinates[1],
          formatNASADate(startDate),
          formatNASADate(endDate),
        ),
        fetchNASATemperatureData(
          ruralLat,
          ruralLon,
          formatNASADate(startDate),
          formatNASADate(endDate),
        ),
      ]);

      // Calculate averages with division-by-zero guards
      const urbanAvg =
        urbanData.length > 0
          ? urbanData.reduce((sum, d) => sum + d.temperature, 0) / urbanData.length
          : 0;
      const ruralAvg =
        ruralData.length > 0
          ? ruralData.reduce((sum, d) => sum + d.temperature, 0) / ruralData.length
          : 0;
      const heatIslandIntensity = calculateUHIIntensity(
        urbanData.map((d) => d.temperature),
        ruralData.map((d) => d.temperature),
      );

      // Create comparison timeline
      const comparison = urbanData.map((urban) => {
        const rural = ruralData.find((r) => r.date === urban.date);
        return {
          date: urban.date,
          urban: urban.temperature,
          rural: rural?.temperature || urban.temperature - 2,
          differential: urban.temperature - (rural?.temperature || urban.temperature - 2),
        };
      });

      return {
        urbanAvg: Math.round(urbanAvg * 10) / 10,
        ruralAvg: Math.round(ruralAvg * 10) / 10,
        heatIslandIntensity: Math.round(heatIslandIntensity * 10) / 10,
        comparison,
      };
    },
    staleTime: 1000 * 60 * 60, // 1 hour
    retry: 2,
  });
}

/**
 * Hook to fetch NASA POWER temperature grid for the heatmap (grid of points around city center).
 * Returns HeatDataPoint[] for use with the map heat layer.
 */
export function useNASAHeatGrid(city: City, date: Date, gridSize: number = 5) {
  const dateStr = formatNASADate(date);

  return useQuery({
    queryKey: ['nasa-heat-grid', city.id, dateStr, gridSize],
    queryFn: async () => {
      const grid = await fetchNASAHeatGrid(
        city.coordinates[0],
        city.coordinates[1],
        dateStr,
        gridSize,
      );
      return grid.map(
        (p): HeatDataPoint => ({
          lat: p.lat,
          lng: p.lng,
          temperature: Math.round(p.temperature * 10) / 10,
          surfaceTemperature: Math.round((p.temperature + 2) * 10) / 10,
          ndvi: 0.3,
          albedo: 0.2,
          landUse: 'residential',
        }),
      );
    },
    staleTime: 1000 * 60 * 60, // 1 hour
    retry: 2,
  });
}

/**
 * Calculate climate statistics from NASA data
 */
export function useClimateStats(city: City) {
  const { data: monthlyData, isLoading: monthlyLoading } = useNASAMonthlyTemperature(city);
  const { data: heatIsland, isLoading: heatIslandLoading } = useHeatIslandComparison(city);

  const isLoading = monthlyLoading || heatIslandLoading;

  const stats = {
    avgUrbanTemp: heatIsland?.urbanAvg || 0,
    avgRuralTemp: heatIsland?.ruralAvg || 0,
    heatIslandIntensity: heatIsland?.heatIslandIntensity || 0,
    maxTemp: monthlyData ? Math.max(...monthlyData.map((m) => m.maxTemp)) : 0,
    minTemp: monthlyData ? Math.min(...monthlyData.map((m) => m.minTemp)) : 0,
    yearlyAvg: monthlyData
      ? Math.round((monthlyData.reduce((sum, m) => sum + m.avgTemp, 0) / monthlyData.length) * 10) /
        10
      : 0,
  };

  return { stats, isLoading };
}
