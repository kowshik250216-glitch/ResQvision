import {
  ArrowRight,
  Bot,
  Camera,
  Compass,
  Layers,
  MapPin,
  Radio,
  ShieldCheck,
  Siren,
} from 'lucide-react';
import { HERO_SATELLITE_URL } from '../data/samples';
import { CommandCenterState, DisasterScenarioId, NavSection } from '../types/disaster';

interface HomeViewProps {
  state: CommandCenterState;
  onNavigate: (section: NavSection) => void;
  onSwitchScenario: (id: DisasterScenarioId) => Promise<void>;
  switchingScenario: boolean;
}

const SCENARIO_OPTIONS: {
  id: DisasterScenarioId;
  title: string;
  region: string;
  focus: string;
}[] = [
  {
    id: 'coastal-delta',
    title: 'Coastal Typhoon Surge',
    region: 'Delta Harbour & River Estuary',
    focus: 'Storm surge flooding, harbour road closures, peninsula isolation',
  },
  {
    id: 'river-basin',
    title: 'North Valley Flash Flood',
    region: 'Brahmaputra Tributary Basin',
    focus: 'Embankment overflow, washed-out bridges, swift-water evacuation',
  },
  {
    id: 'metro-seismic',
    title: 'Metro East Seismic Rupture',
    region: 'Urban Fault Corridor',
    focus: 'Multi-story structural collapse, debris-blocked arteries, urban triage',
  },
];

