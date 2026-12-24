'use client';

import { ArrowRight, Flame } from 'lucide-react';
import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useLiveCityWeather } from '@/hooks/useClimateData';
import { generateHeatZones } from '@/lib/data';
import { useDashboardStore } from '@/lib/store';
import { formatTemperature, getRelativeHeatColor } from '@/lib/utils';

export function HeatZoneList() {
  const {
    selectedCity,
    selectedDate,
    selectedHeatZone,
    setSelectedHeatZone,
    setMapView,
    setDashboardTab,
    showToast,
  } = useDashboardStore();

  const { data: liveWeather } = useLiveCityWeather(selectedCity, selectedDate);

  const zones = useMemo(() => {
    return generateHeatZones(
      selectedCity,
      selectedDate,
      liveWeather?.urbanTemp,
      liveWeather?.maxTemp,
    ).slice(0, 5);
  }, [selectedCity, selectedDate, liveWeather?.urbanTemp, liveWeather?.maxTemp]);

  const tempRange = useMemo(() => {
    if (zones.length === 0) return { min: 20, max: 30 };
    const temps = zones.map((z) => z.avgTemperature);
    return { min: Math.min(...temps), max: Math.max(...temps) };
  }, [zones]);

  // Calculate the center of a polygon from its coordinates
  const calculatePolygonCenter = (coordinates: [number, number][]): [number, number] => {
    if (coordinates.length === 0) return selectedCity.coordinates;

    let sumLat = 0;
    let sumLng = 0;
    for (const [lat, lng] of coordinates) {
      sumLat += lat;
      sumLng += lng;
    }
    return [sumLat / coordinates.length, sumLng / coordinates.length];
  };

  const handleZoneClick = (zone: (typeof zones)[0]) => {
    setSelectedHeatZone(zone);
    const center = calculatePolygonCenter(zone.coordinates);
    setMapView(center, 15);
    setDashboardTab('map');
    showToast(`📍 Focused map on ${zone.name} (${formatTemperature(zone.avgTemperature)})`, 'info');
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Flame className="h-4 w-4 text-red-500" />
          Top Heat Zones · {selectedCity.name}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {zones.map((zone, index) => {
            const isSelected = selectedHeatZone?.id === zone.id;
            return (
              <button
                type="button"
                key={zone.id}
                aria-label={`View ${zone.name} heat zone on map`}
                onClick={() => handleZoneClick(zone)}
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-emerald-500/50 bg-emerald-500/[0.08]'
                    : 'border-white/[0.07] bg-[#0b1016] hover:border-white/[0.16] hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-500/15 text-xs font-bold text-red-400">
                  {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-xs font-semibold text-white">{zone.name}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5 tabular-nums">
                    {zone.area.toFixed(2)} km² · Vuln. {zone.vulnerabilityScore.toFixed(0)}/100
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="flex items-center justify-end gap-1.5 text-xs font-bold tabular-nums text-white">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: getRelativeHeatColor(
                          zone.avgTemperature,
                          tempRange.min,
                          tempRange.max,
                        ),
                      }}
                    />
                    {formatTemperature(zone.avgTemperature)}
                  </p>
                  <Badge
                    variant={zone.severity as 'extreme' | 'high' | 'moderate' | 'low'}
                    className="text-[10px] capitalize mt-0.5"
                  >
                    {zone.severity}
                  </Badge>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-gray-500 shrink-0" />
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
