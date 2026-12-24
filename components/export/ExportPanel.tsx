'use client';

import { Check, Download, FileImage, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useLiveCityWeather } from '@/hooks/useClimateData';
import { generateCityStats, generateHeatZones, generateRecommendations } from '@/lib/data';
import { captureMapSnapshot } from '@/lib/snapshot';
import { useDashboardStore } from '@/lib/store';

type ExportFormat = 'png' | 'csv' | 'json' | 'pdf';

export function ExportPanel() {
  const { selectedCity, selectedDate, showToast } = useDashboardStore();
  const { data: liveWeather } = useLiveCityWeather(selectedCity, selectedDate);
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [exported, setExported] = useState<ExportFormat | null>(null);

  const handleExport = async (format: ExportFormat) => {
    setExporting(format);
    showToast(`Generating ${format.toUpperCase()} export...`, 'info');

    // Simulate export delay
    await new Promise((resolve) => setTimeout(resolve, 600));

    const baseStats = generateCityStats(selectedCity);
    const stats = liveWeather
      ? {
          ...baseStats,
          avgUrbanTemp: liveWeather.urbanTemp,
          avgRuralTemp: liveWeather.ruralTemp,
          heatIslandIntensity: liveWeather.heatIslandIntensity,
        }
      : baseStats;
    const zones = generateHeatZones(
      selectedCity,
      selectedDate,
      liveWeather?.urbanTemp,
      liveWeather?.maxTemp,
    );
    const recommendations = generateRecommendations(selectedCity, selectedDate);

    if (format === 'csv') {
      // Generate CSV content
      const csvContent = [
        ['Heat Zone Report for', selectedCity.name, selectedCity.province].join(','),
        '',
        [
          'Zone Name',
          'Severity',
          'Avg Temperature',
          'Max Temperature',
          'Area (km²)',
          'Vulnerability Score',
        ].join(','),
        ...zones.map((z) =>
          [
            z.name,
            z.severity,
            z.avgTemperature.toFixed(1),
            z.maxTemperature.toFixed(1),
            z.area.toFixed(2),
            z.vulnerabilityScore.toFixed(0),
          ].join(','),
        ),
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      downloadBlob(blob, `climora-${selectedCity.id}-report.csv`);
    } else if (format === 'json') {
      const report = {
        city: selectedCity,
        stats,
        heatZones: zones,
        recommendations,
        generatedAt: new Date().toISOString(),
      };

      const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
      downloadBlob(blob, `climora-${selectedCity.id}-data.json`);
    } else if (format === 'png') {
      const success = await captureMapSnapshot(selectedCity.id);
      setExporting(null);
      if (success) {
        setExported('png');
        setTimeout(() => setExported(null), 2000);
      }
      return;
    } else if (format === 'pdf') {
      if (typeof window !== 'undefined') {
        window.print();
      }
    }

    setExporting(null);
    setExported(format);
    showToast(
      format === 'pdf'
        ? `🖨️ Opened print-ready PDF dialog for ${selectedCity.name}`
        : `📥 Downloaded ${format.toUpperCase()} dataset for ${selectedCity.name}`,
      'success',
    );
    setTimeout(() => setExported(null), 2000);
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportOptions = [
    {
      format: 'csv' as ExportFormat,
      icon: <FileSpreadsheet className="h-5 w-5" />,
      title: 'CSV Report',
      description: 'Zones & stats',
    },
    {
      format: 'json' as ExportFormat,
      icon: <FileText className="h-5 w-5" />,
      title: 'JSON Data',
      description: 'Full schema',
    },
    {
      format: 'png' as ExportFormat,
      icon: <FileImage className="h-5 w-5" />,
      title: 'Map PNG',
      description: 'View snapshot',
    },
    {
      format: 'pdf' as ExportFormat,
      icon: <Printer className="h-5 w-5" />,
      title: 'PDF Report',
      description: 'Print dossier',
    },
  ];

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="p-3.5 pb-2.5 border-b border-white/[0.07]">
        <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-300">
          <Download className="h-3.5 w-3.5 text-emerald-400" />
          Export Report
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3.5">
        <div className="grid grid-cols-2 gap-2 w-full">
          {exportOptions.map((option) => (
            <Button
              key={option.format}
              variant="outline"
              className="h-auto flex items-center justify-start gap-2.5 px-3 py-2.5 min-w-0 border-white/[0.08] bg-[#0b1016] hover:bg-white/[0.06] hover:border-white/[0.16] cursor-pointer text-left"
              onClick={() => handleExport(option.format)}
              disabled={exporting !== null}
            >
              {exporting === option.format ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent shrink-0" />
              ) : exported === option.format ? (
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <span className="text-emerald-400 shrink-0">{option.icon}</span>
              )}
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-white truncate">
                  {option.title}
                </span>
                <span className="block text-[10px] text-gray-400 truncate">
                  {option.description}
                </span>
              </div>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
