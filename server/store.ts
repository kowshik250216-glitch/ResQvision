import fs from 'node:fs/promises';
import path from 'node:path';
import {
  AgentOutput,
  AnalysisResult,
  CommandCenterState,
  DisasterScenarioId,
  DisasterZone,
  EmergencyDispatch,
  ResourceUnit,
  RiskLevel,
} from '../src/types/disaster';

/**
 * Modular Persistence Store
 * -------------------------
 * Currently backed by JSON persistence on disk (`data/resqvision_state.json`)
 * with an interface designed for drop-in migration to MySQL / PostgreSQL or
 * a Python Flask + PyTorch/YOLO/OpenCV microservice backend.
 */

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'resqvision_state.json');

function nowIso(): string {
  return new Date().toISOString();
}

export function createScenarioBaseline(scenarioId: DisasterScenarioId): CommandCenterState {
  const ts = nowIso();

  if (scenarioId === 'river-basin') {
    return {
      scenarioId: 'river-basin',
      scenarioTitle: 'North Valley Flash Flood',
      scenarioRegion: 'Brahmaputra Tributary Basin · Assam Sector',
      centerCoordinates: [26.1445, 91.7362],
      lastUpdated: ts,
      isBaselineSimulated: true,
      zones: [
        {
          id: 'zone-rb-1',
          name: 'Kamrup Lowland Ward 4',
          sector: 'Sector North-A',
          coordinates: [26.158, 91.712],
          radiusMeters: 1150,
          riskLevel: 'Critical',
          riskScore: 93,
          affectedAreaKm2: 14.8,
          damagedBuildings: 164,
          floodDepthMeters: 2.6,
          blockedRoads: 9,
          populationAtRisk: 14200,
          waterRiseRateCmHr: 22,
          structuralIndex: 38,
          roadAccessibilityPct: 18,
          status: 'Active',
          source: 'Baseline Telemetry',
          isSimulated: true,
          updatedAt: ts,
        },
        {
          id: 'zone-rb-2',
          name: 'Silpukhuri Embankment',
          sector: 'Sector Central-B',
          coordinates: [26.182, 91.765],
          radiusMeters: 900,
          riskLevel: 'High',
          riskScore: 78,
          affectedAreaKm2: 8.4,
          damagedBuildings: 79,
          floodDepthMeters: 1.5,
          blockedRoads: 5,
          populationAtRisk: 8900,
          waterRiseRateCmHr: 14,
          structuralIndex: 58,
          roadAccessibilityPct: 44,
          status: 'Dispatched',
          source: 'Baseline Telemetry',
          isSimulated: true,
          updatedAt: ts,
        },
        {
          id: 'zone-rb-3',
          name: 'Dispur Transit Corridor',
          sector: 'Sector South-C',
          coordinates: [26.135, 91.792],
          radiusMeters: 850,
          riskLevel: 'Moderate',
          riskScore: 54,
          affectedAreaKm2: 4.9,
          damagedBuildings: 31,
          floodDepthMeters: 0.7,
          blockedRoads: 2,
          populationAtRisk: 4300,
          waterRiseRateCmHr: 6,
          structuralIndex: 76,
          roadAccessibilityPct: 72,
          status: 'Active',
          source: 'Baseline Telemetry',
          isSimulated: true,
          updatedAt: ts,
        },
        {
          id: 'zone-rb-4',
          name: 'Basistha Foothill Ridge',
          sector: 'Sector Ridge-D',
          coordinates: [26.105, 91.775],
          radiusMeters: 700,
          riskLevel: 'Low',
          riskScore: 26,
          affectedAreaKm2: 1.8,
          damagedBuildings: 7,
          floodDepthMeters: 0.2,
          blockedRoads: 1,
          populationAtRisk: 1200,
          waterRiseRateCmHr: 1,
          structuralIndex: 91,
          roadAccessibilityPct: 94,
          status: 'Stabilized',
          source: 'Baseline Telemetry',
          isSimulated: true,
          updatedAt: ts,
        },
      ],
      hospitals: [
        {
          id: 'hosp-rb-1',
          name: 'Gauhati Medical Command Hospital',
          coordinates: [26.154, 91.770],
          totalBeds: 420,
          availableBeds: 74,
          traumaLevel: 'Level I',
          powerStatus: 'Backup Generator',
          helipadAvailable: true,
        },
        {
          id: 'hosp-rb-2',
          name: 'Dispur Field Trauma Centre',
          coordinates: [26.142, 91.805],
          totalBeds: 180,
          availableBeds: 52,
          traumaLevel: 'Level II',
          powerStatus: 'Grid',
          helipadAvailable: true,
        },
        {
          id: 'hosp-rb-3',
          name: 'North Bank Relief Clinic',
          coordinates: [26.198, 91.725],
          totalBeds: 90,
          availableBeds: 19,
          traumaLevel: 'Field Triage',
          powerStatus: 'Backup Generator',
          helipadAvailable: false,
        },
      ],
      routes: [
        {
          id: 'route-rb-1',
          name: 'GS Road Elevated Evacuation Link',
          fromZoneId: 'zone-rb-3',
          toHospitalId: 'hosp-rb-1',
          status: 'Accessible',
          path: [
            [26.135, 91.792],
            [26.146, 91.782],
            [26.154, 91.770],
          ],
          estimatedMinutes: 14,
        },
        {
          id: 'route-rb-2',
          name: 'Riverfront Arterial NH-27 Spur',
          fromZoneId: 'zone-rb-1',
          toHospitalId: 'hosp-rb-1',
          status: 'Blocked',
          path: [
            [26.158, 91.712],
            [26.159, 91.741],
            [26.154, 91.770],
          ],
          estimatedMinutes: 0,
          blockageReason: '2.1m floodwater over bridge approach',
        },
        {
          id: 'route-rb-3',
          name: 'East Bypass Ridge Corridor',
          fromZoneId: 'zone-rb-2',
          toHospitalId: 'hosp-rb-2',
          status: 'Degraded',
          path: [
            [26.182, 91.765],
            [26.162, 91.789],
            [26.142, 91.805],
          ],
          estimatedMinutes: 28,
          blockageReason: 'Single lane passable; debris clearance underway',
        },
      ],
      agents: createDefaultAgents(ts, 'North Valley Flash Flood'),
      isolationCommunities: [
        {
          id: 'iso-rb-1',
          communityName: 'Majuli Riverbank Hamlet',
          sector: 'Sector North-A',
          population: 3850,
          coordinates: [26.172, 91.695],
          roadLinksTotal: 3,
          roadLinksIntact: 1,
          bridgeIntegrityPct: 34,
          floodRiseCmHr: 22,
          powerOutageRiskPct: 86,
          telecomStatus: 'Degraded',
          isolationProbabilityPct: 91,
          hoursUntilIsolation: 3.5,
          isolationStatus: 'Imminent (<6h)',
          recommendedSupply: 'Amphibious Boat',
          supplyDispatched: false,
        },
        {
          id: 'iso-rb-2',
          communityName: 'Uzan Bazar Peninsula',
          sector: 'Sector Central-B',
          population: 5120,
          coordinates: [26.191, 91.748],
          roadLinksTotal: 4,
          roadLinksIntact: 2,
          bridgeIntegrityPct: 58,
          floodRiseCmHr: 14,
          powerOutageRiskPct: 62,
          telecomStatus: 'Operational',
          isolationProbabilityPct: 72,
          hoursUntilIsolation: 8.5,
          isolationStatus: 'High Risk (<12h)',
          recommendedSupply: 'Air-Drop',
          supplyDispatched: false,
        },
        {
          id: 'iso-rb-3',
          communityName: 'Sonapur Valley Settlement',
          sector: 'Sector South-C',
          population: 2240,
          coordinates: [26.122, 91.825],
          roadLinksTotal: 3,
          roadLinksIntact: 2,
          bridgeIntegrityPct: 77,
          floodRiseCmHr: 7,
          powerOutageRiskPct: 35,
          telecomStatus: 'Operational',
          isolationProbabilityPct: 41,
          hoursUntilIsolation: 18,
          isolationStatus: 'Watch (<24h)',
          recommendedSupply: 'Mobile Bridge Kit',
          supplyDispatched: false,
        },
      ],
      resources: createDefaultResources(),
      dispatches: [
        {
          id: 'disp-rb-1',
          zoneId: 'zone-rb-1',
          zoneName: 'Kamrup Lowland Ward 4',
          priorityRank: 1,
          riskLevel: 'Critical',
          urgencyScore: 95,
          recommendedUnits: [
            { type: 'Rescue Boat', count: 5 },
            { type: 'Medical Team', count: 3 },
            { type: 'Drone Recon', count: 2 },
          ],
          assignedUnits: [],
          etaMinutes: 16,
          status: 'Pending',
          notes: 'Immediate swift-water extraction needed for 14,200 residents.',
          createdAt: ts,
        },
        {
          id: 'disp-rb-2',
          zoneId: 'zone-rb-2',
          zoneName: 'Silpukhuri Embankment',
          priorityRank: 2,
          riskLevel: 'High',
          urgencyScore: 81,
          recommendedUnits: [
            { type: 'Heavy Excavator', count: 2 },
            { type: 'Mobile Generator', count: 2 },
          ],
          assignedUnits: [{ type: 'Heavy Excavator', count: 1 }],
          etaMinutes: 22,
          status: 'En Route',
          notes: 'Embankment breach mitigation and debris clearing on east bypass.',
          createdAt: ts,
        },
      ],
      analyses: [],
      timeseries: createDefaultTimeseries(2.6, 281),
    };
  }

  if (scenarioId === 'metro-seismic') {
    return {
      scenarioId: 'metro-seismic',
      scenarioTitle: 'Metro East Seismic Rupture',
      scenarioRegion: 'Urban Fault Corridor · Zone 4 Metro',
      centerCoordinates: [19.076, 72.8777],
      lastUpdated: ts,
      isBaselineSimulated: true,
      zones: [
        {
          id: 'zone-ms-1',
          name: 'Kurla Commercial Core',
          sector: 'Sector Fault-A',
          coordinates: [19.0728, 72.8826],
          radiusMeters: 950,
          riskLevel: 'Critical',
          riskScore: 94,
          affectedAreaKm2: 9.2,
          damagedBuildings: 218,
          floodDepthMeters: 0.4,
          blockedRoads: 14,
          populationAtRisk: 18400,
          waterRiseRateCmHr: 3,
          structuralIndex: 24,
          roadAccessibilityPct: 21,
          status: 'Active',
          source: 'Baseline Telemetry',
          isSimulated: true,
          updatedAt: ts,
        },
        {
          id: 'zone-ms-2',
          name: 'Sion Overpass Junction',
          sector: 'Sector Arterial-B',
          coordinates: [19.0434, 72.8632],
          radiusMeters: 850,
          riskLevel: 'High',
          riskScore: 80,
          affectedAreaKm2: 6.5,
          damagedBuildings: 94,
          floodDepthMeters: 0.2,
          blockedRoads: 8,
          populationAtRisk: 10500,
          waterRiseRateCmHr: 1,
          structuralIndex: 49,
          roadAccessibilityPct: 39,
          status: 'Dispatched',
          source: 'Baseline Telemetry',
          isSimulated: true,
          updatedAt: ts,
        },
        {
          id: 'zone-ms-3',
          name: 'Chembur Industrial Park',
          sector: 'Sector East-C',
          coordinates: [19.0522, 72.9005],
          radiusMeters: 800,
          riskLevel: 'Moderate',
          riskScore: 56,
          affectedAreaKm2: 4.1,
          damagedBuildings: 38,
          floodDepthMeters: 0.1,
          blockedRoads: 3,
          populationAtRisk: 4900,
          waterRiseRateCmHr: 0,
          structuralIndex: 72,
          roadAccessibilityPct: 68,
          status: 'Active',
          source: 'Baseline Telemetry',
          isSimulated: true,
          updatedAt: ts,
        },
        {
          id: 'zone-ms-4',
          name: 'BKC Elevated District',
          sector: 'Sector West-D',
          coordinates: [19.0652, 72.8644],
          radiusMeters: 700,
          riskLevel: 'Low',
          riskScore: 24,
          affectedAreaKm2: 2.0,
          damagedBuildings: 8,
          floodDepthMeters: 0,
          blockedRoads: 1,
          populationAtRisk: 1400,
          waterRiseRateCmHr: 0,
          structuralIndex: 92,
          roadAccessibilityPct: 95,
          status: 'Stabilized',
          source: 'Baseline Telemetry',
          isSimulated: true,
          updatedAt: ts,
        },
      ],
      hospitals: [
        {
          id: 'hosp-ms-1',
          name: 'Sion Trauma & Emergency Hospital',
          coordinates: [19.041, 72.858],
          totalBeds: 510,
          availableBeds: 64,
          traumaLevel: 'Level I',
          powerStatus: 'Backup Generator',
          helipadAvailable: true,
        },
        {
          id: 'hosp-ms-2',
          name: 'BKC Multi-Specialty Relief Hub',
          coordinates: [19.068, 72.859],
          totalBeds: 340,
          availableBeds: 118,
          traumaLevel: 'Level I',
          powerStatus: 'Grid',
          helipadAvailable: true,
        },
        {
          id: 'hosp-ms-3',
          name: 'Chembur Field Triage Unit',
          coordinates: [19.059, 72.899],
          totalBeds: 110,
          availableBeds: 42,
          traumaLevel: 'Field Triage',
          powerStatus: 'Grid',
          helipadAvailable: false,
        },
      ],
      routes: [
        {
          id: 'route-ms-1',
          name: 'BKC Express Rescue Corridor',
          fromZoneId: 'zone-ms-4',
          toHospitalId: 'hosp-ms-2',
          status: 'Accessible',
          path: [
            [19.0652, 72.8644],
            [19.067, 72.861],
            [19.068, 72.859],
          ],
          estimatedMinutes: 7,
        },
        {
          id: 'route-ms-2',
          name: 'LBS Marg Structural Collapse Zone',
          fromZoneId: 'zone-ms-1',
          toHospitalId: 'hosp-ms-1',
          status: 'Blocked',
          path: [
            [19.0728, 72.8826],
            [19.058, 72.874],
            [19.041, 72.858],
          ],
          estimatedMinutes: 0,
          blockageReason: 'Collapsed commercial facade obstructing 4 lanes',
        },
        {
          id: 'route-ms-3',
          name: 'Eastern Freeway Link',
          fromZoneId: 'zone-ms-3',
          toHospitalId: 'hosp-ms-3',
          status: 'Accessible',
          path: [
            [19.0522, 72.9005],
            [19.056, 72.900],
            [19.059, 72.899],
          ],
          estimatedMinutes: 9,
        },
      ],
      agents: createDefaultAgents(ts, 'Metro East Seismic Rupture'),
      isolationCommunities: [
        {
          id: 'iso-ms-1',
          communityName: 'Kurla East Rail Enclave',
          sector: 'Sector Fault-A',
          population: 6200,
          coordinates: [19.076, 72.889],
          roadLinksTotal: 4,
          roadLinksIntact: 1,
          bridgeIntegrityPct: 29,
          floodRiseCmHr: 4,
          powerOutageRiskPct: 91,
          telecomStatus: 'Offline',
          isolationProbabilityPct: 88,
          hoursUntilIsolation: 2.5,
          isolationStatus: 'Imminent (<6h)',
          recommendedSupply: 'Air-Drop',
          supplyDispatched: false,
        },
        {
          id: 'iso-ms-2',
          communityName: 'Dharavi North Cul-de-Sac',
          sector: 'Sector Arterial-B',
          population: 4800,
          coordinates: [19.048, 72.855],
          roadLinksTotal: 3,
          roadLinksIntact: 1,
          bridgeIntegrityPct: 51,
          floodRiseCmHr: 2,
          powerOutageRiskPct: 74,
          telecomStatus: 'Degraded',
          isolationProbabilityPct: 68,
          hoursUntilIsolation: 9.0,
          isolationStatus: 'High Risk (<12h)',
          recommendedSupply: 'Mobile Bridge Kit',
          supplyDispatched: false,
        },
      ],
      resources: createDefaultResources(),
      dispatches: [
        {
          id: 'disp-ms-1',
          zoneId: 'zone-ms-1',
          zoneName: 'Kurla Commercial Core',
          priorityRank: 1,
          riskLevel: 'Critical',
          urgencyScore: 97,
          recommendedUnits: [
            { type: 'Heavy Excavator', count: 4 },
            { type: 'Medical Team', count: 4 },
            { type: 'Drone Recon', count: 2 },
          ],
          assignedUnits: [],
          etaMinutes: 14,
          status: 'Pending',
          notes: 'Urban search & rescue required for multi-story structural collapse.',
          createdAt: ts,
        },
      ],
      analyses: [],
      timeseries: createDefaultTimeseries(0.4, 358),
    };
  }

  // Default Scenario: Coastal Delta Typhoon Surge
  return {
    scenarioId: 'coastal-delta',
    scenarioTitle: 'Coastal Typhoon Surge',
    scenarioRegion: 'Delta Harbour & River Estuary · Sector 09',
    centerCoordinates: [13.0827, 80.2707],
    lastUpdated: ts,
    isBaselineSimulated: true,
    zones: [
      {
        id: 'zone-cd-1',
        name: 'Harbour Tide Basin Ward 2',
        sector: 'Sector Delta-A',
        coordinates: [13.096, 80.289],
        radiusMeters: 1100,
        riskLevel: 'Critical',
        riskScore: 94,
        affectedAreaKm2: 16.4,
        damagedBuildings: 184,
        floodDepthMeters: 2.8,
        blockedRoads: 11,
        populationAtRisk: 16800,
        waterRiseRateCmHr: 24,
        structuralIndex: 34,
        roadAccessibilityPct: 16,
        status: 'Active',
        source: 'Baseline Telemetry',
        isSimulated: true,
        updatedAt: ts,
      },
      {
        id: 'zone-cd-2',
        name: 'Adyar Estuary South Bank',
        sector: 'Sector Estuary-B',
        coordinates: [13.016, 80.264],
        radiusMeters: 950,
        riskLevel: 'High',
        riskScore: 79,
        affectedAreaKm2: 11.2,
        damagedBuildings: 96,
        floodDepthMeters: 1.7,
        blockedRoads: 6,
        populationAtRisk: 9400,
        waterRiseRateCmHr: 15,
        structuralIndex: 55,
        roadAccessibilityPct: 41,
        status: 'Dispatched',
        source: 'Baseline Telemetry',
        isSimulated: true,
        updatedAt: ts,
      },
      {
        id: 'zone-cd-3',
        name: 'Central Rail & Depot Grid',
        sector: 'Sector Metro-C',
        coordinates: [13.081, 80.274],
        radiusMeters: 800,
        riskLevel: 'Moderate',
        riskScore: 53,
        affectedAreaKm2: 5.6,
        damagedBuildings: 42,
        floodDepthMeters: 0.8,
        blockedRoads: 3,
        populationAtRisk: 5200,
        waterRiseRateCmHr: 7,
        structuralIndex: 74,
        roadAccessibilityPct: 68,
        status: 'Active',
        source: 'Baseline Telemetry',
        isSimulated: true,
        updatedAt: ts,
      },
      {
        id: 'zone-cd-4',
        name: 'Guindy Highland Ridge',
        sector: 'Sector West-D',
        coordinates: [13.012, 80.221],
        radiusMeters: 750,
        riskLevel: 'Low',
        riskScore: 22,
        affectedAreaKm2: 2.1,
        damagedBuildings: 9,
        floodDepthMeters: 0.2,
        blockedRoads: 1,
        populationAtRisk: 1450,
        waterRiseRateCmHr: 1,
        structuralIndex: 92,
        roadAccessibilityPct: 93,
        status: 'Stabilized',
        source: 'Baseline Telemetry',
        isSimulated: true,
        updatedAt: ts,
      },
    ],
    hospitals: [
      {
        id: 'hosp-cd-1',
        name: 'Rajiv Gandhi Emergency Command Hospital',
        coordinates: [13.0814, 80.2768],
        totalBeds: 560,
        availableBeds: 92,
        traumaLevel: 'Level I',
        powerStatus: 'Backup Generator',
        helipadAvailable: true,
      },
      {
        id: 'hosp-cd-2',
        name: 'Guindy Medical & Airlift Hub',
        coordinates: [13.0155, 80.2185],
        totalBeds: 320,
        availableBeds: 124,
        traumaLevel: 'Level I',
        powerStatus: 'Grid',
        helipadAvailable: true,
      },
      {
        id: 'hosp-cd-3',
        name: 'Royapuram Coastal Triage Station',
        coordinates: [13.112, 80.293],
        totalBeds: 120,
        availableBeds: 28,
        traumaLevel: 'Field Triage',
        powerStatus: 'Backup Generator',
        helipadAvailable: false,
      },
    ],
    routes: [
      {
        id: 'route-cd-1',
        name: 'Inner Ring Elevated Express Corridor',
        fromZoneId: 'zone-cd-4',
        toHospitalId: 'hosp-cd-2',
        status: 'Accessible',
        path: [
          [13.012, 80.221],
          [13.014, 80.2195],
          [13.0155, 80.2185],
        ],
        estimatedMinutes: 8,
      },
      {
        id: 'route-cd-2',
        name: 'Poonamallee Elevated Relief Route',
        fromZoneId: 'zone-cd-3',
        toHospitalId: 'hosp-cd-1',
        status: 'Accessible',
        path: [
          [13.081, 80.274],
          [13.0812, 80.2755],
          [13.0814, 80.2768],
        ],
        estimatedMinutes: 6,
      },
      {
        id: 'route-cd-3',
        name: 'Ennore Harbour Causeway',
        fromZoneId: 'zone-cd-1',
        toHospitalId: 'hosp-cd-3',
        status: 'Blocked',
        path: [
          [13.096, 80.289],
          [13.104, 80.291],
          [13.112, 80.293],
        ],
        estimatedMinutes: 0,
        blockageReason: 'Storm surge submersion (2.8m) and overturned containers',
      },
      {
        id: 'route-cd-4',
        name: 'Sardar Patel Bridge Artery',
        fromZoneId: 'zone-cd-2',
        toHospitalId: 'hosp-cd-2',
        status: 'Degraded',
        path: [
          [13.016, 80.264],
          [13.0158, 80.242],
          [13.0155, 80.2185],
        ],
        estimatedMinutes: 24,
        blockageReason: 'Partial lane flooding; high-clearance vehicles only',
      },
    ],
    agents: createDefaultAgents(ts, 'Coastal Typhoon Surge'),
    isolationCommunities: [
      {
        id: 'iso-cd-1',
        communityName: 'Kasimedu Fishing Peninsula',
        sector: 'Sector Delta-A',
        population: 4620,
        coordinates: [13.124, 80.298],
        roadLinksTotal: 3,
        roadLinksIntact: 1,
        bridgeIntegrityPct: 31,
        floodRiseCmHr: 24,
        powerOutageRiskPct: 89,
        telecomStatus: 'Degraded',
        isolationProbabilityPct: 93,
        hoursUntilIsolation: 3.2,
        isolationStatus: 'Imminent (<6h)',
        recommendedSupply: 'Amphibious Boat',
        supplyDispatched: false,
      },
      {
        id: 'iso-cd-2',
        communityName: 'Kotturpuram River Bend',
        sector: 'Sector Estuary-B',
        population: 5890,
        coordinates: [13.018, 80.247],
        roadLinksTotal: 4,
        roadLinksIntact: 2,
        bridgeIntegrityPct: 54,
        floodRiseCmHr: 15,
        powerOutageRiskPct: 68,
        telecomStatus: 'Operational',
        isolationProbabilityPct: 76,
        hoursUntilIsolation: 7.8,
        isolationStatus: 'High Risk (<12h)',
        recommendedSupply: 'Air-Drop',
        supplyDispatched: false,
      },
      {
        id: 'iso-cd-3',
        communityName: 'Tondiarpet Canal Ward',
        sector: 'Sector Metro-C',
        population: 3180,
        coordinates: [13.118, 80.278],
        roadLinksTotal: 3,
        roadLinksIntact: 2,
        bridgeIntegrityPct: 71,
        floodRiseCmHr: 8,
        powerOutageRiskPct: 42,
        telecomStatus: 'Operational',
        isolationProbabilityPct: 48,
        hoursUntilIsolation: 16.5,
        isolationStatus: 'Watch (<24h)',
        recommendedSupply: 'Mobile Bridge Kit',
        supplyDispatched: false,
      },
    ],
    resources: createDefaultResources(),
    dispatches: [
      {
        id: 'disp-cd-1',
        zoneId: 'zone-cd-1',
        zoneName: 'Harbour Tide Basin Ward 2',
        priorityRank: 1,
        riskLevel: 'Critical',
        urgencyScore: 96,
        recommendedUnits: [
          { type: 'Rescue Boat', count: 5 },
          { type: 'Medical Team', count: 3 },
          { type: 'Mobile Generator', count: 2 },
        ],
        assignedUnits: [],
        etaMinutes: 15,
        status: 'Pending',
        notes: 'High tide storm surge isolating multi-story residential blocks.',
        createdAt: ts,
      },
      {
        id: 'disp-cd-2',
        zoneId: 'zone-cd-2',
        zoneName: 'Adyar Estuary South Bank',
        priorityRank: 2,
        riskLevel: 'High',
        urgencyScore: 82,
        recommendedUnits: [
          { type: 'Rescue Boat', count: 3 },
          { type: 'Water Purification', count: 2 },
        ],
        assignedUnits: [{ type: 'Rescue Boat', count: 2 }],
        etaMinutes: 19,
        status: 'En Route',
        notes: 'Estuary overflow impacting low-lying clinics and transit lanes.',
        createdAt: ts,
      },
    ],
    analyses: [],
    timeseries: createDefaultTimeseries(2.8, 331),
  };
}

