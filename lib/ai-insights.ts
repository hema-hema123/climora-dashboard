import type {
  City,
  CityStats,
  GreenInfrastructureRecommendation,
  HeatZone,
} from '@/types';

export type AiInsightsMode = 'recommendations' | 'report';

export interface AiActionInsight {
  title: string;
  rationale: string;
  expectedImpact: string;
}

export interface AiOptimizePlan {
  treeCanopyBoost: number; // 0-60, step 5
  coolRoofsPercent: number; // 0-80, step 5
  waterMistingUnits: number; // 0-30, step 2
}

export interface AiOptimizeRequest {
  mode: 'optimize';
  city: Pick<City, 'id' | 'name' | 'province' | 'population' | 'area'>;
  stats: Pick<
    CityStats,
    | 'avgUrbanTemp'
    | 'avgRuralTemp'
    | 'heatIslandIntensity'
    | 'hotspotCount'
    | 'greenCoverage'
    | 'vulnerablePopulation'
  >;
  heatZones: Array<
    Pick<
      HeatZone,
      'name' | 'severity' | 'avgTemperature' | 'maxTemperature' | 'area' | 'vulnerabilityScore'
    >
  >;
  currentPlan: AiOptimizePlan;
}

export interface AiOptimizeResponse {
  source: 'gemini' | 'fallback';
  model: string;
  generatedAt: string;
  treeCanopyBoost: number;
  coolRoofsPercent: number;
  waterMistingUnits: number;
  reasoning: string;
  notice?: string;
}

export interface AiInsightsRequest {
  city: Pick<City, 'id' | 'name' | 'province' | 'population' | 'area'>;
  stats: Pick<
    CityStats,
    | 'avgUrbanTemp'
    | 'avgRuralTemp'
    | 'heatIslandIntensity'
    | 'hotspotCount'
    | 'greenCoverage'
    | 'vulnerablePopulation'
  >;
  heatZones: Array<
    Pick<
      HeatZone,
      'name' | 'severity' | 'avgTemperature' | 'maxTemperature' | 'area' | 'vulnerabilityScore'
    >
  >;
  recommendations: Array<
    Pick<
      GreenInfrastructureRecommendation,
      'name' | 'type' | 'priority' | 'estimatedCost' | 'estimatedCoolingEffect' | 'area' | 'benefitScore'
    >
  >;
  mode: AiInsightsMode;
  focusQuestion?: string;
}

export interface AiInsightsResponse {
  source: 'gemini' | 'fallback';
  model: string;
  generatedAt: string;
  summary: string;
  topActions: AiActionInsight[];
  policyNote: string;
  notice?: string;
}

function formatLakhs(value: number): string {
  return `${(value / 100000).toFixed(2)} lakh`;
}

export function resolveGeminiEndpoint(apiKey: string, model: string): {
  endpoint: string;
  providerLabel: 'Vertex AI Express' | 'Gemini API';
} {
  const encodedModel = encodeURIComponent(model);
  if (apiKey.startsWith('AQ.')) {
    return {
      endpoint: `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodedModel}:generateContent`,
      providerLabel: 'Vertex AI Express',
    };
  }
  return {
    endpoint: `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent`,
    providerLabel: 'Gemini API',
  };
}

