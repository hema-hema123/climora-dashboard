'use client';

import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { getThermalColor } from '@/lib/utils';

export interface HeatCloudPoint {
  lat: number;
  lng: number;
  temperature: number;
  maxTemperature: number;
  radiusMeters: number;
}

interface SmoothHeatLayerProps {
  points: HeatCloudPoint[];
  opacity?: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Smooth, continuous HTML5 canvas thermal heatmap overlay for Leaflet.
 * Renders soft radial temperature plumes (no grid, no dots) colored strictly
 * by real-world temperature (°C) via getThermalColor().
 */
export function SmoothHeatLayer({ points, opacity = 0.62 }: SmoothHeatLayerProps) {
  const map = useMap();

  useEffect(() => {
    const pane = map.getPanes().overlayPane;
    if (!pane) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'leaflet-zoom-hide';
    canvas.style.position = 'absolute';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '200';
    canvas.style.opacity = String(opacity);
    pane.appendChild(canvas);

    const draw = () => {
      const size = map.getSize();
      if (size.x <= 0 || size.y <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const topLeft = map.containerPointToLayerPoint([0, 0]);
      canvas.style.transform = `translate3d(${topLeft.x}px, ${topLeft.y}px, 0)`;
      canvas.width = Math.round(size.x * dpr);
      canvas.height = Math.round(size.y * dpr);
      canvas.style.width = `${size.x}px`;
      canvas.style.height = `${size.y}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.x, size.y);

      const metersPerPixel = (() => {
        const center = map.getCenter();
        const p1 = map.latLngToContainerPoint(center);
        const p2 = map.latLngToContainerPoint([center.lat, center.lng + 0.01]);
        const pxDist = Math.abs(p2.x - p1.x);
        const meters = 111320 * Math.cos((center.lat * Math.PI) / 180) * 0.01;
        return pxDist > 0 ? meters / pxDist : 10;
      })();

      for (const pt of points) {
        const pos = map.latLngToContainerPoint([pt.lat, pt.lng]);
        const radiusPx = Math.max(42, Math.min(340, pt.radiusMeters / metersPerPixel));

        // Skip points completely outside the viewport
        if (
          pos.x + radiusPx < 0 ||
          pos.x - radiusPx > size.x ||
          pos.y + radiusPx < 0 ||
          pos.y - radiusPx > size.y
        ) {
          continue;
        }

        const coreColor = getThermalColor(pt.maxTemperature);
        const midColor = getThermalColor(pt.temperature);
        const outerColor = getThermalColor(pt.temperature - 3.5);

        const gradient = ctx.createRadialGradient(
          pos.x,
          pos.y,
          radiusPx * 0.06,
          pos.x,
          pos.y,
          radiusPx,
        );
        gradient.addColorStop(0, hexToRgba(coreColor, 0.88));
        gradient.addColorStop(0.38, hexToRgba(midColor, 0.56));
        gradient.addColorStop(0.72, hexToRgba(outerColor, 0.24));
        gradient.addColorStop(1, hexToRgba(outerColor, 0));

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radiusPx, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    draw();
    map.on('moveend zoomend resize', draw);

    return () => {
      map.off('moveend zoomend resize', draw);
      if (canvas.parentNode === pane) {
        pane.removeChild(canvas);
      }
    };
  }, [map, points, opacity]);

  return null;
}
