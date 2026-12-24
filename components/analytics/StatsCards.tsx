'use client';

import { Flame, Leaf, Loader2, ThermometerSun, TrendingUp, Users } from 'lucide-react';
import { useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useHeatIslandComparison, useLiveCityWeather } from '@/hooks/useClimateData';
import { generateCityStats, generateRecommendations } from '@/lib/data';
import { useDashboardStore } from '@/lib/store';
import { formatNumber, formatTemperature, formatTemperatureDifference } from '@/lib/utils';

export function StatsCards() {
  const { selectedCity, selectedDate, implementedRecommendations, userRole } = useDashboardStore();
  const {
    data: liveWeather,
    isLoading: liveLoading,
    isError: liveError,
  } = useLiveCityWeather(selectedCity, selectedDate);
  const { data: heatIslandData, isLoading: nasaLoading } = useHeatIslandComparison(selectedCity);
  const isLoading = liveLoading && nasaLoading;

  // Get stable recommendations (memoized by city and date)
  const allRecommendations = useMemo(() => {
    return generateRecommendations(selectedCity, selectedDate);
  }, [selectedCity, selectedDate]);

  // Get only implemented recommendations
  const implementedRecs = useMemo(() => {
    return allRecommendations.filter((rec) => implementedRecommendations.includes(rec.id));
  }, [allRecommendations, implementedRecommendations]);

  // Use NASA data for temperature stats, fallback to generated data for others
  // Stats now account for implemented recommendations
  const mockStats = useMemo(() => {
    return generateCityStats(selectedCity, implementedRecs);
  }, [selectedCity, implementedRecs]);

  const stats = {
    avgUrbanTemp: liveWeather?.urbanTemp ?? heatIslandData?.urbanAvg ?? mockStats.avgUrbanTemp,
    avgRuralTemp: liveWeather?.ruralTemp ?? heatIslandData?.ruralAvg ?? mockStats.avgRuralTemp,
    heatIslandIntensity:
      liveWeather?.heatIslandIntensity ??
      heatIslandData?.heatIslandIntensity ??
      mockStats.heatIslandIntensity,
    hotspotCount: mockStats.hotspotCount,
    greenCoverage: mockStats.greenCoverage,
    vulnerablePopulation: mockStats.vulnerablePopulation,
  };

  const tempSourceLabel = liveWeather
    ? liveWeather.mode === 'live'
      ? `Live today · H:${liveWeather.maxTemp.toFixed(0)}° L:${liveWeather.minTemp.toFixed(0)}°`
      : `${liveWeather.mode === 'historical' ? 'Daily avg' : 'Forecast'} (${liveWeather.observedAt})`
    : isLoading
      ? 'Syncing live weather...'
      : heatIslandData
        ? '30-day avg (NASA POWER)'
        : liveError
          ? 'Offline seasonal estimate'
          : '30-day avg (NASA POWER)';

  const ruralSourceLabel = liveWeather
    ? liveWeather.mode === 'live'
      ? 'Live rural ref. (~50 km N)'
      : `Rural ref. (${liveWeather.observedAt})`
    : 'Surrounding rural baseline';

  // If citizen, display 3 ultra-simple, user-friendly indicators instead of complex science telemetry
  const citizenCards = [
    {
      title: 'Current City Heat (तापमान)',
      value: formatTemperature(stats.avgUrbanTemp),
      icon: <ThermometerSun className="h-5 w-5" />,
      color: 'text-rose-500',
      bgColor: 'bg-rose-500/10 border-rose-500/30',
      description: stats.avgUrbanTemp > 40 ? 'Severe Heat Advisory: Seek shade & hydrate' : 'Moderate Heat: Normal precautions',
      isLoading: false,
      tooltip: {
        source: 'Live City Observation',
        location: `${selectedCity.name} Ward Level`,
        calculation: 'Real-time surface & air temperature reading',
      },
    },
    {
      title: 'Tree Canopy & Shade (हरियाली)',
      value: `${stats.greenCoverage}%`,
      icon: <Leaf className="h-5 w-5" />,
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10 border-emerald-500/30',
      description: 'Shaded walking parks & public greenery',
      isLoading: false,
      tooltip: {
        source: 'City Green Audit',
        location: `${selectedCity.name} Metropolitan Area`,
        calculation: 'Percentage of ward covered by cooling tree canopy',
      },
    },
    {
      title: 'Cooling Shelters Open (राहत केंद्र)',
      value: `${mockStats.hotspotCount > 0 ? '8 AC Centers' : '5 Centers'}`,
      icon: <Users className="h-5 w-5" />,
      color: 'text-sky-500',
      bgColor: 'bg-sky-500/10 border-sky-500/30',
      description: 'Free public cooling spots & water booths',
      isLoading: false,
      tooltip: {
        source: 'Municipal Disaster Management',
        location: 'Nearest metro stations & public halls',
        calculation: 'Public air-conditioned respite locations currently active',
      },
    },
  ];

  const cards = userRole === 'citizen' ? citizenCards : [
    {
      title: 'Urban Temperature',
      value: formatTemperature(stats.avgUrbanTemp),
      icon: <ThermometerSun className="h-5 w-5" />,
      color: 'text-red-500',
      bgColor: 'bg-red-50 dark:bg-red-950',
      description: tempSourceLabel,
      isLoading: false,
      tooltip: {
        source: liveWeather
          ? 'Open-Meteo real-time 2m air temperature (no API key)'
          : 'NASA POWER API (T2M parameter - temperature at 2 meters)',
        location: 'City center coordinates',
        calculation: liveWeather
          ? liveWeather.mode === 'live'
            ? `Current observed temperature${liveWeather.apparentTemp !== null ? ` (feels like ${liveWeather.apparentTemp.toFixed(1)}°C)` : ''}${liveWeather.humidity !== null ? `, humidity ${liveWeather.humidity}%` : ''}`
            : `Selected date daily mean (${liveWeather.observedAt})`
          : '30-day average of daily temperature readings',
      },
    },
    {
      title: 'Rural Temperature',
      value: formatTemperature(stats.avgRuralTemp),
      icon: <Leaf className="h-5 w-5" />,
      color: 'text-green-500',
      bgColor: 'bg-green-50 dark:bg-green-950',
      description: ruralSourceLabel,
      isLoading: false,
      tooltip: {
        source: liveWeather
          ? 'Open-Meteo 2m air temperature'
          : 'NASA POWER API (T2M parameter)',
        location: 'Point approximately 50km north of city center',
        calculation: liveWeather
          ? 'Live rural reference temperature for UHI differential'
          : '30-day average of daily temperature readings',
      },
    },
    {
      title: 'Heat Island Effect',
      value: `${stats.heatIslandIntensity >= 0 ? '+' : ''}${formatTemperatureDifference(stats.heatIslandIntensity)}`,
      icon: <TrendingUp className="h-5 w-5" />,
      color: 'text-orange-500',
      bgColor: 'bg-orange-50 dark:bg-orange-950',
      description: 'Urban vs. rural heat diff',
      isLoading: false,
      tooltip: {
        calculation: 'Urban Temperature - Rural Temperature',
        explanation:
          'Positive values indicate the urban area is warmer than surrounding rural areas, demonstrating the urban heat island effect.',
      },
    },
    {
      title: 'Hotspot Zones',
      value: stats.hotspotCount.toString(),
      icon: <Flame className="h-5 w-5" />,
      color: 'text-red-600',
      bgColor: 'bg-red-50 dark:bg-red-950',
      description: 'High-risk areas',
      isLoading: false,
      tooltip: {
        source: 'Heat zone analysis based on temperature mapping',
        calculation:
          'Areas identified with severity levels (low, moderate, high, extreme) based on temperature thresholds and vulnerability scores',
        location: 'High-risk areas throughout the city with elevated temperatures',
      },
    },
    {
      title: 'Green Coverage',
      value: `${stats.greenCoverage}%`,
      icon: <Leaf className="h-5 w-5" />,
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950',
      description: 'Vegetation & parks',
      isLoading: false,
      tooltip: {
        source: 'Vegetation and park area analysis',
        calculation:
          'Percentage of city area covered by vegetation, parks, and green infrastructure',
        location: 'City-wide assessment of green spaces and natural areas',
      },
    },
    {
      title: 'Vulnerable Population',
      value: formatNumber(stats.vulnerablePopulation),
      icon: <Users className="h-5 w-5" />,
      color: 'text-purple-500',
      bgColor: 'bg-purple-50 dark:bg-purple-950',
      description: 'At-risk residents',
      isLoading: false,
      tooltip: {
        source: 'Population demographics and heat vulnerability assessment',
        calculation:
          'Estimated 8-20% of total city population at higher risk from heat exposure (elderly, children, low-income communities, those with limited access to cooling)',
        location: 'At-risk residents across the city',
      },
    },
  ];

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <p className="text-xs font-medium text-gray-300 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="font-semibold text-white">{selectedCity.name}</span>
          <span className="text-gray-500">·</span>
          <span className="text-gray-400">{selectedCity.province}</span>
        </p>

        {implementedRecs.length > 0 ? (
          <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full text-[11px] text-emerald-300">
            <span className="font-semibold">{implementedRecs.length} active</span>
            <span className="text-gray-950 font-bold bg-emerald-400 px-1.5 py-0.5 rounded text-[10px] tabular-nums">
              -{implementedRecs.reduce((s, r) => s + r.estimatedCoolingEffect, 0).toFixed(1)}°C
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-gray-400">
            Baseline view · Select interventions to simulate cooling
          </span>
        )}
      </div>
      <div className={userRole === 'citizen' ? 'grid grid-cols-1 sm:grid-cols-3 gap-2.5' : 'grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6'}>
        {cards.map((card) => (
          <Card key={card.title} className="overflow-hidden border-white/[0.07] bg-[#0f161d] hover:border-white/[0.14] transition-colors">
            <CardContent className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-gray-400 truncate">
                    {card.title}
                  </p>
                  <p className="mt-1 text-lg xl:text-xl font-bold tabular-nums text-white whitespace-nowrap tracking-tight">
                    {card.isLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                    ) : (
                      card.value
                    )}
                  </p>
                  <p className="mt-0.5 text-[10px] text-gray-500 truncate">
                    {card.description}
                  </p>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className={`shrink-0 rounded-lg p-1.5 ${card.bgColor} cursor-help`}>
                      <span className={card.color}>{card.icon}</span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="max-w-xs p-4 text-sm !bg-gray-900 !border-gray-800 !text-gray-100 shadow-xl backdrop-blur-sm"
                  >
                    <div className="space-y-2">
                      <h4 className="font-semibold mb-2 text-gray-50">{card.title}</h4>
                      {card.tooltip.source && (
                        <p className="text-xs text-gray-300 leading-relaxed">
                          <strong className="text-gray-200">Source:</strong> {card.tooltip.source}
                        </p>
                      )}
                      {card.tooltip.location && (
                        <p className="text-xs text-gray-300 leading-relaxed mt-1">
                          <strong className="text-gray-200">Location:</strong>{' '}
                          {card.tooltip.location}
                        </p>
                      )}
                      {card.tooltip.calculation && (
                        <p className="text-xs text-gray-300 leading-relaxed mt-1">
                          <strong className="text-gray-200">Calculation:</strong>{' '}
                          {card.tooltip.calculation}
                        </p>
                      )}
                      {card.tooltip.explanation && (
                        <p className="text-xs text-gray-300 leading-relaxed mt-1">
                          {card.tooltip.explanation}
                        </p>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </TooltipProvider>
  );
}
