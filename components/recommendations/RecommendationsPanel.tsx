'use client';

import {
  Building2,
  Droplets,
  Ruler,
  Square,
  Thermometer,
  TreeDeciduous,
  TreePine,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AiInsightsPanel } from '@/components/ai/AiInsightsPanel';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useLiveCityWeather } from '@/hooks/useClimateData';
import { generateCityStats, generateHeatZones, generateRecommendations } from '@/lib/data';
import { useDashboardStore } from '@/lib/store';
import { formatArea, formatCurrency, formatTemperatureDifference } from '@/lib/utils';
import type { GreenInfrastructureRecommendation } from '@/types';

const typeIcons: Record<string, React.ReactNode> = {
  urban_park: <TreeDeciduous className="h-4 w-4" />,
  green_roof: <Building2 className="h-4 w-4" />,
  tree_planting: <TreePine className="h-4 w-4" />,
  cool_pavement: <Square className="h-4 w-4" />,
  bioswale: <Droplets className="h-4 w-4" />,
  permeable_surface: <Square className="h-4 w-4" />,
  water_feature: <Droplets className="h-4 w-4" />,
};

const priorityColors: Record<string, string> = {
  critical:
    'bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800',
  high: 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-800',
  medium:
    'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-300 dark:border-yellow-800',
  low: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800',
};

