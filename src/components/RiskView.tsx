import { useState } from 'react';
import { MapPin, Siren, TrendingUp } from 'lucide-react';
import { CommandCenterState, NavSection, RiskLevel } from '../types/disaster';
import { RiskBadge } from './RiskBadge';

interface RiskViewProps {
  state: CommandCenterState;
  onSelectZoneForMap: (zoneId: string) => void;
  onNavigate: (section: NavSection) => void;
}

const TIER_META: Record<
  RiskLevel,
  {
    title: string;
    threshold: string;
    guidance: string;
    accentBorder: string;
    valueColor: string;
  }
> = {
  Critical: {
    title: 'Critical Risk',
    threshold: 'Score 85–100',
    guidance: 'Immediate evacuation, swift-water boats, and urban search-and-rescue.',
    accentBorder: 'border-red-500/40',
    valueColor: 'text-red-400',
  },
  High: {
    title: 'High Risk',
    threshold: 'Score 65–84',
    guidance: 'Pre-stage medical units, clear obstructed bypasses, monitor surge.',
    accentBorder: 'border-amber-500/40',
    valueColor: 'text-amber-300',
  },
  Moderate: {
    title: 'Moderate Risk',
    threshold: 'Score 40–64',
    guidance: 'Maintain traffic advisories, inspect drainage and substation load.',
    accentBorder: 'border-cyan-500/40',
    valueColor: 'text-cyan-300',
  },
  Low: {
    title: 'Low Risk',
    threshold: 'Score 0–39',
    guidance: 'Use as staging areas, helipad buffers, and secondary shelter hubs.',
    accentBorder: 'border-emerald-500/40',
    valueColor: 'text-emerald-300',
  },
};

export function RiskView({ state, onSelectZoneForMap, onNavigate }: RiskViewProps) {
  const [selectedTier, setSelectedTier] = useState<RiskLevel | 'All'>('All');

  const tiers: RiskLevel[] = ['Critical', 'High', 'Moderate', 'Low'];
  const sortedZones = [...state.zones].sort((a, b) => b.riskScore - a.riskScore);
  const visibleZones =
    selectedTier === 'All'
      ? sortedZones
      : sortedZones.filter((z) => z.riskLevel === selectedTier);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            4-Tier Risk Prediction Engine
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Composite hazard scoring combining flood rise velocity, structural integrity, and road
            accessibility ({state.isBaselineSimulated ? 'Simulated + Live AI Synced' : 'Live'}).
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#080f1f] border border-slate-800 rounded-lg overflow-x-auto">
          {(['All', ...tiers] as const).map((tier) => (
            <button
              key={tier}
              onClick={() => setSelectedTier(tier)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedTier === tier
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Risk Tier Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tiers.map((tier) => {
          const meta = TIER_META[tier];
          const matches = state.zones.filter((z) => z.riskLevel === tier);
          const pop = matches.reduce((s, z) => s + z.populationAtRisk, 0);
          const isSelected = selectedTier === tier;

          return (
            <button
              key={tier}
              type="button"
              onClick={() => setSelectedTier(isSelected ? 'All' : tier)}
              className={`text-left rounded-xl border p-5 transition-colors cursor-pointer ${
                isSelected
                  ? `${meta.accentBorder} bg-slate-900/90`
                  : 'border-slate-800 bg-[#080f1f] hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <RiskBadge level={tier} compact />
                <span className="text-[11px] font-mono text-slate-400">{meta.threshold}</span>
              </div>
              <div className={`mt-3 font-mono text-2xl font-bold tabular-nums ${meta.valueColor}`}>
                {matches.length} <span className="text-xs font-normal text-slate-400">zones</span>
              </div>
              <div className="text-xs text-slate-300 font-mono tabular-nums mt-0.5">
                {pop.toLocaleString()} residents
              </div>
              <p className="text-[11px] text-slate-400 mt-2.5 leading-relaxed">{meta.guidance}</p>
            </button>
          );
        })}
      </div>

      {/* Detailed Zone Risk Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visibleZones.map((zone) => {
          const projectedScore48h = Math.min(
            100,
            Math.max(10, Math.round(zone.riskScore + zone.waterRiseRateCmHr * 0.35 - (zone.status === 'Stabilized' ? 18 : 0)))
          );
          const delta = projectedScore48h - zone.riskScore;

          return (
            <div
              key={zone.id}
              className="rounded-xl border border-slate-800 bg-[#080f1f] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-white">{zone.name}</h2>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {zone.sector} · {zone.source}
                    </div>
                  </div>
                  <RiskBadge level={zone.riskLevel} />
                </div>

                {/* Risk Score Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-400">Composite Hazard Index</span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {zone.riskScore} / 100
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        zone.riskLevel === 'Critical'
                          ? 'bg-red-500'
                          : zone.riskLevel === 'High'
                            ? 'bg-amber-500'
                            : zone.riskLevel === 'Moderate'
                              ? 'bg-cyan-400'
                              : 'bg-emerald-500'
                      }`}
                      style={{ width: `${zone.riskScore}%` }}
                    />
                  </div>
                </div>

                {/* 4 Factor Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
                  <div className="rounded-lg border border-slate-800/80 bg-[#050a16] p-2.5">
                    <div className="text-[11px] text-slate-400">Flood Rise</div>
                    <div className="font-mono text-sm font-semibold text-cyan-300 tabular-nums mt-0.5">
                      +{zone.waterRiseRateCmHr} cm/h
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800/80 bg-[#050a16] p-2.5">
                    <div className="text-[11px] text-slate-400">Structural Idx</div>
                    <div className="font-mono text-sm font-semibold text-slate-100 tabular-nums mt-0.5">
                      {zone.structuralIndex}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800/80 bg-[#050a16] p-2.5">
                    <div className="text-[11px] text-slate-400">Road Access</div>
                    <div className="font-mono text-sm font-semibold text-amber-300 tabular-nums mt-0.5">
                      {zone.roadAccessibilityPct}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800/80 bg-[#050a16] p-2.5">
                    <div className="text-[11px] text-slate-400">24h Forecast</div>
                    <div className="font-mono text-sm font-semibold text-slate-100 tabular-nums mt-0.5 flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                      <span>
                        {projectedScore48h} ({delta >= 0 ? `+${delta}` : delta})
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">
                  Status: <strong className="text-slate-200 font-medium">{zone.status}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onSelectZoneForMap(zone.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-500/50 text-cyan-300 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Inspect on Map</span>
                  </button>
                  <button
                    onClick={() => onNavigate('response')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 hover:bg-cyan-500/25 text-cyan-200 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Siren className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Respond</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
