import { GoogleGenAI, Type } from '@google/genai';
import {
  AgentId,
  AgentOutput,
  AnalysisResult,
  CommandCenterState,
  DetectionBox,
  RiskLevel,
} from '../src/types/disaster';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add a valid key in Settings > Secrets, or switch to Simulated YOLO v8 + OpenCV mode.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function analyzeImageWithGemini(params: {
  imageBase64: string;
  mimeType: string;
  imageName: string;
  sectorName: string;
  coordinates: [number, number];
}): Promise<AnalysisResult> {
  const ai = getGeminiClient();
  const base64Clean = params.imageBase64.replace(/^data:[^;]+;base64,/, '');

  const prompt = `You are ResQVision's Vision & Damage AI Engine analyzing an aerial/satellite disaster reconnaissance photograph for "${params.sectorName}".
Detect all visible disaster indicators in the image:
1. "Flood Zone" (submerged streets, river overflow, standing floodwater)
2. "Damaged Building" (collapsed roofs, shattered walls, structural debris)
3. "Blocked Road" (washed-out bridges, landslides, debris or floodwater cutting off roads)
4. "Stranded Vehicle" (submerged or trapped vehicles)

For each detection, return bounding boxes normalized to [ymin, xmin, ymax, xmax] on a 0..1000 integer scale.
Also provide realistic quantitative estimates for affectedAreaKm2, damagedBuildingsCount, floodZonesCount, blockedRoadsCount, overallRisk ("Critical", "High", "Moderate", or "Low"), and a concise operational summary.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType || 'image/jpeg',
            data: base64Clean,
          },
        },
        { text: prompt },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          affectedAreaKm2: { type: Type.NUMBER },
          damagedBuildingsCount: { type: Type.INTEGER },
          floodZonesCount: { type: Type.INTEGER },
          blockedRoadsCount: { type: Type.INTEGER },
          overallRisk: { type: Type.STRING },
          boxes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
                ymin: { type: Type.INTEGER },
                xmin: { type: Type.INTEGER },
                ymax: { type: Type.INTEGER },
                xmax: { type: Type.INTEGER },
                severity: { type: Type.STRING },
                notes: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as {
    summary?: string;
    affectedAreaKm2?: number;
    damagedBuildingsCount?: number;
    floodZonesCount?: number;
    blockedRoadsCount?: number;
    overallRisk?: string;
    boxes?: Array<{
      label?: string;
      confidence?: number;
      ymin?: number;
      xmin?: number;
      ymax?: number;
      xmax?: number;
      severity?: string;
      notes?: string;
    }>;
  };

  const validRisk: RiskLevel =
    parsed.overallRisk === 'Critical' ||
    parsed.overallRisk === 'High' ||
    parsed.overallRisk === 'Moderate' ||
    parsed.overallRisk === 'Low'
      ? parsed.overallRisk
      : 'High';

  const boxes: DetectionBox[] = (parsed.boxes ?? []).slice(0, 14).map((b, idx) => {
    const label =
      b.label === 'Flood Zone' ||
      b.label === 'Damaged Building' ||
      b.label === 'Blocked Road' ||
      b.label === 'Stranded Vehicle'
        ? b.label
        : 'Flood Zone';
    const severity =
      b.severity === 'Critical' || b.severity === 'High' || b.severity === 'Moderate'
        ? b.severity
        : 'High';
    return {
      id: `det-${Date.now()}-${idx}`,
      label,
      confidence: Math.min(0.99, Math.max(0.55, Number(b.confidence ?? 0.88))),
      bbox: [
        Math.max(0, Math.min(950, Number(b.ymin ?? 100))),
        Math.max(0, Math.min(950, Number(b.xmin ?? 100))),
        Math.max(50, Math.min(1000, Number(b.ymax ?? 350))),
        Math.max(50, Math.min(1000, Number(b.xmax ?? 350))),
      ],
      severity,
      notes: b.notes || `${label} detected by Gemini Vision AI`,
    };
  });

  const confidenceAvg =
    boxes.length > 0
      ? Number((boxes.reduce((acc, b) => acc + b.confidence, 0) / boxes.length).toFixed(2))
      : 0.9;

  return {
    id: `analysis-${Date.now()}`,
    imageName: params.imageName,
    sectorName: params.sectorName,
    mode: 'gemini-vision',
    isSimulated: false,
    timestamp: new Date().toISOString(),
    summary:
      parsed.summary ||
      `Multimodal Vision analysis detected ${boxes.length} hazard features in ${params.sectorName}.`,
    affectedAreaKm2: Number((parsed.affectedAreaKm2 ?? 3.4).toFixed(2)),
    damagedBuildingsCount: Math.max(0, Number(parsed.damagedBuildingsCount ?? 8)),
    floodZonesCount: Math.max(0, Number(parsed.floodZonesCount ?? 2)),
    blockedRoadsCount: Math.max(0, Number(parsed.blockedRoadsCount ?? 2)),
    overallRisk: validRisk,
    confidenceAvg,
    boxes,
    coordinates: params.coordinates,
    committedToDashboard: false,
  };
}

export function runSimulatedYoloPipeline(params: {
  imageName: string;
  sectorName: string;
  coordinates: [number, number];
  samplePreset?: string;
}): AnalysisResult {
  const nameLower = (params.samplePreset || params.imageName).toLowerCase();

  let boxes: DetectionBox[];
  let summary: string;
  let affectedAreaKm2: number;
  let damagedBuildingsCount: number;
  let floodZonesCount: number;
  let blockedRoadsCount: number;
  let overallRisk: RiskLevel;

  if (nameLower.includes('damage') || nameLower.includes('structural') || nameLower.includes('collapse')) {
    overallRisk = 'Critical';
    affectedAreaKm2 = 3.8;
    damagedBuildingsCount = 19;
    floodZonesCount = 1;
    blockedRoadsCount = 4;
    summary =
      '[SIMULATED YOLO v8 + OpenCV] Canny-edge structural contour analysis flagged severe multi-story roof collapse and heavy arterial debris blockage.';
    boxes = [
      {
        id: 'sim-d-1',
        label: 'Damaged Building',
        confidence: 0.96,
        bbox: [190, 220, 620, 720],
        severity: 'Critical',
        notes: 'Primary concrete roof collapse & facade fracture (OpenCV edge density 0.84)',
      },
      {
        id: 'sim-d-2',
        label: 'Blocked Road',
        confidence: 0.93,
        bbox: [600, 140, 860, 560],
        severity: 'Critical',
        notes: 'Debris field obstructing intersection lanes',
      },
      {
        id: 'sim-d-3',
        label: 'Damaged Building',
        confidence: 0.89,
        bbox: [220, 730, 440, 930],
        severity: 'High',
        notes: 'Secondary structural shearing on adjacent commercial block',
      },
      {
        id: 'sim-d-4',
        label: 'Blocked Road',
        confidence: 0.87,
        bbox: [360, 680, 620, 910],
        severity: 'High',
        notes: 'Rubble spillover blocking eastbound emergency access',
      },
      {
        id: 'sim-d-5',
        label: 'Stranded Vehicle',
        confidence: 0.84,
        bbox: [780, 650, 960, 880],
        severity: 'Moderate',
        notes: 'Transit bus & service vehicles immobilized near debris zone',
      },
    ];
  } else if (nameLower.includes('bridge') || nameLower.includes('roadblock') || nameLower.includes('landslide')) {
    overallRisk = 'High';
    affectedAreaKm2 = 4.6;
    damagedBuildingsCount = 7;
    floodZonesCount = 3;
    blockedRoadsCount = 3;
    summary =
      '[SIMULATED YOLO v8 + OpenCV] Detected washed-out bridge abutment, hillside landslide debris blocking highway, and rising river channel isolating valley homes.';
    boxes = [
      {
        id: 'sim-b-1',
        label: 'Blocked Road',
        confidence: 0.95,
        bbox: [490, 290, 680, 740],
        severity: 'Critical',
        notes: 'Collapsed bridge approach span severing east-west transit',
      },
      {
        id: 'sim-b-2',
        label: 'Blocked Road',
        confidence: 0.91,
        bbox: [180, 140, 480, 460],
        severity: 'High',
        notes: 'Landslide mud & timber debris covering north highway lane',
      },
      {
        id: 'sim-b-3',
        label: 'Flood Zone',
        confidence: 0.94,
        bbox: [40, 420, 960, 790],
        severity: 'High',
        notes: 'Swollen sediment-heavy river channel breaching east bank',
      },
      {
        id: 'sim-b-4',
        label: 'Damaged Building',
        confidence: 0.85,
        bbox: [330, 710, 520, 860],
        severity: 'High',
        notes: 'Waterlogged residential structures adjacent to riverbank',
      },
    ];
  } else {
    overallRisk = 'Critical';
    affectedAreaKm2 = 5.2;
    damagedBuildingsCount = 14;
    floodZonesCount = 4;
    blockedRoadsCount = 5;
    summary =
      '[SIMULATED YOLO v8 + OpenCV] HSV water-mask segmentation identified 58% street inundation, submerged vehicles, and coastal seawall overtopping.';
    boxes = [
      {
        id: 'sim-f-1',
        label: 'Flood Zone',
        confidence: 0.96,
        bbox: [440, 120, 620, 940],
        severity: 'Critical',
        notes: 'East-west avenue submerged under >1.4m turbid floodwater',
      },
      {
        id: 'sim-f-2',
        label: 'Flood Zone',
        confidence: 0.94,
        bbox: [100, 440, 920, 590],
        severity: 'Critical',
        notes: 'North-south corridor flooded; impassable to standard ambulances',
      },
      {
        id: 'sim-f-3',
        label: 'Damaged Building',
        confidence: 0.88,
        bbox: [220, 200, 450, 430],
        severity: 'High',
        notes: 'Ground-floor inundation & roof shingle uplift detected',
      },
      {
        id: 'sim-f-4',
        label: 'Stranded Vehicle',
        confidence: 0.86,
        bbox: [460, 350, 560, 480],
        severity: 'Moderate',
        notes: 'Multiple passenger vehicles trapped in mid-intersection surge',
      },
      {
        id: 'sim-f-5',
        label: 'Blocked Road',
        confidence: 0.91,
        bbox: [520, 20, 760, 160],
        severity: 'High',
        notes: 'Harbour marina seawall breach blocking waterfront perimeter',
      },
    ];
  }

  const confidenceAvg = Number(
    (boxes.reduce((acc, b) => acc + b.confidence, 0) / boxes.length).toFixed(2)
  );

  return {
    id: `analysis-sim-${Date.now()}`,
    imageName: params.imageName,
    sectorName: params.sectorName,
    mode: 'simulated-yolo',
    isSimulated: true,
    timestamp: new Date().toISOString(),
    summary,
    affectedAreaKm2,
    damagedBuildingsCount,
    floodZonesCount,
    blockedRoadsCount,
    overallRisk,
    confidenceAvg,
    boxes,
    coordinates: params.coordinates,
    committedToDashboard: false,
  };
}

export async function runAgentsWithGemini(
  state: CommandCenterState,
  targetAgentId?: AgentId
): Promise<AgentOutput[]> {
  const ai = getGeminiClient();

  const snapshot = {
    scenario: state.scenarioTitle,
    region: state.scenarioRegion,
    zones: state.zones.map((z) => ({
      name: z.name,
      riskLevel: z.riskLevel,
      riskScore: z.riskScore,
      affectedAreaKm2: z.affectedAreaKm2,
      damagedBuildings: z.damagedBuildings,
      floodDepthMeters: z.floodDepthMeters,
      blockedRoads: z.blockedRoads,
      populationAtRisk: z.populationAtRisk,
      status: z.status,
    })),
    hospitals: state.hospitals.map((h) => ({
      name: h.name,
      availableBeds: h.availableBeds,
      traumaLevel: h.traumaLevel,
    })),
    routes: state.routes.map((r) => ({
      name: r.name,
      status: r.status,
      estimatedMinutes: r.estimatedMinutes,
      blockageReason: r.blockageReason,
    })),
    isolationCommunities: state.isolationCommunities.map((c) => ({
      name: c.communityName,
      isolationProbabilityPct: c.isolationProbabilityPct,
      hoursUntilIsolation: c.hoursUntilIsolation,
      isolationStatus: c.isolationStatus,
    })),
    availableResources: state.resources.map((r) => ({
      type: r.type,
      availableUnits: r.availableUnits,
    })),
  };

  const agentIdsToRun = targetAgentId
    ? state.agents.filter((a) => a.id === targetAgentId)
    : state.agents;

  const prompt = `You are the ResQVision Multi-Agent Command Engine.
Analyze this live operational snapshot:
${JSON.stringify(snapshot)}

Produce updated intelligence outputs for these agents: ${agentIdsToRun.map((a) => `${a.id} (${a.name}: ${a.role})`).join(', ')}.
Each output must reference actual zone names, hospital capacities, blocked/open routes, and resource counts from the snapshot.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            summary: { type: Type.STRING },
            findings: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            recommendation: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
          },
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '[]').trim()) as Array<{
    id?: string;
    summary?: string;
    findings?: string[];
    recommendation?: string;
    confidence?: number;
  }>;

  const now = new Date().toISOString();
  return state.agents.map((agent) => {
    const match = parsed.find((p) => p.id === agent.id);
    if (!match) return agent;
    return {
      ...agent,
      status: 'completed',
      isSimulated: false,
      confidence: Math.min(0.99, Math.max(0.7, Number(match.confidence ?? 0.93))),
      latencyMs: Math.floor(320 + Math.random() * 260),
      summary: match.summary || agent.summary,
      findings: match.findings && match.findings.length > 0 ? match.findings : agent.findings,
      recommendation: match.recommendation || agent.recommendation,
      updatedAt: now,
    };
  });
}

