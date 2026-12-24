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

const HEAT_PANE_NAME = 'climoraHeatPane';

/**
 * Smooth, vivid HTML5 canvas thermal heatmap overlay for Leaflet.
 * Mounts in a dedicated pane above tilePane (200) and below overlayPane (400)
 * so colors are clearly visible over Satellite/Streets/Dark tiles while keeping
 * polygons, markers, tooltips, and popups clickable above it.
 */
export function SmoothHeatLayer({ points, opacity = 0.78 }: SmoothHeatLayerProps) {
  const map = useMap();

  useEffect(() => {
    let pane = map.getPane(HEAT_PANE_NAME);
    if (!pane) {
      pane = map.createPane(HEAT_PANE_NAME);
    }
    // Strictly above tilePane (200) and strictly below overlayPane (400)
    pane.style.zIndex = '350';
    pane.style.pointerEvents = 'none';

    const canvas = document.createElement('canvas');
    canvas.style.position = 'absolute';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.pointerEvents = 'none';
    canvas.style.opacity = String(opacity);
    canvas.style.filter = 'blur(20px)';
    canvas.style.willChange = 'transform';
    pane.appendChild(canvas);

    let rafId: number | null = null;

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

      const center = map.getCenter();
      const p1 = map.latLngToContainerPoint(center);
      const p2 = map.latLngToContainerPoint([center.lat, center.lng + 0.01]);
      const pxDist = Math.abs(p2.x - p1.x);
      const meters = 111320 * Math.cos((center.lat * Math.PI) / 180) * 0.01;
      const metersPerPixel = pxDist > 0 ? meters / pxDist : 10;

      for (const pt of points) {
        const pos = map.latLngToContainerPoint([pt.lat, pt.lng]);
        const radiusPx = Math.max(58, Math.min(360, pt.radiusMeters / metersPerPixel));

        if (
          pos.x + radiusPx < -40 ||
          pos.x - radiusPx > size.x + 40 ||
          pos.y + radiusPx < -40 ||
          pos.y - radiusPx > size.y + 40
        ) {
          continue;
        }

        const coreColor = getThermalColor(pt.maxTemperature);
        const midColor = getThermalColor(pt.temperature);
        const outerColor = getThermalColor(pt.temperature - 3);

        const gradient = ctx.createRadialGradient(
          pos.x,
          pos.y,
          radiusPx * 0.05,
          pos.x,
          pos.y,
          radiusPx,
        );
        gradient.addColorStop(0, hexToRgba(coreColor, 0.96));
        gradient.addColorStop(0.42, hexToRgba(midColor, 0.72));
        gradient.addColorStop(0.76, hexToRgba(outerColor, 0.34));
        gradient.addColorStop(1, hexToRgba(outerColor, 0));

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radiusPx, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const scheduleDraw = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(draw);
    };

    draw();
    map.on('move zoom moveend zoomend resize viewreset', scheduleDraw);

    const resizeObserver = new ResizeObserver(scheduleDraw);
    resizeObserver.observe(map.getContainer());

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      map.off('move zoom moveend zoomend resize viewreset', scheduleDraw);
      if (canvas.parentNode === pane) {
        pane.removeChild(canvas);
      }
    };
  }, [map, points, opacity]);

  return null;
}
