'use client';

import { Sparkles, X } from 'lucide-react';
import { useMemo } from 'react';
import { useLiveCityWeather } from '@/hooks/useClimateData';
import { generateCityStats, generateHeatZones, generateRecommendations } from '@/lib/data';
import { useDashboardStore } from '@/lib/store';
import { AiInsightsPanel } from './AiInsightsPanel';

export function GlobalAiWidget() {
  const { selectedCity, selectedDate, aiPanelOpen, setAiPanelOpen } = useDashboardStore();
  const { data: liveWeather } = useLiveCityWeather(selectedCity, selectedDate);

  const baseStats = useMemo(() => generateCityStats(selectedCity), [selectedCity]);
  const stats = useMemo(
    () =>
      liveWeather
        ? {
            ...baseStats,
            avgUrbanTemp: liveWeather.urbanTemp,
            avgRuralTemp: liveWeather.ruralTemp,
            heatIslandIntensity: liveWeather.heatIslandIntensity,
          }
        : baseStats,
    [baseStats, liveWeather],
  );
  const heatZones = useMemo(
    () =>
      generateHeatZones(
        selectedCity,
        selectedDate,
        liveWeather?.urbanTemp,
        liveWeather?.maxTemp,
      ),
    [selectedCity, selectedDate, liveWeather?.urbanTemp, liveWeather?.maxTemp],
  );
  const recommendations = useMemo(
    () => generateRecommendations(selectedCity, selectedDate),
    [selectedCity, selectedDate],
  );

  return (
    <>
      {/* Floating Action Button (bottom-right on every app page) */}
      {!aiPanelOpen && (
        <button
          type="button"
          onClick={() => setAiPanelOpen(true)}
          className="fixed bottom-5 right-5 z-[10001] flex items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl shadow-emerald-950/80 transition-all hover:scale-[1.03] hover:bg-emerald-500 cursor-pointer print:hidden"
          aria-label="Open Climora AI Assistant"
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>Climora AI</span>
        </button>
      )}

      {/* Slide-up Floating AI Panel */}
      {aiPanelOpen && (
        <div
          className="fixed bottom-5 right-5 z-[10002] w-[calc(100vw-2.5rem)] max-w-md max-h-[80vh] flex flex-col overflow-hidden rounded-2xl border border-emerald-500/40 bg-[#0b1016]/98 shadow-2xl shadow-black/80 backdrop-blur-xl print:hidden"
          role="dialog"
          aria-label="Climora AI Assistant"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white leading-none truncate">Climora AI</p>
                <p className="text-[10px] text-gray-400 mt-0.5 truncate">
                  Cooling insights for {selectedCity.name}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAiPanelOpen(false)}
              className="rounded-lg p-1.5 text-gray-400 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
              aria-label="Close Climora AI Assistant"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="overflow-y-auto p-3.5">
            <AiInsightsPanel
              city={selectedCity}
              stats={stats}
              heatZones={heatZones}
              recommendations={recommendations}
              mode="recommendations"
              variant="sidebar"
            />
          </div>
        </div>
      )}
    </>
  );
}
