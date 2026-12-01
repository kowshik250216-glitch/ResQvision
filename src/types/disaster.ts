export type RiskLevel = 'Critical' | 'High' | 'Moderate' | 'Low';

export type DisasterScenarioId = 'coastal-delta' | 'river-basin' | 'metro-seismic';

export type AgentId =
  | 'vision'
  | 'damage'
  | 'geo'
  | 'risk'
  | 'route'
  | 'rescue'
  | 'coordinator';

export type DetectionLabel =
  | 'Flood Zone'
  | 'Damaged Building'
  | 'Blocked Road'
  | 'Stranded Vehicle';

export interface DisasterZone {
  id: string;
  name: string;
  sector: string;
  coordinates: [number, number];
  radiusMeters: number;
  riskLevel: RiskLevel;
  riskScore: number;
  affectedAreaKm2: number;
  damagedBuildings: number;
  floodDepthMeters: number;
  blockedRoads: number;
  populationAtRisk: number;
  waterRiseRateCmHr: number;
  structuralIndex: number;
  roadAccessibilityPct: number;
  status: 'Active' | 'Dispatched' | 'Stabilized';
  source: 'Baseline Telemetry' | 'Gemini Vision AI' | 'Simulated YOLO + OpenCV';
  isSimulated: boolean;
  updatedAt: string;
}

export interface HospitalFacility {
  id: string;
  name: string;
  coordinates: [number, number];
  totalBeds: number;
  availableBeds: number;
  traumaLevel: 'Level I' | 'Level II' | 'Field Triage';
  powerStatus: 'Grid' | 'Backup Generator' | 'Critical';
  helipadAvailable: boolean;
}

export interface RouteCorridor {
  id: string;
  name: string;
  fromZoneId: string;
  toHospitalId: string;
  status: 'Accessible' | 'Degraded' | 'Blocked';
  path: [number, number][];
  estimatedMinutes: number;
  blockageReason?: string;
}

export interface DetectionBox {
  id: string;
  label: DetectionLabel;
  confidence: number;
  bbox: [number, number, number, number]; // [ymin, xmin, ymax, xmax] normalized 0-1000
  severity: 'Critical' | 'High' | 'Moderate';
  notes: string;
}

export interface AnalysisResult {
  id: string;
  imageName: string;
  sectorName: string;
  mode: 'gemini-vision' | 'simulated-yolo';
  isSimulated: boolean;
  timestamp: string;
  summary: string;
  affectedAreaKm2: number;
  damagedBuildingsCount: number;
  floodZonesCount: number;
  blockedRoadsCount: number;
  overallRisk: RiskLevel;
  confidenceAvg: number;
  boxes: DetectionBox[];
  coordinates: [number, number];
  committedToDashboard: boolean;
}

export interface AgentOutput {
  id: AgentId;
  name: string;
  role: string;
  status: 'idle' | 'running' | 'completed' | 'error';
  isSimulated: boolean;
  confidence: number;
  latencyMs: number;
  summary: string;
  findings: string[];
  recommendation: string;
  metrics: Record<string, string | number>;
  updatedAt: string;
}

export interface CommunityIsolationItem {
  id: string;
  communityName: string;
  sector: string;
  population: number;
  coordinates: [number, number];
  roadLinksTotal: number;
  roadLinksIntact: number;
  bridgeIntegrityPct: number;
  floodRiseCmHr: number;
  powerOutageRiskPct: number;
  telecomStatus: 'Operational' | 'Degraded' | 'Offline';
  isolationProbabilityPct: number;
  hoursUntilIsolation: number;
  isolationStatus: 'Imminent (<6h)' | 'High Risk (<12h)' | 'Watch (<24h)' | 'Connected';
  recommendedSupply: 'Air-Drop' | 'Amphibious Boat' | 'Mobile Bridge Kit' | 'Standby';
  supplyDispatched: boolean;
}

export interface ResourceUnit {
  id: string;
  type:
    | 'Rescue Boat'
    | 'Medical Team'
    | 'Heavy Excavator'
    | 'Drone Recon'
    | 'Mobile Generator'
    | 'Water Purification';
  totalUnits: number;
  availableUnits: number;
  deployedUnits: number;
}

export interface EmergencyDispatch {
  id: string;
  zoneId: string;
  zoneName: string;
  priorityRank: number;
  riskLevel: RiskLevel;
  urgencyScore: number;
  recommendedUnits: { type: ResourceUnit['type']; count: number }[];
  assignedUnits: { type: ResourceUnit['type']; count: number }[];
  etaMinutes: number;
  status: 'Pending' | 'En Route' | 'On Site' | 'Completed';
  notes: string;
  createdAt: string;
}

export interface TimeSeriesPoint {
  hourLabel: string;
  floodLevelMeters: number;
  damagedStructures: number;
  activeAlerts: number;
  isolatedPop: number;
}

export interface CommandCenterState {
  scenarioId: DisasterScenarioId;
  scenarioTitle: string;
  scenarioRegion: string;
  centerCoordinates: [number, number];
  lastUpdated: string;
  isBaselineSimulated: boolean;
  zones: DisasterZone[];
  hospitals: HospitalFacility[];
  routes: RouteCorridor[];
  agents: AgentOutput[];
  isolationCommunities: CommunityIsolationItem[];
  resources: ResourceUnit[];
  dispatches: EmergencyDispatch[];
  analyses: AnalysisResult[];
  timeseries: TimeSeriesPoint[];
}

export type NavSection =
  | 'home'
  | 'dashboard'
  | 'detection'
  | 'risk'
  | 'map'
  | 'agents'
  | 'isolation'
  | 'response'
  | 'reports';