function createDefaultResources(): ResourceUnit[] {
  return [
    { id: 'res-boat', type: 'Rescue Boat', totalUnits: 24, availableUnits: 16, deployedUnits: 8 },
    { id: 'res-med', type: 'Medical Team', totalUnits: 18, availableUnits: 12, deployedUnits: 6 },
    { id: 'res-exc', type: 'Heavy Excavator', totalUnits: 12, availableUnits: 8, deployedUnits: 4 },
    { id: 'res-drone', type: 'Drone Recon', totalUnits: 16, availableUnits: 11, deployedUnits: 5 },
    { id: 'res-gen', type: 'Mobile Generator', totalUnits: 14, availableUnits: 9, deployedUnits: 5 },
    { id: 'res-water', type: 'Water Purification', totalUnits: 10, availableUnits: 7, deployedUnits: 3 },
  ];
}

function createDefaultAgents(ts: string, scenarioTitle: string): AgentOutput[] {
  return [
    {
      id: 'vision' as const,
      name: 'Vision Agent',
      role: 'Satellite & Drone Imagery Segmentation',
      status: 'completed' as const,
      isSimulated: true,
      confidence: 0.94,
      latencyMs: 310,
      summary: `Baseline optical + SAR ingestion active for ${scenarioTitle}.`,
      findings: [
        'Detected standing water boundaries across coastal and low-elevation grids.',
        'Identified roof deformation and debris scatter along primary arterial roads.',
      ],
      recommendation: 'Upload fresh drone reconnaissance imagery in AI Detection to refresh bounding boxes.',
      metrics: { FramesAnalyzed: 42, MaskPrecision: '94.2%' },
      updatedAt: ts,
    },
    {
      id: 'damage' as const,
      name: 'Damage Agent',
      role: 'Structural Integrity & Building Classification',
      status: 'completed' as const,
      isSimulated: true,
      confidence: 0.91,
      latencyMs: 280,
      summary: 'Classified severe roof/facade collapses and moderate waterlogged foundations.',
      findings: [
        'Clustered structural failures concentrated in Critical risk perimeter.',
        'Load-bearing infrastructure intact on highland medical corridors.',
      ],
      recommendation: 'Deploy structural engineers alongside Heavy Excavators to Sector A.',
      metrics: { SevereClass: 184, ModerateClass: 147 },
      updatedAt: ts,
    },
    {
      id: 'geo' as const,
      name: 'Geo Agent',
      role: 'Terrain Elevation & Flood Hydrology Mapping',
      status: 'completed' as const,
      isSimulated: true,
      confidence: 0.96,
      latencyMs: 245,
      summary: 'Correlated elevation contours with water rise velocity.',
      findings: [
        'Sub-2m elevation pockets experiencing rapid 15–24 cm/hr accumulation.',
        'Drainage bottleneck detected near estuary bridge pilings.',
      ],
      recommendation: 'Restrict heavy ground vehicles from sub-2m contour basins.',
      metrics: { BasinCoverageKm2: 35.3, PeakDepthM: 2.8 },
      updatedAt: ts,
    },
    {
      id: 'risk' as const,
      name: 'Risk Agent',
      role: 'Multi-Factor Hazard Scoring & Forecasting',
      status: 'completed' as const,
      isSimulated: true,
      confidence: 0.92,
      latencyMs: 290,
      summary: 'Computed 4-tier severity matrix across all monitored sectors.',
      findings: [
        '1 Critical sector requires immediate extraction before 6-hour flood peak.',
        '2 communities trending toward imminent road isolation.',
      ],
      recommendation: 'Elevate Sector A to Priority 1 evacuation triage.',
      metrics: { CriticalZones: 1, HighZones: 1 },
      updatedAt: ts,
    },
    {
      id: 'route' as const,
      name: 'Route Agent',
      role: 'Accessible Corridor & Hospital Navigation',
      status: 'completed' as const,
      isSimulated: true,
      confidence: 0.95,
      latencyMs: 215,
      summary: 'Mapped passable medical corridors bypassing flooded causeways.',
      findings: [
        'Primary coastal causeway blocked by 2.8m surge and debris.',
        'Elevated highland bypass remains open with <10 min trauma transit.',
      ],
      recommendation: 'Route ambulances exclusively via Elevated Express and Ridge corridors.',
      metrics: { OpenCorridors: 2, BlockedLinks: 1 },
      updatedAt: ts,
    },
    {
      id: 'rescue' as const,
      name: 'Rescue Agent',
      role: 'Fleet Allocation & Triage Optimization',
      status: 'completed' as const,
      isSimulated: true,
      confidence: 0.90,
      latencyMs: 260,
      summary: 'Matched available boats, medical teams, and generators to priority wards.',
      findings: [
        '16 Rescue Boats and 12 Medical Teams ready for immediate tasking.',
        'Amphibious extraction prioritized for high-density peninsula blocks.',
      ],
      recommendation: 'Assign 5 Rescue Boats + 3 Medical Teams to Priority 1 zone.',
      metrics: { ReadyUnits: 63, AvgETA: '15 min' },
      updatedAt: ts,
    },
    {
      id: 'coordinator' as const,
      name: 'Coordinator Agent',
      role: 'Cross-Agent Incident Command Synthesis',
      status: 'completed' as const,
      isSimulated: true,
      confidence: 0.93,
      latencyMs: 340,
      summary: 'Unified 6-agent telemetry into synchronized command directives.',
      findings: [
        'All 7 agents aligned on Priority 1 extraction and hospital load-balancing.',
        'Air-drop & amphibious boat supply staged for imminent isolated wards.',
      ],
      recommendation: 'Execute Priority 1 Dispatch and export GeoJSON brief for field command.',
      metrics: { ActiveDirectives: 4, SyncStatus: 'Aligned' },
      updatedAt: ts,
    },
  ];
}

