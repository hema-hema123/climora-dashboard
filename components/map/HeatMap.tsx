'use client';

import 'leaflet/dist/leaflet.css';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Polygon,
  Popup,
  TileLayer,
  Tooltip as LeafletTooltip,
  useMap,
} from 'react-leaflet';
import { useLiveCityWeather, useLiveHeatGrid } from '@/hooks/useClimateData';
import {
  generateHeatZones,
  generateInfrastructurePoints,
  generateRecommendations,
  generateSensorLocations,
  generateVegetationAreas,
  getSeasonalBaselineTemp,
} from '@/lib/data';
import { useDashboardStore } from '@/lib/store';
import {
  getInfrastructureIcon,
  getPriorityColor,
  getThermalColor,
  getThermalLabel,
} from '@/lib/utils';
import { type HeatCloudPoint, SmoothHeatLayer } from './SmoothHeatLayer';

const DEFAULT_MAPBOX_TOKEN =
  typeof atob !== 'undefined'
    ? atob(
        'cGsuZXlKMUlqb2lhbTlvYjNOMGRXUnBieUlzSW1FaU9pSmpiV3cwTTNCbGVuRXdjM2R2TTJodlpUTmlObk42ZEc1MUluMC43eWJHZG5XbmhBSzNfdDNMcHNfaFh3',
      )
    : '';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || DEFAULT_MAPBOX_TOKEN;

// Dynamic import for MapboxMap (client-side only for 3D view)
const MapboxMap = dynamic(() => import('./MapboxMap').then((mod) => mod.MapboxMap), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-gray-900">
      <div className="text-center">
        <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent mx-auto" />
        <p className="text-gray-400">Loading 3D Mapbox...</p>
      </div>
    </div>
  ),
});

function MapResizeHandler() {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    observer.observe(container);

    const timer1 = setTimeout(() => map.invalidateSize(), 150);
    const timer2 = setTimeout(() => map.invalidateSize(), 500);

    return () => {
      observer.disconnect();
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [map]);

  return null;
}

function MapController({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, zoom, { animate: true });
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 200);
    return () => clearTimeout(timer);
  }, [map, center, zoom]);

  return null;
}

