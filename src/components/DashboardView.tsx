import { useState } from 'react';
import { ArrowUpRight, Filter, MapPin, RefreshCw } from 'lucide-react';
import { CommandCenterState, NavSection, RiskLevel } from '../types/disaster';
import { RiskBadge } from './RiskBadge';

interface DashboardViewProps {
  state: CommandCenterState;
  onNavigate: (section: NavSection) => void;
  onSelectZoneForMap: (zoneId: string) => void;
  onResetBaseline: () => Promise<void>;
}

export function DashboardView({
  state,
  onNavigate,
  onSelectZoneForMap,
  onResetBaseline,
}: DashboardViewProps) {
  const [riskFilter, setRiskFilter] = useState<RiskLevel | 'All'>('All');
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);
  const [resetting, setResetting] = useState(false);

  const totalArea = state.zones.reduce((s, z) => s + z.affectedAreaKm2, 0).toFixed(1);
  const totalDamaged = state.zones.reduce((s, z) => s + z.damagedBuildings, 0);
  const peakFlood = Math.max(...state.zones.map((z) => z.floodDepthMeters), 0).toFixed(1);
  const totalBlockedRoads = state.zones.reduce((s, z) => s + z.blockedRoads, 0);
  const aiAnalysesCount = state.analyses.length;

  const riskCounts: Record<RiskLevel, number> = {
    Critical: state.zones.filter((z) => z.riskLevel === 'Critical').length,
    High: state.zones.filter((z) => z.riskLevel === 'High').length,
    Moderate: state.zones.filter((z) => z.riskLevel === 'Moderate').length,
    Low: state.zones.filter((z) => z.riskLevel === 'Low').length,
  };

  const filteredZones =
    riskFilter === 'All'
      ? state.zones
      : state.zones.filter((z) => z.riskLevel === riskFilter);

  // Interactive SVG Trajectory Chart geometry
  const chartW = 640;
  const chartH = 220;
  const padL = 42;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const maxFlood = Math.max(3.5, ...state.timeseries.map((p) => p.floodLevelMeters * 1.15));
  const points = state.timeseries.map((p, i) => {
    const x = padL + (i / Math.max(1, state.timeseries.length - 1)) * innerW;
    const y = padT + innerH - (p.floodLevelMeters / maxFlood) * innerH;
    return { x, y, data: p };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';

  const maxDamagedZone = Math.max(50, ...state.zones.map((z) => z.damagedBuildings));

  async function handleReset() {
    setResetting(true);
    try {
      await onResetBaseline();
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Command Operations Dashboard
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
            <span>{state.scenarioTitle}</span>
            <span aria-hidden="true">·</span>
            <span>{state.scenarioRegion}</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">
              {aiAnalysesCount > 0
                ? `${aiAnalysesCount} AI detection${aiAnalysesCount > 1 ? 's' : ''} merged with baseline simulation`
                : 'Simulated Baseline Telemetry'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onNavigate('detection')}
            className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Add AI Scan
          </button>
          <button
            onClick={handleReset}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 hover:border-slate-500 bg-slate-900 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Reset Baseline</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-4">
          <div className="text-xs text-slate-400">Affected Footprint</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
            {totalArea} <span className="text-xs text-cyan-400 font-normal">km²</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">{state.zones.length} tracked zones</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-4">
          <div className="text-xs text-slate-400">Damaged Buildings</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
            {totalDamaged.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-400">Structural detections</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-4">
          <div className="text-xs text-slate-400">Peak Flood Depth</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-cyan-300 tabular-nums">
            {peakFlood} <span className="text-xs text-cyan-400 font-normal">m</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">Active surge & basin height</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-4">
          <div className="text-xs text-slate-400">Blocked Arteries</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-amber-300 tabular-nums">
            {totalBlockedRoads}
          </div>
          <div className="mt-1 text-xs text-slate-400">Roads & bridges obstructed</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-4">
          <div className="text-xs text-slate-400">Critical / High Zones</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-red-400 tabular-nums">
            {riskCounts.Critical} <span className="text-slate-500 text-base">/</span>{' '}
            <span className="text-amber-300">{riskCounts.High}</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">Immediate triage queue</div>
        </div>
      </div>

      {/* Interactive Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Flood Surge Trajectory Chart */}
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#080f1f] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Flood Water Depth & Surge Forecast
              </h2>
              <p className="text-xs text-slate-400">
                Hover telemetry nodes to inspect hourly depth, active alerts, and structural totals (Simulated Trend).
              </p>
            </div>
            {hoveredPoint !== null && points[hoveredPoint] && (
              <div className="text-xs font-mono text-cyan-300 tabular-nums bg-cyan-500/10 border border-cyan-500/30 rounded px-2.5 py-1">
                {points[hoveredPoint].data.hourLabel}: {points[hoveredPoint].data.floodLevelMeters}m ·{' '}
                {points[hoveredPoint].data.damagedStructures} bldgs
              </div>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-56 min-w-[460px]"
              role="img"
              aria-label="Flood water depth trajectory chart"
            >
              <defs>
                <linearGradient id="floodAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + innerH * (1 - t);
                const val = (maxFlood * t).toFixed(1);
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="rgba(148,163,184,0.12)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-500 text-[10px] font-mono"
                    >
                      {val}m
                    </text>
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#floodAreaGrad)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {points.map((pt, idx) => {
                const active = hoveredPoint === idx;
                return (
                  <g
                    key={pt.data.hourLabel}
                    onMouseEnter={() => setHoveredPoint(idx)}
                    onMouseLeave={() => setHoveredPoint(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={active ? 6 : 4}
                      fill={pt.data.hourLabel.includes('Est') ? '#f59e0b' : '#22d3ee'}
                      stroke="#040812"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={chartH - 10}
                      textAnchor="middle"
                      className={`text-[10px] font-mono ${
                        pt.data.hourLabel === 'Now' ? 'fill-cyan-300 font-bold' : 'fill-slate-400'
                      }`}
                    >
                      {pt.data.hourLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Sector Damage & Risk Distribution */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#080f1f] p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Damaged Structures by Sector
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Synced dynamically with baseline and committed AI vision detections.
            </p>

            <div className="mt-5 space-y-3.5">
              {state.zones.slice(0, 5).map((z) => {
                const pct = Math.min(100, Math.round((z.damagedBuildings / maxDamagedZone) * 100));
                const barColor =
                  z.riskLevel === 'Critical'
                    ? 'bg-red-500'
                    : z.riskLevel === 'High'
                      ? 'bg-amber-500'
                      : z.riskLevel === 'Moderate'
                        ? 'bg-cyan-400'
                        : 'bg-emerald-500';
                return (
                  <div key={z.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-slate-200 font-medium truncate">{z.name}</span>
                      <span className="font-mono text-slate-300 tabular-nums shrink-0">
                        {z.damagedBuildings} bldgs · {z.riskLevel}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-300`}
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 mt-5 border-t border-slate-800 flex items-center justify-between text-xs">
            <div className="text-slate-400">
              Tier split:{' '}
              <span className="font-mono text-slate-200 tabular-nums">
                {riskCounts.Critical}C / {riskCounts.High}H / {riskCounts.Moderate}M / {riskCounts.Low}L
              </span>
            </div>
            <button
              onClick={() => onNavigate('risk')}
              className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer"
            >
              <span>Risk Matrix</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Zone Telemetry Table */}
      <div className="rounded-xl border border-slate-800 bg-[#080f1f] overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Sector Telemetry & Detection Ledger
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Click any zone to locate on the Leaflet command map or route emergency response.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#040812] border border-slate-800 rounded-lg overflow-x-auto">
            <Filter className="w-3.5 h-3.5 text-slate-500 ml-2 mr-1 shrink-0" aria-hidden="true" />
            {(['All', 'Critical', 'High', 'Moderate', 'Low'] as const).map((level) => (
              <button
                key={level}
                onClick={() => setRiskFilter(level)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  riskFilter === level
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-medium text-slate-400 bg-[#050a16]">
                <th className="py-3 px-4">Zone & Source</th>
                <th className="py-3 px-3">Risk</th>
                <th className="py-3 px-3 text-right">Area (km²)</th>
                <th className="py-3 px-3 text-right">Damaged</th>
                <th className="py-3 px-3 text-right">Flood (m)</th>
                <th className="py-3 px-3 text-right">Blocked Rds</th>
                <th className="py-3 px-3 text-right">At-Risk Pop</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {filteredZones.map((zone) => (
                <tr key={zone.id} className="hover:bg-slate-900/50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-100">{zone.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {zone.sector} · {zone.source}
                      {zone.isSimulated ? ' (Simulated)' : ' (Live AI)'}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <RiskBadge level={zone.riskLevel} compact />
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                    {zone.affectedAreaKm2.toFixed(1)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                    {zone.damagedBuildings}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-cyan-300">
                    {zone.floodDepthMeters.toFixed(1)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-300">
                    {zone.blockedRoads}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                    {zone.populationAtRisk.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => onSelectZoneForMap(zone.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 hover:border-cyan-500/50 text-cyan-300 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" aria-hidden="true" />
                        <span>Map</span>
                      </button>
                      <button
                        onClick={() => onNavigate('response')}
                        className="px-2.5 py-1 rounded border border-slate-700 hover:border-slate-500 text-slate-200 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Triage
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredZones.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-slate-400">
                    No disaster zones match the selected "{riskFilter}" risk filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
