'use client';

import { Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { AiInsightsMode, AiInsightsResponse } from '@/lib/ai-insights';
import { useDashboardStore } from '@/lib/store';
import type {
  City,
  CityStats,
  GreenInfrastructureRecommendation,
  HeatZone,
} from '@/types';

interface AiInsightsPanelProps {
  city: City;
  stats: CityStats;
  heatZones: HeatZone[];
  recommendations: GreenInfrastructureRecommendation[];
  mode: AiInsightsMode;
  variant?: 'sidebar' | 'report';
}

export function AiInsightsPanel({
  city,
  stats,
  heatZones,
  recommendations,
  mode,
  variant = 'sidebar',
}: AiInsightsPanelProps) {
  const { showToast } = useDashboardStore();
  const [focusQuestion, setFocusQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<{ cityId: string; message: string } | null>(null);
  const [resultState, setResultState] = useState<{
    cityId: string;
    data: AiInsightsResponse;
  } | null>(null);

  const error = errorState?.cityId === city.id ? errorState.message : null;
  const result = resultState?.cityId === city.id ? resultState.data : null;

  const handleGenerate = async () => {
    const requestCityId = city.id;
    setLoading(true);
    setErrorState(null);

    try {
      const response = await fetch('/api/ai-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: {
            id: city.id,
            name: city.name,
            province: city.province,
            population: city.population,
            area: city.area,
          },
          stats: {
            avgUrbanTemp: stats.avgUrbanTemp,
            avgRuralTemp: stats.avgRuralTemp,
            heatIslandIntensity: stats.heatIslandIntensity,
            hotspotCount: stats.hotspotCount,
            greenCoverage: stats.greenCoverage,
            vulnerablePopulation: stats.vulnerablePopulation,
          },
          heatZones: heatZones.map((z) => ({
            name: z.name,
            severity: z.severity,
            avgTemperature: z.avgTemperature,
            maxTemperature: z.maxTemperature,
            area: z.area,
            vulnerabilityScore: z.vulnerabilityScore,
          })),
          recommendations: recommendations.map((r) => ({
            name: r.name,
            type: r.type,
            priority: r.priority,
            estimatedCost: r.estimatedCost,
            estimatedCoolingEffect: r.estimatedCoolingEffect,
            area: r.area,
            benefitScore: r.benefitScore,
          })),
          mode,
          focusQuestion: focusQuestion.trim() || undefined,
        }),
      });

      const data = (await response.json()) as AiInsightsResponse & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate AI insights.');
      }

      setResultState({ cityId: requestCityId, data });
      showToast(
        data.source === 'gemini'
          ? `Generated Gemini AI brief for ${city.name}`
          : `Generated offline cooling analysis for ${city.name}`,
        'success',
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate AI insights.';
      setErrorState({ cityId: requestCityId, message });
      showToast(message, 'warning');
    } finally {
      setLoading(false);
    }
  };

  const isReport = variant === 'report';

  return (
    <div
      className={
        isReport
          ? 'rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-4 sm:p-5 space-y-3 print:border-gray-300 print:bg-white print:text-black'
          : 'rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-3 space-y-2.5'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles
            className={`h-3.5 w-3.5 text-emerald-400 shrink-0 ${isReport ? 'print:text-black' : ''}`}
          />
          <span
            className={
              isReport
                ? 'text-xs sm:text-sm font-bold uppercase tracking-wider text-white print:text-black'
                : 'text-[11px] font-semibold uppercase tracking-wider text-emerald-300'
            }
          >
            {isReport ? 'AI-Assisted Policy Brief' : 'AI Cooling Assistant'}
          </span>
          {result && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                result.source === 'gemini'
                  ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300 print:border-gray-400 print:text-black'
                  : 'border-amber-500/40 bg-amber-500/15 text-amber-300 print:border-gray-400 print:text-black'
              }`}
            >
              {result.source === 'gemini' ? 'Gemini AI' : 'Offline Fallback'}
            </span>
          )}
        </div>

        <Button
          type="button"
          size="sm"
          onClick={handleGenerate}
          disabled={loading}
          className={
            isReport
              ? 'h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium flex items-center gap-1.5 print:hidden'
              : 'h-7 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium flex items-center gap-1.5'
          }
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Analyzing...
            </>
          ) : result ? (
            <>
              <RefreshCw className="h-3 w-3" />
              Regenerate
            </>
          ) : (
            <>
              <Sparkles className="h-3 w-3" />
              Generate Brief
            </>
          )}
        </Button>
      </div>

      {/* Optional focus prompt */}
      <div className={isReport ? 'print:hidden' : ''}>
        <input
          type="text"
          value={focusQuestion}
          onChange={(e) => setFocusQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !loading) {
              void handleGenerate();
            }
          }}
          maxLength={200}
          placeholder={
            isReport
              ? 'Optional focus (e.g., prioritize schools, hospitals, or low-cost cooling)...'
              : 'Optional focus (e.g., low-cost shade for bus stops)'
          }
          aria-label="Optional focus prompt for AI insights"
          className="w-full rounded-lg border border-white/[0.1] bg-[#0b1016] px-2.5 py-1.5 text-[11px] text-gray-200 placeholder:text-gray-500 focus:border-emerald-500/50 focus:outline-none"
        />
      </div>

      {error && (
        <p className="text-[11px] text-red-400" role="alert">
          {error}
        </p>
      )}

      {!result && !loading && !error && (
        <p className="text-[11px] text-gray-400 leading-relaxed print:hidden">
          Click <strong className="text-gray-200">Generate Brief</strong> to synthesize prioritized
          cooling actions from <span className="text-emerald-300">{city.name}</span>&apos;s current
          heat zones and metrics. Uses Gemini AI when <code>GEMINI_API_KEY</code> is configured,
          with an honest rule-based fallback offline.
        </p>
      )}

      {result && (
        <div className="space-y-2.5 pt-1 text-xs">
          <p className="text-gray-200 leading-relaxed print:text-black">{result.summary}</p>

          <div className={isReport ? 'grid grid-cols-1 md:grid-cols-3 gap-2.5' : 'space-y-2'}>
            {result.topActions.map((action) => (
              <div
                key={action.title}
                className="rounded-lg border border-white/[0.08] bg-[#0b1016]/90 p-2.5 space-y-1 print:border-gray-300 print:bg-white"
              >
                <p className="text-[11px] font-semibold text-white print:text-black">
                  {action.title}
                </p>
                <p className="text-[11px] text-gray-400 leading-snug print:text-gray-700">
                  {action.rationale}
                </p>
                <p className="text-[10px] font-medium text-emerald-400 print:text-black">
                  {action.expectedImpact}
                </p>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-gray-300 border-t border-white/[0.07] pt-2 print:border-gray-300 print:text-gray-800">
            <strong className="text-white print:text-black">Policy note:</strong> {result.policyNote}
          </p>

          {result.notice && (
            <p className="text-[10px] text-amber-300/90 print:hidden">{result.notice}</p>
          )}
        </div>
      )}
    </div>
  );
}