export function runSimulatedAgents(
  state: CommandCenterState,
  targetAgentId?: AgentId
): AgentOutput[] {
  const now = new Date().toISOString();
  const criticalZones = state.zones.filter((z) => z.riskLevel === 'Critical');
  const topZone = criticalZones[0] || state.zones[0];
  const totalDamaged = state.zones.reduce((s, z) => s + z.damagedBuildings, 0);
  const totalArea = state.zones.reduce((s, z) => s + z.affectedAreaKm2, 0).toFixed(1);
  const openRoutes = state.routes.filter((r) => r.status === 'Accessible');
  const blockedRoutes = state.routes.filter((r) => r.status === 'Blocked');
  const topIso = [...state.isolationCommunities].sort(
    (a, b) => b.isolationProbabilityPct - a.isolationProbabilityPct
  )[0];
  const readyUnits = state.resources.reduce((s, r) => s + r.availableUnits, 0);

  const updates: Record<AgentId, Partial<AgentOutput>> = {
    vision: {
      summary: `[Simulated] Segmented ${state.zones.length} active sectors totaling ${totalArea} km² across ${state.scenarioTitle}.`,
      findings: [
        `Highest water/debris signature observed in ${topZone?.name ?? 'Primary Sector'}.`,
        `${state.analyses.length} uploaded reconnaissance frames fused into baseline mosaic.`,
      ],
      recommendation: `Schedule high-frequency drone sweeps over ${topZone?.sector ?? 'Sector A'} every 30 minutes.`,
      metrics: { SectorsTracked: state.zones.length, TotalAreaKm2: totalArea },
    },
    damage: {
      summary: `[Simulated] Aggregated ${totalDamaged} damaged structures across monitored polygons.`,
      findings: [
        `${topZone?.name ?? 'Sector A'} accounts for ${topZone?.damagedBuildings ?? 0} damaged buildings.`,
        `Structural integrity index dropped to ${topZone?.structuralIndex ?? 40}% in core zone.`,
      ],
      recommendation: `Prioritize urban search-and-rescue teams and Heavy Excavators for ${topZone?.name}.`,
      metrics: { DamagedTotal: totalDamaged, CoreIntegrity: `${topZone?.structuralIndex ?? 40}%` },
    },
    geo: {
      summary: `[Simulated] Mapped flood contours and ${blockedRoutes.length} impassable road segments.`,
      findings: [
        `Peak water depth measured at ${Math.max(...state.zones.map((z) => z.floodDepthMeters))}m.`,
        topIso
          ? `${topIso.communityName} elevation bottleneck yields ${topIso.isolationProbabilityPct}% isolation risk.`
          : 'Hydrology models calibrated for 24h drainage window.',
      ],
      recommendation: 'Reroute supply convoys above +3.5m topographic elevation lines.',
      metrics: { PeakFloodM: Math.max(...state.zones.map((z) => z.floodDepthMeters)), BlockedArteries: blockedRoutes.length },
    },
    risk: {
      summary: `[Simulated] Computed dynamic threat index; ${criticalZones.length} Critical zones require urgent triage.`,
      findings: [
        `${topZone?.name} scored ${topZone?.riskScore}/100 with ${topZone?.populationAtRisk.toLocaleString()} residents at risk.`,
        `Water rise velocity of ${topZone?.waterRiseRateCmHr ?? 0} cm/hr driving escalation.`,
      ],
      recommendation: `Maintain Critical alert posture on ${topZone?.name} until evacuation exceeds 80%.`,
      metrics: { CriticalCount: criticalZones.length, PeakScore: topZone?.riskScore ?? 90 },
    },
    route: {
      summary: `[Simulated] Identified ${openRoutes.length} clear medical evacuation corridors and ${blockedRoutes.length} blocked links.`,
      findings: [
        openRoutes[0]
          ? `${openRoutes[0].name} remains clear (${openRoutes[0].estimatedMinutes} min transit).`
          : 'No fully clear arterial roads; rely on amphibious/air corridors.',
        blockedRoutes[0]
          ? `${blockedRoutes[0].name} impassable: ${blockedRoutes[0].blockageReason}.`
          : 'Monitor bridge approaches for debris accumulation.',
      ],
      recommendation: `Lock EMS dispatch routing onto ${openRoutes[0]?.name ?? 'high-clearance bypasses'}.`,
      metrics: { ClearRoutes: openRoutes.length, BlockedRoutes: blockedRoutes.length },
    },
    rescue: {
      summary: `[Simulated] Allocated from ${readyUnits} standby emergency units across 6 fleet categories.`,
      findings: [
        `${state.hospitals[0]?.name} has ${state.hospitals[0]?.availableBeds} trauma beds ready.`,
        topIso
          ? `Recommended ${topIso.recommendedSupply} staging for ${topIso.communityName} (${topIso.hoursUntilIsolation}h window).`
          : 'Fleet balanced across active sectors.',
      ],
      recommendation: `Dispatch priority rescue boats & medical teams to ${topZone?.name}.`,
      metrics: { StandbyUnits: readyUnits, PendingDispatches: state.dispatches.filter((d) => d.status === 'Pending').length },
    },
    coordinator: {
      summary: `[Simulated] Synchronized 6-agent intelligence into unified incident response directives.`,
      findings: [
        `Priority 1: Extract high-risk blocks in ${topZone?.name} via ${openRoutes[0]?.name ?? 'amphibious units'}.`,
        topIso
          ? `Priority 2: Pre-position ${topIso.recommendedSupply} relief for ${topIso.communityName}.`
          : 'Priority 2: Maintain hospital trauma capacity buffer.',
      ],
      recommendation: 'Approve pending Priority 1 dispatch and export updated GeoJSON/CSV brief.',
      metrics: { SyncedAgents: 7, TotalPopAtRisk: state.zones.reduce((s, z) => s + z.populationAtRisk, 0) },
    },
  };

  return state.agents.map((agent) => {
    if (targetAgentId && agent.id !== targetAgentId) {
      return agent;
    }
    const upd = updates[agent.id];
    return {
      ...agent,
      ...upd,
      status: 'completed',
      isSimulated: true,
      latencyMs: Math.floor(140 + Math.random() * 140),
      updatedAt: now,
    };
  });
}
