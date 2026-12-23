'use client';

import { TrendingDown } from 'lucide-react';
import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { generateRecommendations } from '@/lib/data';
import { useDashboardStore } from '@/lib/store';

export function ImpactProjections() {
  const { selectedCity, selectedDate } = useDashboardStore();

  const data = useMemo(() => {
    const recommendations = generateRecommendations(selectedCity, selectedDate);

    // Aggregate by type
    const byType = recommendations.reduce(
      (acc, rec) => {
        const type = rec.type.replace('_', ' ');
        if (!acc[type]) {
          acc[type] = { cooling: 0, count: 0 };
        }
        acc[type].cooling += rec.estimatedCoolingEffect;
        acc[type].count += 1;
        return acc;
      },
      {} as Record<string, { cooling: number; count: number }>,
    );

    return Object.entries(byType)
      .map(([name, data]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        cooling: Math.round(data.cooling * 10) / 10,
        count: data.count,
      }))
      .sort((a, b) => b.cooling - a.cooling)
      .slice(0, 6);
  }, [selectedCity, selectedDate]);

  const colors = ['#10b981', '#14b8a6', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-semibold">
          <TrendingDown className="h-4 w-4 text-emerald-500" />
          Projected Cooling · {selectedCity.name}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 sm:px-6">
        <div className="h-[200px] sm:h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="rgba(255,255,255,0.06)" />
              <XAxis
                type="number"
                tick={{ fontSize: 10, fill: '#9ca3af' }}
                stroke="rgba(255,255,255,0.12)"
                tickFormatter={(value) => `-${value}°C`}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 10, fill: '#d1d5db' }}
                stroke="rgba(255,255,255,0.12)"
                width={90}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f161d',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#f3f4f6',
                }}
                formatter={(value) => [`-${value}°C`, 'Cooling Effect']}
              />
              <Bar dataKey="cooling" radius={[0, 4, 4, 0]}>
                {data.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">
          Estimated cooling effect by infrastructure type
        </p>
      </CardContent>
    </Card>
  );
}
