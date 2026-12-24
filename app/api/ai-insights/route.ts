import { NextResponse } from 'next/server';
import {
  type AiInsightsMode,
  type AiInsightsRequest,
  type AiOptimizeRequest,
  buildFallbackInsights,
  buildFallbackOptimization,
  buildGeminiOptimizePrompt,
  buildGeminiPrompt,
  parseGeminiJsonResponse,
  parseGeminiOptimizeResponse,
  resolveGeminiEndpoint,
} from '@/lib/ai-insights';

function isValidMode(value: unknown): value is AiInsightsMode {
  return value === 'recommendations' || value === 'report';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseRequestPayload(body: unknown): AiInsightsRequest | null {
  if (!body || typeof body !== 'object') return null;
  const input = body as Record<string, unknown>;

  const city = input.city as Record<string, unknown> | undefined;
  const stats = input.stats as Record<string, unknown> | undefined;
  if (!city || typeof city.name !== 'string' || !city.name.trim()) return null;
  if (!stats) return null;
  if (
    !isFiniteNumber(stats.avgUrbanTemp) ||
    !isFiniteNumber(stats.avgRuralTemp) ||
    !isFiniteNumber(stats.heatIslandIntensity) ||
    !isFiniteNumber(stats.hotspotCount) ||
    !isFiniteNumber(stats.greenCoverage) ||
    !isFiniteNumber(stats.vulnerablePopulation)
  ) {
    return null;
  }

  const heatZones = Array.isArray(input.heatZones) ? input.heatZones.slice(0, 12) : [];
  const recommendations = Array.isArray(input.recommendations)
    ? input.recommendations.slice(0, 12)
    : [];

  const mode: AiInsightsMode = isValidMode(input.mode) ? input.mode : 'recommendations';
  const focusQuestion =
    typeof input.focusQuestion === 'string' ? input.focusQuestion.trim().slice(0, 200) : undefined;

  const fallbackTemp = stats.avgUrbanTemp;

  return {
    city: {
      id: typeof city.id === 'string' ? city.id.slice(0, 64) : 'city',
      name: city.name.trim().slice(0, 80),
      province: typeof city.province === 'string' ? city.province.trim().slice(0, 80) : '',
      population: isFiniteNumber(city.population) ? city.population : 0,
      area: isFiniteNumber(city.area) ? city.area : 0,
    },
    stats: {
      avgUrbanTemp: fallbackTemp,
      avgRuralTemp: stats.avgRuralTemp,
      heatIslandIntensity: stats.heatIslandIntensity,
      hotspotCount: stats.hotspotCount,
      greenCoverage: stats.greenCoverage,
      vulnerablePopulation: stats.vulnerablePopulation,
    },
    heatZones: heatZones
      .filter((z): z is Record<string, unknown> => Boolean(z && typeof z === 'object'))
      .map((z) => ({
        name: typeof z.name === 'string' ? z.name.slice(0, 100) : 'Unnamed Zone',
        severity:
          z.severity === 'extreme' ||
          z.severity === 'high' ||
          z.severity === 'moderate' ||
          z.severity === 'low'
            ? z.severity
            : 'moderate',
        avgTemperature: isFiniteNumber(z.avgTemperature) ? z.avgTemperature : fallbackTemp,
        maxTemperature: isFiniteNumber(z.maxTemperature) ? z.maxTemperature : fallbackTemp,
        area: isFiniteNumber(z.area) ? z.area : 0,
        vulnerabilityScore: isFiniteNumber(z.vulnerabilityScore) ? z.vulnerabilityScore : 0,
      })),
    recommendations: recommendations
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r) => ({
        name: typeof r.name === 'string' ? r.name.slice(0, 100) : 'Cooling Intervention',
        type:
          r.type === 'urban_park' ||
          r.type === 'green_roof' ||
          r.type === 'tree_planting' ||
          r.type === 'cool_pavement' ||
          r.type === 'bioswale' ||
          r.type === 'permeable_surface' ||
          r.type === 'water_feature'
            ? r.type
            : 'tree_planting',
        priority:
          r.priority === 'critical' ||
          r.priority === 'high' ||
          r.priority === 'medium' ||
          r.priority === 'low'
            ? r.priority
            : 'medium',
        estimatedCost: isFiniteNumber(r.estimatedCost) ? r.estimatedCost : 0,
        estimatedCoolingEffect: isFiniteNumber(r.estimatedCoolingEffect)
          ? r.estimatedCoolingEffect
          : 0,
        area: isFiniteNumber(r.area) ? r.area : 0,
        benefitScore: isFiniteNumber(r.benefitScore) ? r.benefitScore : 0,
      })),
    mode,
    focusQuestion,
  };
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const inputObj = rawBody && typeof rawBody === 'object' ? (rawBody as Record<string, unknown>) : null;
  const isOptimizeMode = inputObj?.mode === 'optimize';

  const payload = parseRequestPayload(rawBody);
  if (!payload) {
    return NextResponse.json(
      { error: 'Missing or invalid city/stats data for AI insights.' },
      { status: 400 },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';

  if (isOptimizeMode) {
    const rawPlan =
      inputObj?.currentPlan && typeof inputObj.currentPlan === 'object'
        ? (inputObj.currentPlan as Record<string, unknown>)
        : {};
    const optimizePayload: AiOptimizeRequest = {
      mode: 'optimize',
      city: payload.city,
      stats: payload.stats,
      heatZones: payload.heatZones,
      currentPlan: {
        treeCanopyBoost: isFiniteNumber(rawPlan.treeCanopyBoost) ? rawPlan.treeCanopyBoost : 25,
        coolRoofsPercent: isFiniteNumber(rawPlan.coolRoofsPercent) ? rawPlan.coolRoofsPercent : 30,
        waterMistingUnits: isFiniteNumber(rawPlan.waterMistingUnits)
          ? rawPlan.waterMistingUnits
          : 12,
      },
    };

    if (!apiKey) {
      return NextResponse.json(buildFallbackOptimization(optimizePayload));
    }

    try {
      const { endpoint, providerLabel } = resolveGeminiEndpoint(apiKey, model);
      const geminiRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: buildGeminiOptimizePrompt(optimizePayload) }],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 500,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (!geminiRes.ok) {
        return NextResponse.json(
          buildFallbackOptimization(
            optimizePayload,
            `${providerLabel} request returned status ${geminiRes.status}; showing rule-based optimization instead.`,
          ),
        );
      }

      const data = (await geminiRes.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{ text?: string }>;
          };
        }>;
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      const parsed = rawText ? parseGeminiOptimizeResponse(rawText) : null;

      if (!parsed) {
        return NextResponse.json(
          buildFallbackOptimization(
            optimizePayload,
            'Could not parse optimization JSON from Gemini; showing rule-based recommendation instead.',
          ),
        );
      }

      return NextResponse.json({
        source: 'gemini',
        model,
        generatedAt: new Date().toISOString(),
        ...parsed,
      });
    } catch {
      return NextResponse.json(
        buildFallbackOptimization(
          optimizePayload,
          'Gemini API unreachable or timed out; showing offline rule-based optimization instead.',
        ),
      );
    }
  }

  if (!apiKey) {
    return NextResponse.json(buildFallbackInsights(payload));
  }

  try {
    const { endpoint, providerLabel } = resolveGeminiEndpoint(apiKey, model);
    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: buildGeminiPrompt(payload) }],
          },
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 900,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!geminiRes.ok) {
      return NextResponse.json(
        buildFallbackInsights(
          payload,
          `${providerLabel} request returned status ${geminiRes.status}; showing rule-based analysis instead.`,
        ),
      );
    }

    const data = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = rawText ? parseGeminiJsonResponse(rawText) : null;

    if (!parsed) {
      return NextResponse.json(
        buildFallbackInsights(
          payload,
          'Could not parse structured output from Gemini; showing rule-based analysis instead.',
        ),
      );
    }

    return NextResponse.json({
      source: 'gemini',
      model,
      generatedAt: new Date().toISOString(),
      ...parsed,
    });
  } catch {
    return NextResponse.json(
      buildFallbackInsights(
        payload,
        'Gemini API unreachable or timed out; showing offline rule-based analysis instead.',
      ),
    );
  }
}