export function buildFallbackInsights(
  payload: AiInsightsRequest,
  notice?: string,
): AiInsightsResponse {
  const { city, stats, heatZones, recommendations, mode, focusQuestion } = payload;

  const sortedZones = [...heatZones].sort((a, b) => b.vulnerabilityScore - a.vulnerabilityScore);
  const hottestZone = sortedZones[0];
  const secondaryZone = sortedZones[1];

  const sortedRecs = [...recommendations].sort(
    (a, b) => b.benefitScore - a.benefitScore || b.estimatedCoolingEffect - a.estimatedCoolingEffect,
  );
  const topRecs = sortedRecs.slice(0, 3);

  const severityLabel =
    stats.heatIslandIntensity >= 4
      ? 'severe'
      : stats.heatIslandIntensity >= 2.5
        ? 'elevated'
        : 'moderate';

  const focusClause = focusQuestion?.trim()
    ? ` Focus applied: "${focusQuestion.trim()}".`
    : '';

  const summary =
    mode === 'report'
      ? `${city.name}, ${city.province} shows a ${severityLabel} urban heat island differential of +${stats.heatIslandIntensity.toFixed(1)}°C (urban mean ${stats.avgUrbanTemp.toFixed(1)}°C vs. rural ${stats.avgRuralTemp.toFixed(1)}°C), with ${stats.hotspotCount} flagged hotspots and ~${formatLakhs(stats.vulnerablePopulation)} residents exposed.${hottestZone ? ` Highest risk is concentrated in ${hottestZone.name} (vulnerability ${hottestZone.vulnerabilityScore.toFixed(0)}/100, peak ${hottestZone.maxTemperature.toFixed(1)}°C).` : ''}${focusClause}`
      : `${city.name} currently faces a +${stats.heatIslandIntensity.toFixed(1)}°C heat island gap with ${stats.greenCoverage.toFixed(1)}% green coverage.${hottestZone ? ` Prioritize cooling near ${hottestZone.name}${secondaryZone ? ` and ${secondaryZone.name}` : ''} for maximum immediate relief.` : ''}${focusClause}`;

  const topActions: AiActionInsight[] = topRecs.map((rec) => {
    const costLakhs = (rec.estimatedCost / 100000).toFixed(1);
    const typeLabel = rec.type.replaceAll('_', ' ');
    return {
      title: `${rec.name} (${rec.priority.toUpperCase()})`,
      rationale: `High-benefit ${typeLabel} option (score ${rec.benefitScore}/100) suited for ${hottestZone ? `${hottestZone.name} and adjacent dense corridors` : `priority wards in ${city.name}`}.`,
      expectedImpact: `Est. -${rec.estimatedCoolingEffect.toFixed(1)}°C local cooling · ₹${costLakhs} L · ${rec.area.toLocaleString('en-IN')} m²`,
    };
  });

  if (topActions.length === 0) {
    topActions.push({
      title: 'Expand Priority Tree Canopy',
      rationale: `Low vegetative coverage (${stats.greenCoverage.toFixed(1)}%) drives daytime heat retention in ${city.name}.`,
      expectedImpact: 'Est. -1.0°C to -2.0°C corridor cooling over 2–3 seasons',
    });
  }

  const policyNote =
    stats.greenCoverage < 20
      ? `Because green coverage in ${city.name} is ${stats.greenCoverage.toFixed(1)}%, combine short-term cool roofs and shaded transit stops with a multi-year ward canopy mandate aligned to the NDMA Heat Action Plan.`
      : `Coordinate phased deployment with municipal ward officers, prioritizing vulnerable populations (~${formatLakhs(stats.vulnerablePopulation)} at risk) and tracking post-intervention temperature drops against the ${stats.avgRuralTemp.toFixed(1)}°C rural baseline.`;

  return {
    source: 'fallback',
    model: 'rule-based-fallback',
    generatedAt: new Date().toISOString(),
    summary,
    topActions,
    policyNote,
    notice:
      notice ??
      'Set GEMINI_API_KEY in .env.local to enable live Gemini AI generation; showing rule-based analysis from current city data.',
  };
}

