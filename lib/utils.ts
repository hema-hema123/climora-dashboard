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

/**
 * Maps a zone/grid temperature onto the same 4-color heat gradient
 * (#22c55e green -> #f97316 orange -> #dc2626 red -> #7f1d1d dark red)
 * relative to the selected city and date's temperature range, while still
 * honoring extreme absolute heat thresholds (>=44°C dark red, >=40°C red).
 */
export function getRelativeHeatColor(
  temperature: number,
  minTemp: number,
  maxTemp: number,
): string {
  if (temperature >= 44) return '#7f1d1d';
  if (temperature >= 40) return '#dc2626';
  const span = maxTemp - minTemp;
  if (!Number.isFinite(span) || span <= 0.1) {
    return getHeatSeverityColor(temperature);
  }
  const ratio = Math.max(0, Math.min(1, (temperature - minTemp) / span));
  if (ratio >= 0.75) return '#7f1d1d'; // hottest zone on this date - dark red
  if (ratio >= 0.5) return '#dc2626'; // high relative heat - red
  if (ratio >= 0.25) return '#f97316'; // moderate relative heat - orange
  return '#22c55e'; // coolest zone on this date - green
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