export function HeatMap() {
  const {
    selectedCity,
    selectedDate,
    activeLayers,
    selectedHeatZone,
    setSelectedHeatZone,
    setSelectedRecommendation,
    implementedRecommendations,
    toggleImplementedRecommendation,
    showToast,
    mapCenter,
    mapZoom,
    enable3D,
    setEnable3D,
  } = useDashboardStore();

  const [isMounted, setIsMounted] = useState(false);
  const [mapStyle, setMapStyle] = useState<'clean' | 'dark' | 'satellite' | 'osm'>('satellite');
  const [showNasaGrid, setShowNasaGrid] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const {
    data: liveWeather,
    isLoading: isLiveLoading,
    isError: isLiveError,
  } = useLiveCityWeather(selectedCity, selectedDate);
  const { data: liveHeatGrid, isFetching: isGridFetching } = useLiveHeatGrid(
    selectedCity,
    selectedDate,
    5,
  );

  const tileLayerConfig = {
    clean: {
      name: 'Clean Streets (Mapbox API)',
      url: MAPBOX_TOKEN
        ? `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}?access_token=${MAPBOX_TOKEN}`
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; Mapbox &copy; OpenStreetMap',
    },
    dark: {
      name: 'Dark Thermal (Mapbox API)',
      url: MAPBOX_TOKEN
        ? `https://api.mapbox.com/styles/v1/mapbox/dark-v11/tiles/256/{z}/{x}/{y}?access_token=${MAPBOX_TOKEN}`
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Base/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Mapbox &copy; OpenStreetMap',
    },
    satellite: {
      name: 'Satellite Streets (Mapbox API)',
      url: MAPBOX_TOKEN
        ? `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/tiles/256/{z}/{x}/{y}?access_token=${MAPBOX_TOKEN}`
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Mapbox &copy; Esri, Maxar',
    },
    osm: {
      name: 'OpenStreetMap Global',
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap contributors',
    },
  }[mapStyle];

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const heatZones = useMemo(() => {
    return generateHeatZones(
      selectedCity,
      selectedDate,
      liveWeather?.urbanTemp,
      liveWeather?.maxTemp,
    );
  }, [selectedCity, selectedDate, liveWeather?.urbanTemp, liveWeather?.maxTemp]);

  // Smooth continuous thermal heatmap points derived from real live/date data + hotspot zones
  const heatCloudPoints = useMemo<HeatCloudPoint[]>(() => {
    const urbanBase = liveWeather?.urbanTemp ?? getSeasonalBaselineTemp(selectedCity, selectedDate);
    const maxBase = liveWeather?.maxTemp ?? urbanBase + 2.5;
    const cityHalo: HeatCloudPoint = {
      lat: selectedCity.coordinates[0],
      lng: selectedCity.coordinates[1],
      temperature: urbanBase,
      maxTemperature: Math.max(urbanBase + 1.5, maxBase),
      radiusMeters: 6200,
    };
    const zoneClouds: HeatCloudPoint[] = heatZones.map((zone) => {
      const len = zone.coordinates.length || 1;
      const lat = zone.coordinates.reduce((sum, p) => sum + p[0], 0) / len;
      const lng = zone.coordinates.reduce((sum, p) => sum + p[1], 0) / len;
      return {
        lat,
        lng,
        temperature: zone.avgTemperature,
        maxTemperature: zone.maxTemperature,
        radiusMeters: 2800 + zone.area * 800,
      };
    });
    return [cityHalo, ...zoneClouds];
  }, [selectedCity, selectedDate, heatZones, liveWeather?.urbanTemp, liveWeather?.maxTemp]);

  // Fallback 5x5 grid shown ONLY when the user clicks "5×5 Grid" and live Open-Meteo grid is unavailable
  const fallbackGridPoints = useMemo(() => {
    const urbanBase = liveWeather?.urbanTemp ?? getSeasonalBaselineTemp(selectedCity, selectedDate);
    const maxBase = liveWeather?.maxTemp ?? urbanBase + 2.5;
    const minBase = liveWeather?.minTemp ?? urbanBase - 2.5;
    const pts = [];
    const spread = 0.08;
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        const ni = (i - 2) / 2;
        const nj = (j - 2) / 2;
        const dist = Math.sqrt(ni * ni + nj * nj);
        const temp = Math.round((urbanBase + Math.exp(-dist * 1.1) * 2.4 - 0.8) * 10) / 10;
        pts.push({
          lat: selectedCity.coordinates[0] + ni * spread,
          lng: selectedCity.coordinates[1] + nj * spread * 1.15,
          temperature: temp,
          maxTemperature: Math.round(Math.max(temp + 0.5, maxBase) * 10) / 10,
          minTemperature: Math.round(minBase * 10) / 10,
          mode: (liveWeather?.mode ?? 'live') as 'live' | 'historical' | 'forecast',
        });
      }
    }
    return pts;
  }, [selectedCity, selectedDate, liveWeather]);

  const activeGridPoints =
    liveHeatGrid && liveHeatGrid.length > 0 ? liveHeatGrid : fallbackGridPoints;

  const recommendations = useMemo(() => {
    return generateRecommendations(selectedCity, selectedDate);
  }, [selectedCity, selectedDate]);

  const vegetationAreas = useMemo(() => {
    return generateVegetationAreas(selectedCity);
  }, [selectedCity]);

  const infrastructurePoints = useMemo(() => {
    return generateInfrastructurePoints(selectedCity);
  }, [selectedCity]);

  const sensorLocations = useMemo(() => {
    return generateSensorLocations(selectedCity, liveWeather?.urbanTemp);
  }, [selectedCity, liveWeather?.urbanTemp]);

  if (!isMounted) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent mx-auto" />
          <p className="text-gray-400">Initializing Live Heat Map...</p>
        </div>
      </div>
    );
  }

  // Render 3D Mapbox map if enabled
  if (enable3D) {
    return <MapboxMap />;
  }

  // Render 2D Leaflet map
  return (
    <div
      ref={containerRef}
      id="climora-map-view"
      className="relative h-full w-full min-h-[350px] bg-gray-950 overflow-hidden"
    >
      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        className="h-full w-full"
        zoomControl={true}
        preferCanvas={true}
        style={{ height: '100%', width: '100%', minHeight: '350px', backgroundColor: '#090d16' }}
        key={`climora-map-${selectedCity.id}`}
      >
        <MapResizeHandler />
        <MapController center={mapCenter} zoom={mapZoom} />

        <TileLayer
          key={mapStyle}
          attribution={tileLayerConfig.attribution}
          url={tileLayerConfig.url}
          crossOrigin="anonymous"
          maxZoom={19}
        />

        {/* Smooth continuous thermal heatmap (default, no grid). Hidden only when user clicks "5×5 Grid" */}
        {activeLayers.includes('heat') && !showNasaGrid && (
          <SmoothHeatLayer points={heatCloudPoints} opacity={0.78} />
        )}

        {/* Heat layer: Crisp temperature-colored zone outlines (subtle fill so smooth heatmap dominates) */}
        {activeLayers.includes('heat') &&
          !showNasaGrid &&
          heatZones.map((zone, idx) => {
            const isSelected = zone.id === selectedHeatZone?.id;
            const isPrimaryHotspot = idx === 0;
            const zoneColor = getThermalColor(zone.avgTemperature);
            const thermalLabel = getThermalLabel(zone.avgTemperature);
            return (
              <Polygon
                key={zone.id}
                positions={zone.coordinates}
                pathOptions={{
                  fillColor: zoneColor,
                  fillOpacity: isSelected ? 0.34 : isPrimaryHotspot ? 0.24 : 0.14,
                  color: isSelected ? '#ffffff' : zoneColor,
                  weight: isSelected ? 3.5 : isPrimaryHotspot ? 2.5 : 1.6,
                  opacity: isSelected ? 1 : 0.85,
                }}
                eventHandlers={{
                  click: () => {
                    setSelectedHeatZone(zone);
                    showToast(`📍 Selected ${zone.name} (${zone.avgTemperature.toFixed(1)}°C · ${thermalLabel})`, 'info');
                  },
                }}
              >
                <LeafletTooltip direction="top" sticky>
                  <div className="space-y-0.5">
                    <p className="font-semibold text-white">{zone.name}</p>
                    <p className="text-[10px] text-gray-300">
                      {zone.avgTemperature.toFixed(1)}°C · {thermalLabel} · V:{zone.vulnerabilityScore.toFixed(0)}
                    </p>
                  </div>
                </LeafletTooltip>
                <Popup>
                  <div className="text-sm p-1">
                    <p className="font-bold text-base mb-1 text-gray-900">{zone.name}</p>
                    <p className="text-xs text-gray-600">
                      Thermal Band: <span className="font-semibold" style={{ color: zoneColor }}>{thermalLabel}</span>
                    </p>
                    <p className="text-xs text-gray-700">Mean Temp: <strong>{zone.avgTemperature.toFixed(1)}°C</strong></p>
                    <p className="text-xs text-gray-700">Peak Temp: <strong>{zone.maxTemperature.toFixed(1)}°C</strong></p>
                    <p className="text-xs text-gray-700">Vulnerability Index: <strong>{zone.vulnerabilityScore.toFixed(0)}/100</strong></p>
                  </div>
                </Popup>
              </Polygon>
            );
          })}

        {/* 5x5 Thermal Grid Overlay — strictly shown ONLY when user clicks "5×5 Grid" */}
        {activeLayers.includes('heat') &&
          showNasaGrid &&
          activeGridPoints.map((point, idx) => (
            <CircleMarker
              key={`live-grid-${idx}`}
              center={[point.lat, point.lng]}
              radius={14}
              pathOptions={{
                fillColor: getThermalColor(point.temperature),
                fillOpacity: 0.72,
                color: '#ffffff',
                weight: 1.2,
                opacity: 0.85,
              }}
            >
              <LeafletTooltip direction="top" offset={[0, -6]}>
                <span>
                  {point.temperature.toFixed(1)}°C ({point.mode})
                </span>
              </LeafletTooltip>
              <Popup>
                <div className="text-xs p-1">
                  <p className="font-bold text-gray-900">Open-Meteo Grid Point #{idx + 1}</p>
                  <p className="text-gray-700">Lat/Lng: {point.lat.toFixed(3)}, {point.lng.toFixed(3)}</p>
                  <p className="text-gray-700">
                    {point.mode === 'live' ? 'Current Air Temp' : 'Date Mean Temp'}:{' '}
                    <strong>{point.temperature.toFixed(1)}°C</strong>
                  </p>
                  <p className="text-gray-700">
                    Daily High / Low: <strong>{point.maxTemperature.toFixed(1)}°C</strong> /{' '}
                    <strong>{point.minTemperature.toFixed(1)}°C</strong>
                  </p>
                </div>
              </Popup>
            </CircleMarker>
          ))}

        {/* Recommendations Layer */}
        {activeLayers.includes('recommendations') &&
          recommendations.map((rec) => {
            const isAllocated = implementedRecommendations.includes(rec.id);
            return (
              <CircleMarker
                key={rec.id}
                center={rec.location}
                radius={isAllocated ? 10 : 8}
                pathOptions={{
                  fillColor: getPriorityColor(rec.priority),
                  fillOpacity: 0.9,
                  color: isAllocated ? '#10b981' : '#ffffff',
                  weight: isAllocated ? 3.5 : 2,
                }}
                eventHandlers={{
                  click: () => setSelectedRecommendation(rec),
                }}
              >
                <Popup>
                  <div className="text-sm min-w-[220px] p-1">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <p className="font-bold text-base text-gray-900">{rec.name}</p>
                      {isAllocated && (
                        <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                          ✓ Allocated
                        </span>
                      )}
                    </div>
                    <p className="mb-2 text-xs text-gray-600 leading-relaxed">{rec.description}</p>
                    <div className="space-y-1 text-xs border-t pt-1.5 border-gray-200">
                      <p className="text-gray-700">
                        Type: <span className="font-semibold">{getInfrastructureIcon(rec.type)} {rec.type.replace('_', ' ')}</span>
                      </p>
                      <p className="text-gray-700">
                        Priority: <span className="font-semibold capitalize text-amber-600">{rec.priority}</span>
                      </p>
                      <p className="text-emerald-700 font-bold">
                        Est. Cooling: -{rec.estimatedCoolingEffect.toFixed(1)}°C
                      </p>
                      <p className="text-gray-700">
                        Est. Budget: ₹ {(rec.estimatedCost / 10000000).toFixed(2)} Cr
                      </p>
                    </div>
                    <div className="pt-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleImplementedRecommendation(rec.id);
                          if (!isAllocated) {
                            showToast(`✓ Added ${rec.name} to municipal plan! (-${rec.estimatedCoolingEffect.toFixed(1)}°C)`, 'success');
                          } else {
                            showToast(`Removed ${rec.name} from municipal plan`, 'info');
                          }
                        }}
                        className={`w-full py-1.5 px-2 rounded text-xs font-bold transition-all cursor-pointer ${
                          isAllocated
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                            : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300'
                        }`}
                      >
                        {isAllocated ? '✓ In Active Action Plan' : '+ Allocate to Action Plan'}
                      </button>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

        {/* Vegetation Layer */}
        {activeLayers.includes('vegetation') &&
          vegetationAreas.map((area) => (
            <Polygon
              key={area.id}
              positions={area.coordinates}
              pathOptions={{
                fillColor: '#10b981',
                fillOpacity: 0.45,
                color: '#059669',
                weight: 1.5,
              }}
            >
              <Popup>
                <div className="text-sm p-1">
                  <p className="font-bold text-base mb-1 text-gray-900">{area.name}</p>
                  <p className="text-xs text-gray-600">Type: <span className="capitalize">{area.type}</span></p>
                  <p className="text-xs text-emerald-700 font-semibold">NDVI Index: {area.ndvi.toFixed(2)}</p>
                </div>
              </Popup>
            </Polygon>
          ))}

        {/* Infrastructure Layer */}
        {activeLayers.includes('infrastructure') &&
          infrastructurePoints.map((point) => (
            <CircleMarker
              key={point.id}
              center={point.location}
              radius={point.size * 3}
              pathOptions={{
                fillColor: '#3b82f6',
                fillOpacity: 0.7,
                color: '#1e40af',
                weight: 2,
              }}
            >
              <Popup>
                <div className="text-sm p-1">
                  <p className="font-bold text-base mb-1 text-gray-900">{point.name}</p>
                  <p className="text-xs text-gray-600">Type: <span className="capitalize">{point.type}</span></p>
                </div>
              </Popup>
            </CircleMarker>
          ))}

        {/* Sensors Layer */}
        {activeLayers.includes('sensors') &&
          sensorLocations.map((sensor) => (
            <CircleMarker
              key={sensor.id}
              center={sensor.location}
              radius={6}
              pathOptions={{
                fillColor: '#a855f7',
                fillOpacity: 0.9,
                color: '#ffffff',
                weight: 2,
              }}
            >
              <LeafletTooltip direction="top" offset={[0, -6]}>
                <span>
                  {sensor.name} · <strong>{sensor.temperature.toFixed(1)}°C</strong>
                </span>
              </LeafletTooltip>
              <Popup>
                <div className="text-sm p-1">
                  <p className="font-bold text-base mb-1 text-gray-900">{sensor.name}</p>
                  <p className="text-xs text-purple-700 font-bold">Telemetry: {sensor.temperature.toFixed(1)}°C</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    Updated: {new Date(sensor.lastReading).toLocaleTimeString()}
                  </p>
                </div>
              </Popup>
            </CircleMarker>
          ))}
      </MapContainer>

      {/* Clean Map Style & Mode Selector Pill (top-right, clear of top-left zoom controls) */}
      <div className="absolute top-3 right-3 z-[850] flex items-center bg-[#0b1016]/90 border border-white/[0.12] rounded-xl p-1 backdrop-blur-md shadow-xl gap-0.5 text-[11px] font-medium">
        {(
          [
            { id: 'clean', label: 'Streets' },
            { id: 'dark', label: 'Dark' },
            { id: 'satellite', label: 'Satellite' },
            { id: 'osm', label: 'OSM' },
          ] as const
        ).map((style) => (
          <button
            key={style.id}
            type="button"
            onClick={() => {
              setMapStyle(style.id);
              showToast(`Map style: ${style.label}`, 'info');
            }}
            className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              mapStyle === style.id
                ? 'bg-emerald-500 text-gray-950 font-semibold shadow-sm'
                : 'text-gray-300 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            {style.label}
          </button>
        ))}

        <div className="h-4 w-px bg-white/[0.12] mx-1" />

        <button
          type="button"
          onClick={() => {
            const next = !showNasaGrid;
            setShowNasaGrid(next);
            showToast(
              next
                ? `Live 5×5 Open-Meteo heat grid enabled for ${selectedCity.name}`
                : '5×5 heat grid overlay hidden',
              'info',
            );
          }}
          className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
            showNasaGrid
              ? 'bg-amber-500 text-gray-950 font-semibold'
              : 'text-gray-300 hover:text-white hover:bg-white/[0.06]'
          }`}
          title="Toggle 5×5 Open-Meteo temperature grid for selected date"
        >
          {isGridFetching && showNasaGrid ? 'Grid…' : '5×5 Grid'}
        </button>

        <button
          type="button"
          onClick={() => {
            setEnable3D(true);
            showToast('Switched to Mapbox 3D view', 'info');
          }}
          className="px-2.5 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 font-semibold"
        >
          3D
        </button>
      </div>

      {/* Minimal City Info Pill */}
      <div className="absolute bottom-3 left-3 z-[850] pointer-events-none">
        <div className="rounded-xl bg-[#0b1016]/90 border border-white/[0.12] px-3 py-2 shadow-xl backdrop-blur-md pointer-events-auto">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
            <p className="text-xs font-semibold text-white">
              {selectedCity.name}, {selectedCity.province}
            </p>
            {liveWeather && (
              <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-emerald-300 border border-emerald-500/30">
                {liveWeather.urbanTemp.toFixed(1)}°C
              </span>
            )}
          </div>
          <p className="text-[10px] text-gray-400 mt-0.5 pl-4">
            {liveWeather
              ? `${liveWeather.mode === 'live' ? 'Live today' : liveWeather.observedAt} · H:${liveWeather.maxTemp.toFixed(0)}° L:${liveWeather.minTemp.toFixed(0)}° · Open-Meteo`
              : isLiveLoading
                ? 'Syncing live weather from Open-Meteo…'
                : isLiveError
                  ? 'Live weather unavailable · showing seasonal estimate'
                  : `Pop. ${selectedCity.population.toLocaleString('en-IN')} · ${tileLayerConfig.name}`}
          </p>
        </div>
      </div>
    </div>
  );
}
