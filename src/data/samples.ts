import { CommandCenterState, RiskLevel } from '../types/disaster';

export interface SampleReconImage {
  id: string;
  title: string;
  sectorName: string;
  presetKey: string;
  url: string;
  description: string;
  captureType: string;
}

export const SAMPLE_RECON_IMAGES: SampleReconImage[] = [
  {
    id: 'sample-flood',
    title: 'Coastal Urban Flooding',
    sectorName: 'Harbour Ward 7',
    presetKey: 'flood_urban',
    url: '/src/assets/images/sample_flood_urban_1796099472778.jpg',
    description: 'Nadir drone sweep over inundated residential blocks and submerged intersections.',
    captureType: 'Drone Optical · 120m AGL',
  },
  {
    id: 'sample-damage',
    title: 'Urban Structural Collapse',
    sectorName: 'Central Commercial Block',
    presetKey: 'structural_damage',
    url: '/src/assets/images/sample_structural_damage_1796099473319.jpg',
    description: 'Oblique reconnaissance of roof collapses and debris blocking main four-lane avenue.',
    captureType: 'UAV Recon · 95m AGL',
  },
  {
    id: 'sample-bridge',
    title: 'Washed-Out River Bridge',
    sectorName: 'North Valley Crossing',
    presetKey: 'bridge_roadblock',
    url: '/src/assets/images/sample_bridge_roadblock_1796099473625.jpg',
    description: 'Landslide and abutment failure isolating valley settlements across swollen river.',
    captureType: 'Drone Optical · 150m AGL',
  },
];

export const HERO_SATELLITE_URL = '/src/assets/images/hero_command_satellite_1796099472236.jpg';

export function buildCsvReport(
  state: CommandCenterState,
  riskFilter: RiskLevel | 'All',
  includeDispatches: boolean,
  includeIsolation: boolean
): string {
  const lines: string[] = [];
  lines.push(
    [
      'RecordType',
      'ID',
      'Name',
      'Sector',
      'RiskLevel',
      'RiskScore',
      'Latitude',
      'Longitude',
      'AffectedAreaKm2',
      'DamagedBuildings',
      'FloodDepthM',
      'BlockedRoads',
      'PopulationAtRisk',
      'Status',
      'Source',
      'IsSimulated',
    ].join(',')
  );

  const filteredZones =
    riskFilter === 'All'
      ? state.zones
      : state.zones.filter((z) => z.riskLevel === riskFilter);

  for (const z of filteredZones) {
    lines.push(
      [
        'DisasterZone',
        z.id,
        `"${z.name.replace(/"/g, '""')}"`,
        `"${z.sector.replace(/"/g, '""')}"`,
        z.riskLevel,
        z.riskScore,
        z.coordinates[0],
        z.coordinates[1],
        z.affectedAreaKm2,
        z.damagedBuildings,
        z.floodDepthMeters,
        z.blockedRoads,
        z.populationAtRisk,
        z.status,
        `"${z.source}"`,
        z.isSimulated,
      ].join(',')
    );
  }

  if (includeIsolation) {
    for (const c of state.isolationCommunities) {
      lines.push(
        [
          'IsolationPrediction',
          c.id,
          `"${c.communityName.replace(/"/g, '""')}"`,
          `"${c.sector.replace(/"/g, '""')}"`,
          c.isolationStatus,
          c.isolationProbabilityPct,
          c.coordinates[0],
          c.coordinates[1],
          '',
          '',
          '',
          c.roadLinksTotal - c.roadLinksIntact,
          c.population,
          c.supplyDispatched ? 'Supply Dispatched' : 'Monitoring',
          'Isolation Predictor',
          state.isBaselineSimulated,
        ].join(',')
      );
    }
  }

  if (includeDispatches) {
    for (const d of state.dispatches) {
      lines.push(
        [
          'EmergencyDispatch',
          d.id,
          `"${d.zoneName.replace(/"/g, '""')}"`,
          `Priority #${d.priorityRank}`,
          d.riskLevel,
          d.urgencyScore,
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          d.status,
          `"${d.assignedUnits.map((u) => `${u.count}x ${u.type}`).join('; ') || 'Pending Allocation'}"`,
          state.isBaselineSimulated,
        ].join(',')
      );
    }
  }

  return lines.join('\n');
}

export function buildGeoJsonReport(
  state: CommandCenterState,
  riskFilter: RiskLevel | 'All',
  includeHospitals: boolean,
  includeRoutes: boolean,
  includeIsolation: boolean
) {
  const filteredZones =
    riskFilter === 'All'
      ? state.zones
      : state.zones.filter((z) => z.riskLevel === riskFilter);

  const features: Array<Record<string, unknown>> = [];

  for (const z of filteredZones) {
    features.push({
      type: 'Feature',
      properties: {
        featureType: 'DisasterZone',
        id: z.id,
        name: z.name,
        sector: z.sector,
        riskLevel: z.riskLevel,
        riskScore: z.riskScore,
        affectedAreaKm2: z.affectedAreaKm2,
        damagedBuildings: z.damagedBuildings,
        floodDepthMeters: z.floodDepthMeters,
        blockedRoads: z.blockedRoads,
        populationAtRisk: z.populationAtRisk,
        status: z.status,
        source: z.source,
        isSimulated: z.isSimulated,
      },
      geometry: {
        type: 'Point',
        coordinates: [z.coordinates[1], z.coordinates[0]],
      },
    });
  }

  if (includeHospitals) {
    for (const h of state.hospitals) {
      features.push({
        type: 'Feature',
        properties: {
          featureType: 'HospitalFacility',
          id: h.id,
          name: h.name,
          traumaLevel: h.traumaLevel,
          availableBeds: h.availableBeds,
          totalBeds: h.totalBeds,
          powerStatus: h.powerStatus,
          helipadAvailable: h.helipadAvailable,
        },
        geometry: {
          type: 'Point',
          coordinates: [h.coordinates[1], h.coordinates[0]],
        },
      });
    }
  }

  if (includeRoutes) {
    for (const r of state.routes) {
      features.push({
        type: 'Feature',
        properties: {
          featureType: 'RouteCorridor',
          id: r.id,
          name: r.name,
          status: r.status,
          estimatedMinutes: r.estimatedMinutes,
          blockageReason: r.blockageReason || null,
        },
        geometry: {
          type: 'LineString',
          coordinates: r.path.map(([lat, lng]) => [lng, lat]),
        },
      });
    }
  }

  if (includeIsolation) {
    for (const c of state.isolationCommunities) {
      features.push({
        type: 'Feature',
        properties: {
          featureType: 'IsolatedCommunity',
          id: c.id,
          communityName: c.communityName,
          population: c.population,
          isolationProbabilityPct: c.isolationProbabilityPct,
          hoursUntilIsolation: c.hoursUntilIsolation,
          isolationStatus: c.isolationStatus,
          supplyDispatched: c.supplyDispatched,
        },
        geometry: {
          type: 'Point',
          coordinates: [c.coordinates[1], c.coordinates[0]],
        },
      });
    }
  }

  return {
    type: 'FeatureCollection',
    metadata: {
      platform: 'ResQVision',
      scenarioId: state.scenarioId,
      scenarioTitle: state.scenarioTitle,
      generatedAt: new Date().toISOString(),
      containsSimulatedData: state.isBaselineSimulated || state.zones.some((z) => z.isSimulated),
    },
    features,
  };
}
