import { NextResponse } from 'next/server';
import { fetchOpenMeteoCityWeather, fetchOpenMeteoHeatGrid } from '@/lib/api/weather';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number.parseFloat(searchParams.get('lat') ?? '');
  const lng = Number.parseFloat(searchParams.get('lng') ?? '');
  const dateParam = searchParams.get('date') ?? undefined;
  const type = searchParams.get('type') ?? 'point';
  const gridSize = Number.parseInt(searchParams.get('gridSize') ?? '5', 10);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json({ error: 'Invalid latitude or longitude.' }, { status: 400 });
  }

  try {
    if (type === 'grid') {
      const grid = await fetchOpenMeteoHeatGrid(
        lat,
        lng,
        dateParam,
        Number.isFinite(gridSize) ? gridSize : 5,
      );
      const isHistorical = grid[0]?.mode === 'historical';
      return NextResponse.json(
        { points: grid, mode: grid[0]?.mode ?? 'live', source: 'open-meteo' },
        {
          headers: {
            'Cache-Control': isHistorical
              ? 'public, s-maxage=86400, stale-while-revalidate=86400'
              : 'public, s-maxage=300, stale-while-revalidate=600',
          },
        },
      );
    }

    const weather = await fetchOpenMeteoCityWeather(lat, lng, dateParam);
    const cacheHeader =
      weather.mode === 'historical'
        ? 'public, s-maxage=86400, stale-while-revalidate=86400'
        : 'public, s-maxage=300, stale-while-revalidate=600';
    return NextResponse.json(weather, {
      headers: { 'Cache-Control': cacheHeader },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to fetch live weather.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
