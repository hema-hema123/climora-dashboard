'use client';

import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Coins,
  Download,
  Droplets,
  Flame,
  Info,
  Loader2,
  RefreshCw,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  ThermometerSnowflake,
  Trees,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import type { AiOptimizeResponse } from '@/lib/ai-insights';
import { useLiveCityWeather } from '@/hooks/useClimateData';
import { generateCityStats, generateHeatZones } from '@/lib/data';
import { useDashboardStore } from '@/lib/store';
import { formatNumber } from '@/lib/utils';

export function ActionSimulator() {
  const { selectedCity, selectedDate, showToast } = useDashboardStore();
  const { data: liveWeather } = useLiveCityWeather(selectedCity, selectedDate);

  // Interactive slider values
  const [treeCanopyBoost, setTreeCanopyBoost] = useState<number>(25); // %
  const [coolRoofsPercent, setCoolRoofsPercent] = useState<number>(30); // %
  const [waterMistingUnits, setWaterMistingUnits] = useState<number>(12); // units
  const [actionDispatched, setActionDispatched] = useState<boolean>(false);
  const [dispatchFeedback, setDispatchFeedback] = useState<string | null>(null);
  const [aiOptimizing, setAiOptimizing] = useState<boolean>(false);
  const [aiPlanState, setAiPlanState] = useState<{
    cityId: string;
    data: AiOptimizeResponse;
  } | null>(null);

  const aiPlan = aiPlanState?.cityId === selectedCity.id ? aiPlanState.data : null;

  const handleAiOptimize = async () => {
    const requestCityId = selectedCity.id;
    setAiOptimizing(true);
    try {
      const baseStats = generateCityStats(selectedCity);
      const stats = liveWeather
        ? {
            ...baseStats,
            avgUrbanTemp: liveWeather.urbanTemp,
            avgRuralTemp: liveWeather.ruralTemp,
            heatIslandIntensity: liveWeather.heatIslandIntensity,
          }
        : baseStats;
      const heatZones = generateHeatZones(
        selectedCity,
        selectedDate,
        liveWeather?.urbanTemp,
        liveWeather?.maxTemp,
      );
      const res = await fetch('/api/ai-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'optimize',
          city: {
            id: selectedCity.id,
            name: selectedCity.name,
            province: selectedCity.province,
            population: selectedCity.population,
            area: selectedCity.area,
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
          currentPlan: {
            treeCanopyBoost,
            coolRoofsPercent,
            waterMistingUnits,
          },
        }),
      });

      const data = (await res.json()) as AiOptimizeResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'AI optimization failed.');
      }

      setTreeCanopyBoost(data.treeCanopyBoost);
      setCoolRoofsPercent(data.coolRoofsPercent);
      setWaterMistingUnits(data.waterMistingUnits);
      setActionDispatched(false);
      setAiPlanState({ cityId: requestCityId, data });
      showToast(
        data.source === 'gemini'
          ? `Gemini AI optimized plan for ${selectedCity.name}`
          : `Rule-based optimizer applied for ${selectedCity.name}`,
        'success',
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to run AI optimizer.';
      showToast(message, 'warning');
    } finally {
      setAiOptimizing(false);
    }
  };

  // Calculate simulated cooling based on user sliders
  const treeCooling = (treeCanopyBoost / 100) * 1.8;
  const roofCooling = (coolRoofsPercent / 100) * 1.2;
  const mistingCooling = (waterMistingUnits / 20) * 0.9;
  const totalCooling = Math.min(3.8, treeCooling + roofCooling + mistingCooling);

  // Simulated metrics
  const protectedCitizens = Math.round(selectedCity.population * (totalCooling / 15));
  const estimatedCostCr = (
    treeCanopyBoost * 0.28 +
    coolRoofsPercent * 0.19 +
    waterMistingUnits * 0.12
  ).toFixed(1);

  const handleDispatch = () => {
    setActionDispatched(true);
    setDispatchFeedback(
      `Action plan brief prepared for ${selectedCity.name}: -${totalCooling.toFixed(1)}°C estimated cooling, est. capex ₹${estimatedCostCr} Cr.`,
    );
    showToast(`Action plan updated for ${selectedCity.name}`, 'success');
    setTimeout(() => {
      setDispatchFeedback(null);
    }, 6000);
  };

  const handleReset = () => {
    setTreeCanopyBoost(20);
    setCoolRoofsPercent(15);
    setWaterMistingUnits(6);
    setActionDispatched(false);
    showToast('Simulation parameters reset to default baseline', 'info');
  };

  const handlePrintPlan = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <Card className="border border-white/[0.08] bg-[#0f161d] overflow-hidden font-alliance w-full max-w-full">
      <CardHeader className="p-3.5 pb-2.5 border-b border-white/[0.07]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 shrink-0">
              <ThermometerSnowflake className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-gray-200 truncate">
                Action Plan Simulator
              </CardTitle>
              <CardDescription className="text-[11px] text-gray-400 truncate">
                Model cooling impact for {selectedCity.name}
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              size="sm"
              onClick={handleAiOptimize}
              disabled={aiOptimizing}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold h-7 px-2.5 shrink-0 cursor-pointer flex items-center gap-1"
            >
              {aiOptimizing ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Sparkles className="h-3 w-3" />
              )}
              <span>{aiOptimizing ? 'Optimizing' : 'AI Optimize'}</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleReset}
              className="text-gray-400 hover:text-white hover:bg-white/[0.06] text-[11px] h-7 px-2 shrink-0 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Reset
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-3.5 space-y-3 w-full max-w-full overflow-hidden">
        {/* Outcome Strip */}
        <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#0b1016] p-2.5 border border-white/[0.06] w-full">
          <div className="text-center min-w-0 px-1">
            <p className="text-[10px] text-gray-400 flex items-center justify-center gap-1 truncate">
              <ThermometerSnowflake className="h-3 w-3 text-sky-400 shrink-0" />
              <span className="truncate">Cooling</span>
            </p>
            <p className="text-sm sm:text-base font-black text-sky-400 mt-0.5 truncate tabular-nums">
              -{totalCooling.toFixed(1)}°C
            </p>
            <span className="text-[9px] text-gray-500 block truncate">Peak relief</span>
          </div>

          <div className="text-center border-x border-gray-800 px-1 min-w-0">
            <p className="text-[10px] text-gray-400 flex items-center justify-center gap-1 truncate">
              <Shield className="h-3 w-3 text-emerald-400 shrink-0" />
              <span className="truncate">Protected</span>
            </p>
            <p className="text-sm sm:text-base font-black text-emerald-400 mt-0.5 truncate tabular-nums">
              {formatNumber(protectedCitizens)}
            </p>
            <span className="text-[9px] text-gray-500 block truncate">Residents</span>
          </div>

          <div className="text-center min-w-0 px-1">
            <p className="text-[10px] text-gray-400 flex items-center justify-center gap-1 truncate">
              <Coins className="h-3 w-3 text-amber-400 shrink-0" />
              <span className="truncate">Budget</span>
            </p>
            <p className="text-sm sm:text-base font-black text-amber-400 mt-0.5 truncate tabular-nums">
              ₹{estimatedCostCr} <span className="text-[9px] font-normal">Cr</span>
            </p>
            <span className="text-[9px] text-gray-500 block truncate">Capex</span>
          </div>
        </div>

        {/* AI Optimization Reasoning */}
        {aiPlan && (
          <div className="p-2.5 rounded-lg border border-emerald-500/35 bg-emerald-950/30 space-y-1 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
                <Sparkles className="h-3 w-3 shrink-0" />
                AI-Optimized Mix Applied
              </span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold border ${
                  aiPlan.source === 'gemini'
                    ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                {aiPlan.source === 'gemini' ? `Gemini AI · ${aiPlan.model}` : 'Offline Fallback'}
              </span>
            </div>
            <p className="text-gray-300 leading-snug">{aiPlan.reasoning}</p>
            {aiPlan.notice && <p className="text-[10px] text-amber-300/90">{aiPlan.notice}</p>}
          </div>
        )}

        {/* Feedback Alert */}
        {dispatchFeedback && (
          <div className="p-2.5 bg-emerald-950/90 border border-emerald-500/50 rounded-lg flex items-start gap-2 text-xs text-emerald-300 animate-in fade-in">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span className="leading-snug">{dispatchFeedback}</span>
          </div>
        )}

        {/* Action Controls */}
        <div className="space-y-2 w-full">
          {/* Action 1: Urban Trees */}
          <div className="space-y-1 bg-[#0b1016] p-2.5 rounded-lg border border-white/[0.06] w-full">
            <div className="flex items-center justify-between text-xs gap-2 min-w-0">
              <span className="font-semibold text-gray-200 flex items-center gap-1.5 truncate">
                <Trees className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">1. Hotspot Roadside Shade Trees</span>
              </span>
              <span className="font-mono font-bold text-emerald-400 shrink-0">+{treeCanopyBoost}%</span>
            </div>
            <Slider
              value={[treeCanopyBoost]}
              onValueChange={(vals) => setTreeCanopyBoost(vals[0])}
              min={0}
              max={60}
              step={5}
              className="py-1 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-gray-400">
              <span className="truncate">Expands canopy cover</span>
              <span className="text-emerald-400 font-medium shrink-0">-{treeCooling.toFixed(1)}°C</span>
            </div>
          </div>

          {/* Action 2: Cool Roofs */}
          <div className="space-y-1 bg-[#0b1016] p-2.5 rounded-lg border border-white/[0.06] w-full">
            <div className="flex items-center justify-between text-xs gap-2 min-w-0">
              <span className="font-semibold text-gray-200 flex items-center gap-1.5 truncate">
                <Building2 className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                <span className="truncate">2. Reflective White Cool Roofs</span>
              </span>
              <span className="font-mono font-bold text-sky-400 shrink-0">{coolRoofsPercent}%</span>
            </div>
            <Slider
              value={[coolRoofsPercent]}
              onValueChange={(vals) => setCoolRoofsPercent(vals[0])}
              min={0}
              max={80}
              step={5}
              className="py-1 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-gray-400">
              <span className="truncate">Reflects 85% solar heat</span>
              <span className="text-sky-400 font-medium shrink-0">-{roofCooling.toFixed(1)}°C</span>
            </div>
          </div>

          {/* Action 3: Water Misting Cannons */}
          <div className="space-y-1 bg-[#0b1016] p-2.5 rounded-lg border border-white/[0.06] w-full">
            <div className="flex items-center justify-between text-xs gap-2 min-w-0">
              <span className="font-semibold text-gray-200 flex items-center gap-1.5 truncate">
                <Droplets className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">3. Transit Evaporative Misting</span>
              </span>
              <span className="font-mono font-bold text-cyan-400 shrink-0">{waterMistingUnits} Units</span>
            </div>
            <Slider
              value={[waterMistingUnits]}
              onValueChange={(vals) => setWaterMistingUnits(vals[0])}
              min={0}
              max={30}
              step={2}
              className="py-1 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-gray-400">
              <span className="truncate">Evaporative mist cooling</span>
              <span className="text-cyan-400 font-medium shrink-0">-{mistingCooling.toFixed(1)}°C</span>
            </div>
          </div>
        </div>

        {/* Action Execution Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1 w-full">
          <Button
            size="sm"
            onClick={handleDispatch}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{actionDispatched ? '✓ Dispatched' : 'Execute Plan'}</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handlePrintPlan}
            className="w-full border-gray-700 hover:bg-gray-800 text-gray-200 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <span className="truncate">Print Brief</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