export function HomeView({
  state,
  onNavigate,
  onSwitchScenario,
  switchingScenario,
}: HomeViewProps) {
  const totalArea = state.zones.reduce((sum, z) => sum + z.affectedAreaKm2, 0).toFixed(1);
  const totalDamaged = state.zones.reduce((sum, z) => sum + z.damagedBuildings, 0);
  const criticalCount = state.zones.filter((z) => z.riskLevel === 'Critical').length;
  const atRiskPop = state.zones.reduce((sum, z) => sum + z.populationAtRisk, 0);

  const capabilities: {
    id: NavSection;
    title: string;
    detail: string;
    icon: typeof Camera;
    actionLabel: string;
  }[] = [
    {
      id: 'detection',
      title: 'AI Satellite & Drone Detection',
      detail:
        'Upload aerial frames to detect flood zones, collapsed buildings, and blocked roads using Gemini Vision AI or simulated YOLO v8 + OpenCV.',
      icon: Camera,
      actionLabel: 'Open AI Detection',
    },
    {
      id: 'map',
      title: 'Interactive Tactical Map',
      detail:
        'Inspect affected sectors, hospital trauma bed capacity, blocked corridors, and accessible evacuation routes on a live Leaflet map.',
      icon: Compass,
      actionLabel: 'Explore Live Map',
    },
    {
      id: 'agents',
      title: '7-Agent Command Pipeline',
      detail:
        'Coordinate Vision, Damage, Geo, Risk, Route, Rescue, and Coordinator agents into synchronized operational briefs.',
      icon: Bot,
      actionLabel: 'Launch Agents',
    },
    {
      id: 'isolation',
      title: 'Community Isolation Predictor',
      detail:
        'Forecast road network cutoffs using rainfall, flood rise rates, and bridge integrity sliders before communities lose access.',
      icon: Radio,
      actionLabel: 'Run Predictor',
    },
    {
      id: 'response',
      title: 'Emergency Dispatch & Triage',
      detail:
        'Allocate rescue boats, medical teams, excavators, and generators to priority wards with real-time fleet tracking.',
      icon: Siren,
      actionLabel: 'Manage Dispatch',
    },
    {
      id: 'reports',
      title: 'CSV & GeoJSON Export',
      detail:
        'Generate and download GIS-ready GeoJSON feature collections and tabular CSV briefings for field agencies.',
      icon: Layers,
      actionLabel: 'Build Reports',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#080f1f] p-6 sm:p-8">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-cyan-300/90">
              <span>ResQVision Command Platform</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>Active Scenario: {state.scenarioTitle}</span>
              {state.isBaselineSimulated && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-amber-300">Simulated Demonstration Dataset</span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-white leading-[1.12] text-balance">
              See the Disaster. Predict the Risk. Save Lives.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              An integrated disaster intelligence command centre uniting aerial computer vision,
              four-tier hazard prediction, multi-agent coordination, and GIS route mapping so
              first responders reach isolated communities faster.
            </p>
          </div>

          <div className="pt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('detection')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>Analyze Aerial Imagery</span>
            </button>
            <button
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-700 hover:border-cyan-500/60 bg-slate-900/80 hover:bg-slate-800 text-slate-100 font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Command Dashboard</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-slate-800/90 bg-slate-950 min-h-[280px] lg:min-h-[340px]">
          <img
            src={HERO_SATELLITE_URL}
            alt="High-altitude satellite surveillance view of a flooded coastal river delta at twilight"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#040812] via-[#040812]/35 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-cyan-300 font-medium">
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{state.scenarioRegion}</span>
              </div>
              <p className="text-sm text-slate-200 mt-1">
                Synchronized telemetry across {state.zones.length} monitored sectors and{' '}
                {state.hospitals.length} trauma hospitals.
              </p>
            </div>
            <button
              onClick={() => onNavigate('map')}
              className="px-3.5 py-2 rounded-lg bg-[#040812]/85 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Tactical Map
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Live Situation Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-5">
          <div className="text-xs text-slate-400">Monitored Affected Area</div>
          <div className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
            {totalArea} <span className="text-sm font-normal text-cyan-400">km²</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Across {state.zones.length} active disaster polygons
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-5">
          <div className="text-xs text-slate-400">Damaged Structures</div>
          <div className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
            {totalDamaged.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Updates live when AI detections sync
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-5">
          <div className="text-xs text-slate-400">Critical Risk Zones</div>
          <div className="mt-2 font-mono text-2xl font-bold text-red-400 tabular-nums">
            {criticalCount}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Priority extraction & triage posture
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-5">
          <div className="text-xs text-slate-400">Population at Risk</div>
          <div className="mt-2 font-mono text-2xl font-bold text-cyan-300 tabular-nums">
            {atRiskPop.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {state.isolationCommunities.length} communities tracked for isolation
          </div>
        </div>
      </section>

      {/* Scenario Switcher */}
      <section className="rounded-xl border border-slate-800 bg-[#080f1f] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-800/80">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Demonstration Disaster Scenarios
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Switch scenarios to test multi-hazard telemetry, Leaflet corridors, and resource triage. Baseline scenarios are clearly labeled as simulated.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-cyan-400" aria-hidden="true" />
            <span>Every module connects to shared command state</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5">
          {SCENARIO_OPTIONS.map((item) => {
            const active = state.scenarioId === item.id;
            return (
              <button
                key={item.id}
                disabled={switchingScenario}
                onClick={() => onSwitchScenario(item.id)}
                className={`text-left rounded-lg border p-4 transition-colors cursor-pointer ${
                  active
                    ? 'border-cyan-500/60 bg-cyan-500/10'
                    : 'border-slate-800 bg-[#050a16] hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-semibold text-sm text-white">
                    {item.title}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      active ? 'text-cyan-300' : 'text-slate-500'
                    }`}
                  >
                    {active ? 'Active' : 'Load'}
                  </span>
                </div>
                <div className="text-xs text-cyan-400/80 mt-1">{item.region}</div>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">{item.focus}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Core Modules Grid */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Command Centre Modules
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Direct operational workflows linking detection to field rescue.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {capabilities.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#080f1f] p-5 hover:border-cyan-500/35 transition-colors"
              >
                <div>
                  <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-300">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-white mt-4">
                    {cap.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{cap.detail}</p>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-800/80">
                  <button
                    onClick={() => onNavigate(cap.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer"
                  >
                    <span>{cap.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
