'use client';

import {
  BarChart3,
  Box,
  Layers,
  Leaf,
  Map,
  Radio,
  Settings,
  ThermometerSun,
  TreeDeciduous,
  X,
} from 'lucide-react';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useHeatIslandComparison, useLiveCityWeather } from '@/hooks/useClimateData';
import { generateCityStats, generateSensorLocations } from '@/lib/data';
import { useDashboardStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import type { LayerType } from '@/types';

const layers: {
  id: LayerType;
  name: string;
  icon: React.ReactNode;
  color: string;
  description: string;
}[] = [
  {
    id: 'heat',
    name: 'Heat Map',
    icon: <ThermometerSun className="h-4 w-4" />,
    color: 'text-red-500',
    description:
      'Toggles the display of temperature zones on the map. Shows heat hotspots with color-coded polygons (red for extreme, orange for high, yellow for moderate).',
  },
  {
    id: 'vegetation',
    name: 'Vegetation',
    icon: <Leaf className="h-4 w-4" />,
    color: 'text-green-500',
    description:
      'Toggles the display of green spaces, parks, and vegetation areas on the map. This layer helps visualize where natural cooling occurs.',
  },
  {
    id: 'infrastructure',
    name: 'Infrastructure',
    icon: <Layers className="h-4 w-4" />,
    color: 'text-blue-500',
    description:
      'Toggles the display of buildings, roads, and urban infrastructure on the map. This layer helps identify areas with dense development that may contribute to heat islands.',
  },
  {
    id: 'recommendations',
    name: 'Recommendations',
    icon: <TreeDeciduous className="h-4 w-4" />,
    color: 'text-emerald-500',
    description:
      'Toggles the display of suggested green infrastructure project locations on the map. Click markers to see project details.',
  },
  {
    id: 'sensors',
    name: 'Sensors',
    icon: <Radio className="h-4 w-4" />,
    color: 'text-purple-500',
    description:
      'Toggles the display of temperature and environmental monitoring sensor locations on the map.',
  },
];

export function Sidebar() {
  const {
    selectedCity,
    selectedDate,
    sidebarOpen,
    desktopSidebarOpen,
    setSidebarOpen,
    activeLayers,
    toggleLayer,
    enable3D,
    setEnable3D,
  } = useDashboardStore();
  const { data: liveWeather } = useLiveCityWeather(selectedCity, selectedDate);
  const { data: heatIslandData } = useHeatIslandComparison(selectedCity);
  const cityStats = useMemo(() => generateCityStats(selectedCity), [selectedCity]);
  const sensorCount = useMemo(
    () => generateSensorLocations(selectedCity, liveWeather?.urbanTemp).length,
    [selectedCity, liveWeather?.urbanTemp],
  );
  const uhiValue =
    liveWeather?.heatIslandIntensity ??
    heatIslandData?.heatIslandIntensity ??
    cityStats.heatIslandIntensity;

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden cursor-default"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      <aside
        id="dashboard-sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-white/[0.08] bg-[#0b1016] transition-transform duration-300 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          !desktopSidebarOpen && 'lg:hidden',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4 lg:hidden">
          <span className="text-sm font-semibold text-white">Layers & Controls</span>
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
          {/* Map Layers Section */}
          <div>
            <h3 className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              <Map className="h-3.5 w-3.5 text-emerald-400" />
              Map Layers
            </h3>
            <TooltipProvider delayDuration={200}>
              <div className="space-y-1">
                {layers.map((layer) => (
                  <Tooltip key={layer.id}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => toggleLayer(layer.id)}
                        className={cn(
                          'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors font-alliance cursor-pointer border',
                          activeLayers.includes(layer.id)
                            ? 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25'
                            : 'text-gray-400 border-transparent hover:bg-white/[0.05] hover:text-gray-200',
                        )}
                      >
                        <span className={cn(layer.color)}>{layer.icon}</span>
                        <span>{layer.name}</span>
                        <div
                          className={cn(
                            'ml-auto h-1.5 w-1.5 rounded-full',
                            activeLayers.includes(layer.id)
                              ? 'bg-emerald-400'
                              : 'bg-gray-600',
                          )}
                        />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent
                      side="right"
                      className="max-w-xs p-3 text-xs !bg-[#0f161d] !border-white/[0.12] !text-gray-200 shadow-xl font-alliance"
                    >
                      <div className="space-y-1">
                        <h4 className="font-semibold text-white">{layer.name}</h4>
                        <p className="text-[11px] text-gray-400 leading-relaxed">{layer.description}</p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </TooltipProvider>
          </div>

          {/* 3D Visualization Section */}
          <div className="border-t border-white/[0.07] pt-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              <Box className="h-3.5 w-3.5 text-purple-400" />
              3D Visualization
            </h3>
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => setEnable3D(!enable3D)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors font-alliance cursor-pointer border',
                      enable3D
                        ? 'bg-purple-500/15 text-purple-200 border-purple-500/30'
                        : 'text-gray-400 border-transparent hover:bg-white/[0.05] hover:text-gray-200',
                    )}
                  >
                    <span className="text-purple-400">
                      <Box className="h-4 w-4" />
                    </span>
                    <span>3D Map View</span>
                    <div
                      className={cn(
                        'ml-auto h-1.5 w-1.5 rounded-full',
                        enable3D ? 'bg-purple-400' : 'bg-gray-600',
                      )}
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent
                  side="right"
                  className="max-w-xs p-3 text-xs !bg-[#0f161d] !border-white/[0.12] !text-gray-200 shadow-xl font-alliance"
                >
                  <div className="space-y-1">
                    <h4 className="font-semibold text-white">3D Visualization</h4>
                    <p className="text-[11px] text-gray-400 leading-relaxed">
                      Switch to Mapbox GL WebGL 3D building extrusions with pitch and bearing controls.
                    </p>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          {/* Heat Legend */}
          <div className="border-t border-white/[0.07] pt-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              <ThermometerSun className="h-3.5 w-3.5 text-orange-400" />
              Temperature Scale
            </h3>
            <div className="space-y-2 rounded-lg bg-[#0f161d] border border-white/[0.06] p-2.5">
              <div
                className="h-2.5 w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #1e40af 0%, #2563eb 15%, #06b6d4 24%, #14b8a6 32%, #22c55e 38%, #84cc16 44%, #facc15 50%, #f59e0b 59%, #f97316 71%, #dc2626 85%, #7f1d1d 100%)',
                }}
                aria-hidden="true"
              />
              <div className="flex justify-between text-[9px] tabular-nums text-gray-400">
                <span>10°</span>
                <span>18°</span>
                <span>23°</span>
                <span>27°</span>
                <span>34°</span>
                <span>39°</span>
                <span>44°+</span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-1 text-[10px] text-gray-300 border-t border-white/[0.06]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#2563eb] shrink-0" />
                  Cold (≤15°C)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#06b6d4] shrink-0" />
                  Cool (16–20°C)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#22c55e] shrink-0" />
                  Mild (21–24°C)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#84cc16] shrink-0" />
                  Warm (25–26°C)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#facc15] shrink-0" />
                  Hotter (27–32°C)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#f97316] shrink-0" />
                  Hot (33–38°C)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#dc2626] shrink-0" />
                  Very Hot (39–43°C)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#7f1d1d] shrink-0" />
                  Extreme (≥44°C)
                </span>
              </div>
              <p className="border-t border-white/[0.06] pt-1.5 text-[10px] text-gray-500 leading-snug">
                Smooth heatmap colored by real °C temperature
                {liveWeather ? ` (now ${liveWeather.urbanTemp.toFixed(1)}°C in ${selectedCity.name})` : ''}.
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="border-t border-white/[0.07] pt-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              <BarChart3 className="h-3.5 w-3.5 text-emerald-400" />
              City Snapshot
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-[#0f161d] border border-white/[0.06] p-2.5">
                <p className="text-[10px] text-gray-400">Hotspots</p>
                <p className="text-base font-bold tabular-nums text-red-400 mt-0.5">
                  {cityStats.hotspotCount}
                </p>
              </div>
              <div className="rounded-lg bg-[#0f161d] border border-white/[0.06] p-2.5">
                <p className="text-[10px] text-gray-400">Green Cover</p>
                <p className="text-base font-bold tabular-nums text-emerald-400 mt-0.5">
                  {cityStats.greenCoverage}%
                </p>
              </div>
              <div className="rounded-lg bg-[#0f161d] border border-white/[0.06] p-2.5">
                <p className="text-[10px] text-gray-400">UHI Effect</p>
                <p className="text-base font-bold tabular-nums text-orange-400 mt-0.5">
                  {uhiValue >= 0 ? `+${uhiValue.toFixed(1)}` : uhiValue.toFixed(1)}°C
                </p>
              </div>
              <div className="rounded-lg bg-[#0f161d] border border-white/[0.06] p-2.5">
                <p className="text-[10px] text-gray-400">Sensors</p>
                <p className="text-base font-bold tabular-nums text-sky-400 mt-0.5">
                  {sensorCount}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-white/[0.08] p-3">
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-2 h-8 text-xs text-gray-400 hover:text-white hover:bg-white/[0.05]"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Settings
                </Button>
              </TooltipTrigger>
              <TooltipContent
                side="right"
                className="max-w-xs p-3 text-xs !bg-[#0f161d] !border-white/[0.12] !text-gray-300 shadow-xl font-alliance"
              >
                <p>Units: °C · Cache: 1h daily / 24h monthly</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </aside>
    </>
  );
}
