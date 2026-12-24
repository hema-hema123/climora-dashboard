import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTemperature(temp: number): string {
  return `${temp.toFixed(1)}°C`;
}

export function formatTemperatureDifference(temp: number): string {
  return `${temp.toFixed(1)}°C`;
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-IN').format(num);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatArea(area: number): string {
  if (area >= 1000000) {
    return `${(area / 1000000).toFixed(2)} km²`;
  }
  if (area >= 1000) {
    return `${(area / 1000).toFixed(2)} ha`;
  }
  return `${area.toFixed(0)} m²`;
}

export function getHeatSeverityColor(temperature: number): string {
  if (temperature >= 44) return '#7f1d1d'; // extreme - dark red
  if (temperature >= 40) return '#dc2626'; // high - red
  if (temperature >= 36) return '#f97316'; // moderate - orange
  return '#22c55e'; // low - green
}

const THERMAL_STOPS: Array<{ temp: number; rgb: [number, number, number] }> = [
  { temp: 10, rgb: [30, 64, 175] }, // #1e40af - very cold indigo blue
  { temp: 15, rgb: [37, 99, 235] }, // #2563eb - cold blue
  { temp: 18, rgb: [6, 182, 212] }, // #06b6d4 - cool cyan
  { temp: 21, rgb: [20, 184, 166] }, // #14b8a6 - crisp teal
  { temp: 23, rgb: [34, 197, 94] }, // #22c55e - mild green
  { temp: 25, rgb: [132, 204, 22] }, // #84cc16 - lime
  { temp: 27, rgb: [250, 204, 21] }, // #facc15 - warm yellow
  { temp: 30, rgb: [245, 158, 11] }, // #f59e0b - amber
  { temp: 34, rgb: [249, 115, 22] }, // #f97316 - hot orange
  { temp: 39, rgb: [220, 38, 38] }, // #dc2626 - very hot red
  { temp: 44, rgb: [127, 29, 29] }, // #7f1d1d - extreme dark red
];

/**
 * Real-world absolute temperature color gradient (°C -> hex).
 * 18°C is always cool sky blue; 23°C is green; 28°C yellow; 34°C orange; 40°C red; 45°C+ dark red.
 */
export function getThermalColor(temperature: number): string {
  if (!Number.isFinite(temperature)) return '#22c55e';
  if (temperature <= THERMAL_STOPS[0].temp) {
    const [r, g, b] = THERMAL_STOPS[0].rgb;
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }
  const last = THERMAL_STOPS[THERMAL_STOPS.length - 1];
  if (temperature >= last.temp) {
    const [r, g, b] = last.rgb;
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  for (let i = 0; i < THERMAL_STOPS.length - 1; i++) {
    const a = THERMAL_STOPS[i];
    const b = THERMAL_STOPS[i + 1];
    if (temperature >= a.temp && temperature <= b.temp) {
      const t = (temperature - a.temp) / (b.temp - a.temp);
      const r = Math.round(a.rgb[0] + (b.rgb[0] - a.rgb[0]) * t);
      const g = Math.round(a.rgb[1] + (b.rgb[1] - a.rgb[1]) * t);
      const bl = Math.round(a.rgb[2] + (b.rgb[2] - a.rgb[2]) * t);
      return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
    }
  }

  return '#22c55e';
}

export function getThermalLabel(temperature: number): string {
  if (temperature >= 44) return 'Extreme';
  if (temperature >= 39) return 'Very Hot';
  if (temperature >= 33) return 'Hot';
  if (temperature >= 27) return 'Warm';
  if (temperature >= 21) return 'Mild';
  if (temperature >= 16) return 'Cool';
  return 'Cold';
}

/**
 * Maps a zone/grid temperature onto the absolute real-world thermal gradient
 * so cool temperatures (e.g. 18°C) are never shown as hot/red.
 */
export function getRelativeHeatColor(
  temperature: number,
  _minTemp?: number,
  _maxTemp?: number,
): string {
  return getThermalColor(temperature);
}

export function getHeatSeverityLabel(temperature: number): string {
  if (temperature >= 44) return 'Extreme';
  if (temperature >= 40) return 'High';
  if (temperature >= 36) return 'Moderate';
  return 'Low';
}

export function getPriorityColor(priority: 'low' | 'medium' | 'high' | 'critical'): string {
  switch (priority) {
    case 'critical':
      return '#dc2626';
    case 'high':
      return '#f97316';
    case 'medium':
      return '#facc15';
    case 'low':
      return '#22c55e';
  }
}

export function getInfrastructureIcon(type: string): string {
  switch (type) {
    case 'urban_park':
      return '🌳';
    case 'green_roof':
      return '🏢';
    case 'tree_planting':
      return '🌲';
    case 'cool_pavement':
      return '🛤️';
    case 'bioswale':
      return '💧';
    case 'permeable_surface':
      return '⬛';
    case 'water_feature':
      return '⛲';
    default:
      return '📍';
  }
}

export function calculateHeatIslandIntensity(urban: number, rural: number): number {
  return urban - rural;
}

export function generateDateRange(start: Date, end: Date): Date[] {
  const dates: Date[] = [];
  const current = new Date(start);

  while (current <= end) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  return dates;
}

export function interpolateColor(value: number, min: number, max: number): string {
  const normalized = (value - min) / (max - min);

  // Color gradient from green (cool) to yellow to red (hot)
  if (normalized < 0.5) {
    const ratio = normalized * 2;
    const r = Math.round(34 + (250 - 34) * ratio);
    const g = Math.round(197 + (204 - 197) * ratio);
    const b = Math.round(94 + (21 - 94) * ratio);
    return `rgb(${r}, ${g}, ${b})`;
  } else {
    const ratio = (normalized - 0.5) * 2;
    const r = Math.round(250 + (220 - 250) * ratio);
    const g = Math.round(204 + (38 - 204) * ratio);
    const b = Math.round(21 + (38 - 21) * ratio);
    return `rgb(${r}, ${g}, ${b})`;
  }
}