export function RecommendationsPanel() {
  const {
    selectedCity,
    selectedDate,
    setSelectedRecommendation,
    selectedRecommendation,
    implementedRecommendations,
    toggleImplementedRecommendation,
    showToast,
  } = useDashboardStore();

  const [priorityFilter, setPriorityFilter] = useState<
    'all' | 'critical' | 'high' | 'medium' | 'low'
  >('all');

  const recommendations = useMemo(() => {
    return generateRecommendations(selectedCity, selectedDate);
  }, [selectedCity, selectedDate]);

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

  const filteredRecommendations = useMemo(() => {
    if (priorityFilter === 'all') return recommendations;
    return recommendations.filter((r) => r.priority === priorityFilter);
  }, [recommendations, priorityFilter]);

  const totalCooling = useMemo(() => {
    return (
      recommendations.reduce((sum, rec) => sum + rec.estimatedCoolingEffect, 0) /
      recommendations.length
    );
  }, [recommendations]);

  const totalArea = useMemo(() => {
    return recommendations.reduce((sum, rec) => sum + rec.area, 0);
  }, [recommendations]);

  const criticalCount = useMemo(() => {
    return recommendations.filter((r) => r.priority === 'critical' || r.priority === 'high').length;
  }, [recommendations]);

  const handleAllocateUrgent = () => {
    const urgentRecs = recommendations.filter(
      (r) => r.priority === 'critical' || r.priority === 'high',
    );
    urgentRecs.forEach((r) => {
      if (!implementedRecommendations.includes(r.id)) {
        toggleImplementedRecommendation(r.id);
      }
    });
    showToast(
      `⚡ Allocated ${urgentRecs.length} urgent hotspot interventions to municipal plan!`,
      'success',
    );
  };

  const handleClearAll = () => {
    [...implementedRecommendations].forEach((id) => {
      toggleImplementedRecommendation(id);
    });
    showToast('Cleared all active allocations', 'info');
  };

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="p-3.5 pb-2.5 border-b border-white/[0.07]">
        <CardTitle className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-300">
          <span className="flex items-center gap-2">
            <TreeDeciduous className="h-3.5 w-3.5 text-emerald-400" />
            Green Infrastructure
          </span>
          <span className="text-[11px] font-medium normal-case tracking-normal text-emerald-400">
            {implementedRecommendations.length}/{recommendations.length} allocated
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3.5 space-y-3 w-full overflow-hidden">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg bg-[#0b1016] border border-white/[0.06] px-2.5 py-2 text-center min-w-0">
            <span className="text-[10px] text-gray-400 block truncate">Avg Cooling</span>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-sky-400 truncate">
              {formatTemperatureDifference(-totalCooling)}
            </p>
          </div>
          <div className="rounded-lg bg-[#0b1016] border border-white/[0.06] px-2.5 py-2 text-center min-w-0">
            <span className="text-[10px] text-gray-400 block truncate">Total Area</span>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-400 truncate">
              {formatArea(totalArea)}
            </p>
          </div>
          <div className="rounded-lg bg-[#0b1016] border border-white/[0.06] px-2.5 py-2 text-center min-w-0">
            <span className="text-[10px] text-gray-400 block truncate">Urgent</span>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-orange-400 truncate">
              {criticalCount} sites
            </p>
          </div>
        </div>

        {/* AI Cooling Assistant */}
        <AiInsightsPanel
          city={selectedCity}
          stats={stats}
          heatZones={heatZones}
          recommendations={recommendations}
          mode="recommendations"
          variant="sidebar"
        />

        {/* Filter + Quick Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <fieldset
            className="flex flex-wrap items-center gap-1 border-0 p-0 m-0"
            aria-label="Filter recommendations by priority"
          >
            {(['all', 'critical', 'high', 'medium', 'low'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setPriorityFilter(level)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-medium capitalize transition-colors cursor-pointer ${
                  priorityFilter === level
                    ? level === 'critical'
                      ? 'bg-red-500/25 text-red-200 ring-1 ring-red-500/40'
                      : level === 'high'
                        ? 'bg-orange-500/25 text-orange-200 ring-1 ring-orange-500/40'
                        : 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-500/40'
                    : 'text-gray-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {level === 'all' ? `All (${recommendations.length})` : level}
              </button>
            ))}
          </fieldset>

          {implementedRecommendations.length > 0 ? (
            <button
              type="button"
              onClick={handleClearAll}
              className="text-[10px] font-medium text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              Clear
            </button>
          ) : (
            <button
              type="button"
              onClick={handleAllocateUrgent}
              className="text-[10px] font-semibold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
            >
              + Allocate Urgent
            </button>
          )}
        </div>

        {/* Recommendations List */}
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1 w-full">
          {filteredRecommendations.length > 0 ? (
            filteredRecommendations.map((rec) => (
              <RecommendationCard
                key={rec.id}
                recommendation={rec}
                isSelected={selectedRecommendation?.id === rec.id}
                onSelect={() => {
                  if (selectedRecommendation?.id === rec.id) {
                    setSelectedRecommendation(null);
                  } else {
                    setSelectedRecommendation(rec);
                  }
                }}
              />
            ))
          ) : (
            <p className="text-center text-xs text-gray-400 py-6">
              No {priorityFilter} priority recommendations for {selectedCity.name}.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface RecommendationCardProps {
  recommendation: GreenInfrastructureRecommendation;
  isSelected: boolean;
  onSelect: () => void;
}

function RecommendationCard({ recommendation, isSelected }: RecommendationCardProps) {
  const { implementedRecommendations, toggleImplementedRecommendation, showToast } =
    useDashboardStore();
  const isImplemented = implementedRecommendations.includes(recommendation.id);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleImplementedRecommendation(recommendation.id);
    if (!isImplemented) {
      showToast(
        `Allocated: ${recommendation.name} (-${recommendation.estimatedCoolingEffect.toFixed(1)}°C)`,
        'success',
      );
    } else {
      showToast(`Removed ${recommendation.name} from plan`, 'info');
    }
  };

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={handleClick}
            className={`w-full rounded-xl border p-3 text-left transition-all font-alliance cursor-pointer ${
              isImplemented
                ? 'border-emerald-500/50 bg-emerald-500/[0.08]'
                : isSelected
                  ? 'border-emerald-500/40 bg-white/[0.04]'
                  : 'border-white/[0.07] bg-[#0b1016] hover:border-white/[0.16] hover:bg-white/[0.03]'
            }`}
          >
            {/* Top row: Icon + Title + Priority */}
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className={`rounded-lg p-1.5 shrink-0 ${priorityColors[recommendation.priority]}`}>
                  {typeIcons[recommendation.type] || <TreeDeciduous className="h-3.5 w-3.5" />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {recommendation.name}
                  </p>
                  <p className="text-[11px] text-gray-400 capitalize mt-0.5">
                    {recommendation.type.replace('_', ' ')} · {formatArea(recommendation.area)}
                  </p>
                </div>
              </div>
              <Badge
                variant={
                  recommendation.priority === 'critical'
                    ? 'extreme'
                    : recommendation.priority === 'high'
                      ? 'high'
                      : recommendation.priority === 'medium'
                        ? 'moderate'
                        : 'low'
                }
                className="text-[10px] capitalize px-2 py-0.5 shrink-0"
              >
                {recommendation.priority}
              </Badge>
            </div>

            {/* Clean 3-column metrics strip */}
            <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-2 text-[11px]">
              <div>
                <span className="text-[9px] text-gray-500 block">Cooling</span>
                <span className="font-semibold tabular-nums text-emerald-400">
                  {formatTemperatureDifference(-recommendation.estimatedCoolingEffect)}
                </span>
              </div>
              <div>
                <span className="text-[9px] text-gray-500 block">Est. Cost</span>
                <span className="font-semibold tabular-nums text-gray-200">
                  {formatCurrency(recommendation.estimatedCost)}
                </span>
              </div>
              <div className="flex items-end justify-between gap-1">
                <div>
                  <span className="text-[9px] text-gray-500 block">Score</span>
                  <span className="font-semibold tabular-nums text-sky-400">
                    {recommendation.benefitScore}/100
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom status row */}
            <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-white/[0.05]">
              <span className="text-[10px] text-gray-500 truncate pr-2">
                {recommendation.description}
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                  isImplemented
                    ? 'bg-emerald-500 text-gray-950'
                    : 'bg-white/[0.07] text-gray-300'
                }`}
              >
                {isImplemented ? '✓ Allocated' : '+ Add'}
              </span>
            </div>
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="left"
          className="max-w-xs p-3 text-xs !bg-[#0f161d] !border-white/[0.12] !text-gray-200 shadow-xl font-alliance"
        >
          <div className="space-y-1.5">
            <h4 className="font-semibold text-white">{recommendation.name}</h4>
            <p className="text-[11px] text-gray-400 leading-relaxed">{recommendation.description}</p>
            <div className="border-t border-white/[0.08] pt-1.5 text-[11px] space-y-0.5">
              <p>Cooling: <strong className="text-emerald-400">{formatTemperatureDifference(-recommendation.estimatedCoolingEffect)}</strong></p>
              <p>Cost: <strong className="text-white">{formatCurrency(recommendation.estimatedCost)}</strong></p>
              <p>Benefit Score: <strong className="text-sky-400">{recommendation.benefitScore}/100</strong></p>
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
