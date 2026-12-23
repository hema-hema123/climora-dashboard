'use client';

import { Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useHeatIslandComparison, useNASAMonthlyTemperature } from '@/hooks/useClimateData';
import { generateTemperatureHistory } from '@/lib/data';
import { useDashboardStore } from '@/lib/store';

export function TemperatureChart() {
  const { selectedCity } = useDashboardStore();
  const [viewMode, setViewMode] = useState<'daily' | 'monthly'>('daily');
  const { data: heatIslandData, isLoading, error } = useHeatIslandComparison(selectedCity);
  const { data: monthlyData, isLoading: monthlyLoading } = useNASAMonthlyTemperature(selectedCity);
  const estimatedHistory = useMemo(() => generateTemperatureHistory(selectedCity), [selectedCity]);

  const hasLiveData = Boolean(heatIslandData?.comparison.length);
  const chartData = hasLiveData
    ? heatIslandData?.comparison.map((record) => ({
        date: record.date,
        urban: Math.round(record.urban * 10) / 10,
        rural: Math.round(record.rural * 10) / 10,
      })) || []
    : estimatedHistory.map((record) => ({
        date: record.date,
        urban: record.urban,
        rural: record.rural,
      }));

  const monthLabels = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  const hasLiveMonthly = Boolean(monthlyData && monthlyData.length > 0);
  const monthlyChartData = hasLiveMonthly
    ? monthlyData!.map((m) => ({
        month: m.month,
        avgTemp: Math.round(m.avgTemp * 10) / 10,
        maxTemp: Math.round(m.maxTemp * 10) / 10,
        minTemp: Math.round(m.minTemp * 10) / 10,
      }))
    : estimatedHistory.map((record) => {
        const monthIdx = parseInt(record.date.slice(5, 7), 10) - 1;
        return {
          month: monthLabels[monthIdx] || record.date,
          avgTemp: record.urban,
          maxTemp: Math.round((record.urban + 4.2) * 10) / 10,
          minTemp: record.rural,
        };
      });

  const formatDate = (dateStr: string) => {
    // NASA date format: YYYYMMDD
    if (dateStr.length === 8) {
      const month = parseInt(dateStr.slice(4, 6), 10);
      const day = parseInt(dateStr.slice(6, 8), 10);
      return `${month}/${day}`;
    }
    return dateStr;
  };

  if (viewMode === 'daily' ? isLoading : monthlyLoading) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm sm:text-base font-semibold">
            Temperature Trends (NASA POWER Data)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[200px] sm:h-[240px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
            <span className="ml-2 text-sm text-gray-500">Loading NASA data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm sm:text-base font-semibold">
              {selectedCity.name} Temperature Trends
            </CardTitle>
            <span className="text-[10px] sm:text-xs text-gray-400">
              {viewMode === 'daily'
                ? hasLiveData
                  ? 'NASA POWER · 30-day daily'
                  : error
                    ? 'Estimated city profile'
                    : '12-month estimate'
                : hasLiveMonthly
                  ? 'NASA POWER · 12-month avg'
                  : '12-month modelled avg'}
            </span>
          </div>
          <div className="flex items-center gap-1 rounded-md bg-gray-100 p-0.5 dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              className={`px-2 py-0.5 text-[10px] font-semibold rounded transition-colors cursor-pointer ${
                viewMode === 'daily'
                  ? 'bg-emerald-600 text-white'
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
              }`}
            >
              30-Day
            </button>
            <button
              type="button"
              onClick={() => setViewMode('monthly')}
              className={`px-2 py-0.5 text-[10px] font-semibold rounded transition-colors cursor-pointer ${
                viewMode === 'monthly'
                  ? 'bg-emerald-600 text-white'
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
              }`}
            >
              12-Month
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-3 sm:px-6">
        <div className="h-[200px] sm:h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            {viewMode === 'daily' ? (
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="urbanGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ruralGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatDate}
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                  stroke="rgba(255,255,255,0.12)"
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  stroke="rgba(255,255,255,0.12)"
                  tickFormatter={(value) => `${value}°`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f161d',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#f3f4f6',
                  }}
                  formatter={(value, name) => [
                    `${Number(value).toFixed(1)}°C`,
                    name === 'urban' ? 'Urban Center' : 'Rural Reference',
                  ]}
                  labelFormatter={(label) => `Date: ${formatDate(label as string)}`}
                />
                <Legend
                  verticalAlign="top"
                  height={36}
                  formatter={(value) => (
                    <span className="text-xs capitalize">
                      {value === 'urban' ? 'Urban Center' : 'Rural Reference'}
                    </span>
                  )}
                />
                <Area
                  type="monotone"
                  dataKey="urban"
                  stroke="#ef4444"
                  strokeWidth={2}
                  fill="url(#urbanGradient)"
                  name="urban"
                />
                <Area
                  type="monotone"
                  dataKey="rural"
                  stroke="#22c55e"
                  strokeWidth={2}
                  fill="url(#ruralGradient)"
                  name="rural"
                />
              </AreaChart>
            ) : (
              <BarChart data={monthlyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#9ca3af' }} stroke="rgba(255,255,255,0.12)" />
                <YAxis
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  stroke="rgba(255,255,255,0.12)"
                  tickFormatter={(value) => `${value}°`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f161d',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#f3f4f6',
                  }}
                  formatter={(value, name) => [
                    `${Number(value).toFixed(1)}°C`,
                    name === 'avgTemp'
                      ? 'Monthly Avg'
                      : name === 'maxTemp'
                        ? 'Monthly Max'
                        : 'Monthly Min',
                  ]}
                />
                <Legend
                  verticalAlign="top"
                  height={36}
                  formatter={(value) => (
                    <span className="text-xs">
                      {value === 'avgTemp'
                        ? 'Avg Temp'
                        : value === 'maxTemp'
                          ? 'Max Temp'
                          : 'Min Temp'}
                    </span>
                  )}
                />
                <Bar dataKey="avgTemp" fill="#f97316" radius={[4, 4, 0, 0]} name="avgTemp" />
                <Bar dataKey="maxTemp" fill="#dc2626" radius={[4, 4, 0, 0]} name="maxTemp" />
                <Bar dataKey="minTemp" fill="#22c55e" radius={[4, 4, 0, 0]} name="minTemp" />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