export function buildGeminiPrompt(payload: AiInsightsRequest): string {
  const compactZones = payload.heatZones.slice(0, 6).map((z) => ({
    name: z.name,
    severity: z.severity,
    avgTempC: Number(z.avgTemperature.toFixed(1)),
    maxTempC: Number(z.maxTemperature.toFixed(1)),
    areaKm2: Number(z.area.toFixed(2)),
    vulnerabilityScore: Math.round(z.vulnerabilityScore),
  }));

  const compactRecs = payload.recommendations.slice(0, 8).map((r) => ({
    name: r.name,
    type: r.type,
    priority: r.priority,
    estimatedCostINR: Math.round(r.estimatedCost),
    estimatedCoolingC: Number(r.estimatedCoolingEffect.toFixed(1)),
    areaSqM: Math.round(r.area),
    benefitScore: Math.round(r.benefitScore),
  }));

  const focusLine = payload.focusQuestion?.trim()
    ? `User focus request: ${payload.focusQuestion.trim()}`
    : 'User focus request: General prioritization for maximum cooling and equity impact.';

  const modeInstruction =
    payload.mode === 'report'
      ? 'Write an executive municipal policy brief suitable for a Heat Action Plan dossier.'
      : 'Write concise, practical recommendations for an urban planner viewing the live dashboard.';

  return [
    'You are Climora AI, an urban climate resilience assistant.',
    modeInstruction,
    'Use ONLY the city metrics, heat zones, and candidate interventions provided below. Do not invent sensor measurements or claim trained ML forecasts.',
    focusLine,
    '',
    `City: ${payload.city.name}, ${payload.city.province} (population ${payload.city.population}, area ${payload.city.area} km²)`,
    `Stats: urbanMean=${payload.stats.avgUrbanTemp.toFixed(1)}°C, ruralMean=${payload.stats.avgRuralTemp.toFixed(1)}°C, uhiIntensity=+${payload.stats.heatIslandIntensity.toFixed(1)}°C, hotspots=${payload.stats.hotspotCount}, greenCoverage=${payload.stats.greenCoverage.toFixed(1)}%, vulnerablePopulation=${payload.stats.vulnerablePopulation}`,
    `Heat Zones: ${JSON.stringify(compactZones)}`,
    `Candidate Interventions: ${JSON.stringify(compactRecs)}`,
    '',
    'Respond strictly as valid JSON matching this exact schema:',
    '{"summary":"2-3 sentence grounded assessment","topActions":[{"title":"short action title","rationale":"1 concise sentence tied to a specific zone/metric","expectedImpact":"cooling/cost/area impact from the input data"}],"policyNote":"1-2 sentence implementation or equity recommendation"}',
    'Include exactly 3 items in topActions.',
  ].join('\n');
}

export function parseGeminiJsonResponse(rawText: string): {
  summary: string;
  topActions: AiActionInsight[];
  policyNote: string;
} | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object') return null;
  const obj = parsed as Record<string, unknown>;

  if (typeof obj.summary !== 'string' || !obj.summary.trim()) return null;
  if (typeof obj.policyNote !== 'string' || !obj.policyNote.trim()) return null;
  if (!Array.isArray(obj.topActions) || obj.topActions.length === 0) return null;

  const topActions: AiActionInsight[] = [];
  for (const item of obj.topActions.slice(0, 3)) {
    if (!item || typeof item !== 'object') continue;
    const action = item as Record<string, unknown>;
    if (
      typeof action.title === 'string' &&
      action.title.trim() &&
      typeof action.rationale === 'string' &&
      action.rationale.trim() &&
      typeof action.expectedImpact === 'string' &&
      action.expectedImpact.trim()
    ) {
      topActions.push({
        title: action.title.trim(),
        rationale: action.rationale.trim(),
        expectedImpact: action.expectedImpact.trim(),
      });
    }
  }

  if (topActions.length === 0) return null;

  return {
    summary: obj.summary.trim(),
    topActions,
    policyNote: obj.policyNote.trim(),
  };
}

function clampToStep(value: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  return Math.round(clamped / step) * step;
}

export function buildFallbackOptimization(
  payload: AiOptimizeRequest,
  notice?: string,
): AiOptimizeResponse {
  const { city, stats, heatZones } = payload;
  const hottestZone = [...heatZones].sort((a, b) => b.vulnerabilityScore - a.vulnerabilityScore)[0];

  const treeRaw = stats.greenCoverage < 15 ? 45 : stats.greenCoverage < 22 ? 35 : 25;
  const roofRaw =
    stats.heatIslandIntensity >= 4 ? 60 : stats.heatIslandIntensity >= 2.5 ? 45 : 30;
  const mistRaw =
    stats.vulnerablePopulation >= 2000000 ? 22 : stats.vulnerablePopulation >= 800000 ? 16 : 10;

  const treeCanopyBoost = clampToStep(treeRaw, 0, 60, 5);
  const coolRoofsPercent = clampToStep(roofRaw, 0, 80, 5);
  const waterMistingUnits = clampToStep(mistRaw, 0, 30, 2);

  const reasoning = `Recommended for ${city.name} based on +${stats.heatIslandIntensity.toFixed(1)}°C UHI intensity, ${stats.greenCoverage.toFixed(1)}% green cover${hottestZone ? `, and peak risk in ${hottestZone.name}` : ''}. Targets high-albedo cool roofs for rapid heat deflection alongside shaded canopy expansion and transit misting.`;

  return {
    source: 'fallback',
    model: 'rule-based-fallback',
    generatedAt: new Date().toISOString(),
    treeCanopyBoost,
    coolRoofsPercent,
    waterMistingUnits,
    reasoning,
    notice:
      notice ??
      'Set GEMINI_API_KEY in .env.local to use live Gemini AI optimization; showing deterministic recommendation.',
  };
}

