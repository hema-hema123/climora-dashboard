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
import { useNASAHeatGrid } from '@/hooks/useClimateData';
import {
  generateHeatZones,
  generateInfrastructurePoints,
  generateRecommendations,
  generateSensorLocations,
  generateVegetationAreas,
} from '@/lib/data';
import { useDashboardStore } from '@/lib/store';
import { getHeatSeverityColor, getInfrastructureIcon, getPriorityColor } from '@/lib/utils';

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
  const [mapStyle, setMapStyle] = useState<'clean' | 'dark' | 'satellite' | 'osm'>('clean');
  const [showNasaGrid, setShowNasaGrid] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: nasaHeatGrid, isFetching: isGridFetching } = useNASAHeatGrid(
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
    return generateHeatZones(selectedCity, selectedDate);
  }, [selectedCity, selectedDate]);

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
    return generateSensorLocations(selectedCity);
  }, [selectedCity]);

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

        {/* Heat layer: Heat zones (polygons) */}
        {activeLayers.includes('heat') &&
          heatZones.map((zone) => (
            <Polygon
              key={zone.id}
              positions={zone.coordinates}
              pathOptions={{
                fillColor:
                  zone.severity === 'extreme'
                    ? '#7f1d1d'
                    : zone.severity === 'high'
                      ? '#dc2626'
                      : zone.severity === 'moderate'
                        ? '#f97316'
                        : '#22c55e',
                fillOpacity: 0.35,
                color:
                  zone.id === selectedHeatZone?.id
                    ? '#10b981'
                    : zone.severity === 'extreme'
                      ? '#7f1d1d'
                      : zone.severity === 'high'
                        ? '#dc2626'
                        : zone.severity === 'moderate'
                          ? '#f97316'
                          : '#22c55e',
                weight: zone.id === selectedHeatZone?.id ? 4 : 2,
              }}
              eventHandlers={{
                click: () => {
                  setSelectedHeatZone(zone);
                  showToast(`📍 Selected ${zone.name} heat zone (${zone.avgTemperature.toFixed(1)}°C)`, 'info');
                },
              }}
            >
              <LeafletTooltip direction="center" permanent className="!bg-gray-950/85 !text-white !border-gray-700 !text-[10px] !font-semibold !px-1.5 !py-0.5 !rounded !shadow">
                {zone.name} · {zone.avgTemperature.toFixed(1)}°C
              </LeafletTooltip>
              <Popup>
                <div className="text-sm p-1">
                  <p className="font-bold text-base mb-1 text-gray-900">{zone.name}</p>
                  <p className="text-xs text-gray-600">
                    Severity: <span className="font-semibold capitalize text-red-600">{zone.severity}</span>
                  </p>
                  <p className="text-xs text-gray-700">Mean Temp: <strong>{zone.avgTemperature.toFixed(1)}°C</strong></p>
                  <p className="text-xs text-gray-700">Peak Temp: <strong>{zone.maxTemperature.toFixed(1)}°C</strong></p>
                  <p className="text-xs text-gray-700">Vulnerability Index: <strong>{zone.vulnerabilityScore.toFixed(0)}/100</strong></p>
                </div>
              </Popup>
            </Polygon>
          ))}

        {/* NASA POWER 5x5 Heat Grid Layer (Algorithm 3 / IT-03) */}
        {activeLayers.includes('heat') &&
          showNasaGrid &&
          nasaHeatGrid?.map((point, idx) => (
            <CircleMarker
              key={`nasa-grid-${idx}`}
              center={[point.lat, point.lng]}
              radius={14}
              pathOptions={{
                fillColor: getHeatSeverityColor(point.temperature),
                fillOpacity: 0.45,
                color: '#ffffff',
                weight: 1,
                opacity: 0.6,
              }}
            >
              <Popup>
                <div className="text-xs p-1">
                  <p className="font-bold text-gray-900">NASA POWER Grid Point #{idx + 1}</p>
                  <p className="text-gray-700">Lat/Lng: {point.lat.toFixed(3)}, {point.lng.toFixed(3)}</p>
                  <p className="text-gray-700">T2M Air Temp: <strong>{point.temperature.toFixed(1)}°C</strong></p>
                  <p className="text-gray-700">Surface Est.: <strong>{point.surfaceTemperature.toFixed(1)}°C</strong></p>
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
              <LeafletTooltip direction="top" permanent className="!bg-purple-950/90 !text-purple-100 !border-purple-500/60 !text-[10px] !font-semibold !px-1.5 !py-0.5 !rounded">
                {sensor.temperature.toFixed(1)}°C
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

      {/* Map Style & Mode Selector Pill */}
      <div className="absolute top-3 right-12 z-[850] flex items-center bg-gray-950/95 border border-gray-800 rounded-lg p-1 backdrop-blur shadow-2xl gap-1 text-[11px] font-medium">
        <button
          type="button"
          onClick={() => {
            setMapStyle('clean');
            showToast('🗺️ Map style: Mapbox Clean Streets (API Key Active)', 'info');
          }}
          className={`px-2.5 py-1 rounded transition-all cursor-pointer flex items-center gap-1 ${
            mapStyle === 'clean'
              ? 'bg-emerald-600 text-white font-bold shadow-sm'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <span>🗺️</span>
          <span>Clean Streets</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMapStyle('dark');
            showToast('🌙 Map style: Mapbox Dark Thermal (API Key Active)', 'info');
          }}
          className={`px-2.5 py-1 rounded transition-all cursor-pointer flex items-center gap-1 ${
            mapStyle === 'dark'
              ? 'bg-emerald-600 text-white font-bold shadow-sm'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <span>🌙</span>
          <span>Dark</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMapStyle('satellite');
            showToast('🛰️ Map style: Mapbox High-Res Satellite (API Key Active)', 'info');
          }}
          className={`px-2.5 py-1 rounded transition-all cursor-pointer flex items-center gap-1 ${
            mapStyle === 'satellite'
              ? 'bg-emerald-600 text-white font-bold shadow-sm'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <span>🛰️</span>
          <span>Satellite</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMapStyle('osm');
            showToast('🌍 Map style: OpenStreetMap Global', 'info');
          }}
          className={`px-2.5 py-1 rounded transition-all cursor-pointer flex items-center gap-1 ${
            mapStyle === 'osm'
              ? 'bg-emerald-600 text-white font-bold shadow-sm'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <span>🌍</span>
          <span>OSM</span>
        </button>

        <div className="h-4 w-px bg-gray-700 mx-0.5" />

        <button
          type="button"
          onClick={() => {
            const next = !showNasaGrid;
            setShowNasaGrid(next);
            showToast(
              next
                ? '📡 NASA POWER 5×5 (25-point) heat grid overlay enabled'
                : 'NASA POWER 5×5 heat grid overlay hidden',
              'info',
            );
          }}
          className={`px-2 py-1 rounded transition-all cursor-pointer flex items-center gap-1 border text-[11px] font-semibold ${
            showNasaGrid
              ? 'bg-amber-600/90 text-white border-amber-400'
              : 'bg-gray-900 text-gray-300 border-gray-700 hover:text-white'
          }`}
          title="Toggle live 5×5 NASA POWER daily temperature grid (Algorithm 3)"
        >
          <span>📡</span>
          <span>{isGridFetching && showNasaGrid ? '5×5...' : '5×5 Grid'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setEnable3D(true);
            showToast('🏢 Switched to Mapbox 3D Extrusion View', 'info');
          }}
          className="px-2.5 py-1 rounded transition-all cursor-pointer flex items-center gap-1 bg-purple-950/70 hover:bg-purple-900 text-purple-200 border border-purple-500/40 text-[11px] font-semibold"
        >
          <span>🏢</span>
          <span>3D View</span>
        </button>
      </div>

      {/* Map City Info Pill */}
      <div className="absolute bottom-3 left-3 z-[850] flex flex-col gap-1.5 pointer-events-none">
        <div className="rounded-lg bg-gray-950/95 border border-gray-800 p-2.5 shadow-2xl backdrop-blur pointer-events-auto">
          <div className="flex items-center justify-between gap-3 mb-0.5">
            <p className="text-xs font-bold text-white flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              {selectedCity.name}, {selectedCity.province}
            </p>
            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
              Mapbox API Active ✓
            </span>
          </div>
          <p className="text-[11px] text-gray-400">
            Population: {selectedCity.population.toLocaleString('en-IN')} · Layer: {tileLayerConfig.name}
          </p>
        </div>
      </div>
    </div>
  );
}