function createDefaultTimeseries(peakFlood: number, totalDamaged: number) {
  const hours = ['-18h', '-15h', '-12h', '-9h', '-6h', '-3h', 'Now', '+3h (Est)', '+6h (Est)'];
  const factors = [0.22, 0.31, 0.44, 0.58, 0.72, 0.86, 1.0, 1.12, 1.08];
  return hours.map((hourLabel, idx) => ({
    hourLabel,
    floodLevelMeters: Number((peakFlood * factors[idx]).toFixed(2)),
    damagedStructures: Math.round(totalDamaged * Math.min(1.06, factors[idx])),
    activeAlerts: Math.max(2, Math.round(14 * factors[idx])),
    isolatedPop: Math.round(10500 * factors[idx]),
  }));
}

let cachedState: CommandCenterState | null = null;

export async function loadState(): Promise<CommandCenterState> {
  if (cachedState) return cachedState;
  try {
    const raw = await fs.readFile(STATE_FILE, 'utf-8');
    cachedState = JSON.parse(raw) as CommandCenterState;
    return cachedState;
  } catch {
    cachedState = createScenarioBaseline('coastal-delta');
    await saveState(cachedState);
    return cachedState;
  }
}

export async function saveState(state: CommandCenterState): Promise<CommandCenterState> {
  state.lastUpdated = nowIso();
  cachedState = state;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist state to disk:', err);
  }
  return state;
}