export function buildGeminiOptimizePrompt(payload: AiOptimizeRequest): string {
  const topZones = payload.heatZones.slice(0, 5).map((z) => ({
    name: z.name,
    severity: z.severity,
    maxTempC: Number(z.maxTemperature.toFixed(1)),
    vulnerabilityScore: Math.round(z.vulnerabilityScore),
  }));

  return [
    'You are Climora AI, an urban cooling planner.',
    'Recommend an optimal combination of three municipal cooling sliders for this city using ONLY the data below.',
    'Slider constraints:',
    '- treeCanopyBoost: integer 0 to 60 (multiple of 5) — % increase in roadside shade trees (max cooling 1.8°C at 100%, cost 0.28 Cr per %)',
    '- coolRoofsPercent: integer 0 to 80 (multiple of 5) — % of priority roofs coated (max cooling 1.2°C at 100%, cost 0.19 Cr per %)',
    '- waterMistingUnits: integer 0 to 30 (multiple of 2) — transit misting stations (0.9°C at 20 units, cost 0.12 Cr per unit)',
    '',
    `City: ${payload.city.name}, ${payload.city.province} (population ${payload.city.population}, area ${payload.city.area} km²)`,
    `Stats: urbanMean=${payload.stats.avgUrbanTemp.toFixed(1)}°C, ruralMean=${payload.stats.avgRuralTemp.toFixed(1)}°C, uhiIntensity=+${payload.stats.heatIslandIntensity.toFixed(1)}°C, hotspots=${payload.stats.hotspotCount}, greenCoverage=${payload.stats.greenCoverage.toFixed(1)}%, vulnerablePopulation=${payload.stats.vulnerablePopulation}`,
    `Top Heat Zones: ${JSON.stringify(topZones)}`,
    `Current sliders: ${JSON.stringify(payload.currentPlan)}`,
    '',
    'Respond strictly as valid JSON matching this schema:',
    '{"treeCanopyBoost":40,"coolRoofsPercent":50,"waterMistingUnits":16,"reasoning":"1-2 concise sentences explaining why this mix fits the city metrics and hottest zone."}',
  ].join('\n');
}

export function parseGeminiOptimizeResponse(rawText: string): {
  treeCanopyBoost: number;
  coolRoofsPercent: number;
  waterMistingUnits: number;
  reasoning: string;
} | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object') return null;
  const obj = parsed as Record<string, unknown>;

  if (
    typeof obj.treeCanopyBoost !== 'number' ||
    !Number.isFinite(obj.treeCanopyBoost) ||
    typeof obj.coolRoofsPercent !== 'number' ||
    !Number.isFinite(obj.coolRoofsPercent) ||
    typeof obj.waterMistingUnits !== 'number' ||
    !Number.isFinite(obj.waterMistingUnits) ||
    typeof obj.reasoning !== 'string' ||
    !obj.reasoning.trim()
  ) {
    return null;
  }

  return {
    treeCanopyBoost: clampToStep(obj.treeCanopyBoost, 0, 60, 5),
    coolRoofsPercent: clampToStep(obj.coolRoofsPercent, 0, 80, 5),
    waterMistingUnits: clampToStep(obj.waterMistingUnits, 0, 30, 2),
    reasoning: obj.reasoning.trim(),
  };
}