export async function switchScenario(scenarioId: DisasterScenarioId): Promise<CommandCenterState> {
  const next = createScenarioBaseline(scenarioId);
  return saveState(next);
}

export async function resetCurrentScenario(): Promise<CommandCenterState> {
  const current = await loadState();
  const next = createScenarioBaseline(current.scenarioId);
  return saveState(next);
}

export async function commitAnalysisToState(analysis: AnalysisResult): Promise<CommandCenterState> {
  const state = await loadState();
  const existing = state.analyses.find((a) => a.id === analysis.id);

  if (existing && existing.committedToDashboard) {
    return state;
  }

  const ts = nowIso();
  const riskScoreMap: Record<RiskLevel, number> = {
    Critical: 92,
    High: 77,
    Moderate: 55,
    Low: 25,
  };

  const newZone: DisasterZone = {
    id: `zone-ai-${Date.now()}`,
    name: `${analysis.sectorName} (AI Recon)`,
    sector: analysis.sectorName,
    coordinates: analysis.coordinates,
    radiusMeters: Math.max(600, Math.round(analysis.affectedAreaKm2 * 140)),
    riskLevel: analysis.overallRisk,
    riskScore: riskScoreMap[analysis.overallRisk],
    affectedAreaKm2: analysis.affectedAreaKm2,
    damagedBuildings: analysis.damagedBuildingsCount,
    floodDepthMeters:
      analysis.floodZonesCount > 0
        ? Number((0.9 + analysis.floodZonesCount * 0.45).toFixed(1))
        : 0.2,
    blockedRoads: analysis.blockedRoadsCount,
    populationAtRisk: Math.max(
      850,
      analysis.damagedBuildingsCount * 42 + analysis.floodZonesCount * 900
    ),
    waterRiseRateCmHr: analysis.floodZonesCount > 0 ? 14 : 2,
    structuralIndex: Math.max(22, 90 - analysis.damagedBuildingsCount * 2),
    roadAccessibilityPct: Math.max(15, 92 - analysis.blockedRoadsCount * 11),
    status: 'Active',
    source: analysis.isSimulated ? 'Simulated YOLO + OpenCV' : 'Gemini Vision AI',
    isSimulated: analysis.isSimulated,
    updatedAt: ts,
  };

  state.zones = [newZone, ...state.zones];

  // Add priority dispatch item if High or Critical
  if (analysis.overallRisk === 'Critical' || analysis.overallRisk === 'High') {
    const newDispatch: EmergencyDispatch = {
      id: `disp-ai-${Date.now()}`,
      zoneId: newZone.id,
      zoneName: newZone.name,
      priorityRank: analysis.overallRisk === 'Critical' ? 1 : 2,
      riskLevel: analysis.overallRisk,
      urgencyScore: newZone.riskScore,
      recommendedUnits: [
        ...(analysis.floodZonesCount > 0 ? [{ type: 'Rescue Boat' as const, count: 3 }] : []),
        ...(analysis.blockedRoadsCount > 0 ? [{ type: 'Heavy Excavator' as const, count: 2 }] : []),
        { type: 'Medical Team' as const, count: 2 },
        { type: 'Drone Recon' as const, count: 1 },
      ],
      assignedUnits: [],
      etaMinutes: 14,
      status: 'Pending',
      notes: `Auto-generated from ${newZone.source}: ${analysis.summary}`,
      createdAt: ts,
    };
    state.dispatches = [newDispatch, ...state.dispatches].map((d, idx) => ({
      ...d,
      priorityRank: idx + 1,
    }));
  }

  // Update latest timeseries point
  const totalDamaged = state.zones.reduce((sum, z) => sum + z.damagedBuildings, 0);
  const peakFlood = Math.max(...state.zones.map((z) => z.floodDepthMeters));
  const nowPointIdx = state.timeseries.findIndex((p) => p.hourLabel === 'Now');
  if (nowPointIdx >= 0) {
    state.timeseries[nowPointIdx] = {
      ...state.timeseries[nowPointIdx],
      floodLevelMeters: Number(peakFlood.toFixed(2)),
      damagedStructures: totalDamaged,
      activeAlerts: state.zones.filter((z) => z.riskLevel === 'Critical' || z.riskLevel === 'High').length * 4,
    };
  }

  if (existing) {
    existing.committedToDashboard = true;
  } else {
    state.analyses = [{ ...analysis, committedToDashboard: true }, ...state.analyses];
  }

  return saveState(state);
}
