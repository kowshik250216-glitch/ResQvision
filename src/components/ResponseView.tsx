import { useState } from 'react';
import { CheckCircle2, Clock, Minus, Plus, Siren, Truck } from 'lucide-react';
import { CommandCenterState, ResourceUnit } from '../types/disaster';
import { RiskBadge } from './RiskBadge';

interface ResponseViewProps {
  state: CommandCenterState;
  onStateUpdated: (nextState: CommandCenterState) => void;
}

export function ResponseView({ state, onStateUpdated }: ResponseViewProps) {
  const [allocations, setAllocations] = useState<
    Record<string, Record<ResourceUnit['type'], number>>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);

  function getUnitCount(dispatchId: string, unitType: ResourceUnit['type'], fallback: number) {
    return allocations[dispatchId]?.[unitType] ?? fallback;
  }

  function adjustUnit(
    dispatchId: string,
    unitType: ResourceUnit['type'],
    delta: number,
    fallback: number
  ) {
    const current = getUnitCount(dispatchId, unitType, fallback);
    const maxAvail = state.resources.find((r) => r.type === unitType)?.availableUnits ?? 0;
    const nextVal = Math.max(0, Math.min(maxAvail, current + delta));
    setAllocations((prev) => ({
      ...prev,
      [dispatchId]: {
        ...(prev[dispatchId] || {}),
        [unitType]: nextVal,
      },
    }));
  }

  async function handleDispatch(dispatchId: string, recommended: { type: ResourceUnit['type']; count: number }[]) {
    setBusyId(dispatchId);
    try {
      const units = recommended.map((r) => ({
        type: r.type,
        count: getUnitCount(dispatchId, r.type, r.count),
      }));
      const res = await fetch('/api/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dispatchId, units }),
      });
      if (res.ok) {
        const next = await res.json();
        onStateUpdated(next);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusChange(
    dispatchId: string,
    status: 'En Route' | 'On Site' | 'Completed'
  ) {
    setBusyId(dispatchId);
    try {
      const res = await fetch(`/api/dispatch/${dispatchId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const next = await res.json();
        onStateUpdated(next);
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          Emergency Response & Fleet Triage
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Allocate rescue boats, medical teams, excavators, and power generators to priority
          sectors with live fleet inventory tracking.
        </p>
      </div>

      {/* Fleet Availability Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {state.resources.map((res) => (
          <div key={res.id} className="rounded-xl border border-slate-800 bg-[#080f1f] p-4">
            <div className="text-xs text-slate-400 truncate">{res.type}</div>
            <div className="mt-1.5 font-mono text-xl font-bold text-white tabular-nums">
              {res.availableUnits}{' '}
              <span className="text-xs font-normal text-slate-500">/ {res.totalUnits}</span>
            </div>
            <div className="text-[11px] text-cyan-300 mt-0.5 tabular-nums">
              {res.deployedUnits} deployed
            </div>
          </div>
        ))}
      </div>

      {/* Priority Dispatch Queue */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Siren className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          <span>Priority Location Triage Queue</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {state.dispatches.map((disp) => {
            const isBusy = busyId === disp.id;
            const isCompleted = disp.status === 'Completed';

            return (
              <div
                key={disp.id}
                className="rounded-xl border border-slate-800 bg-[#080f1f] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono text-cyan-300">
                        Priority #{disp.priorityRank} · Urgency {disp.urgencyScore}/100
                      </div>
                      <h2 className="font-display text-base font-semibold text-white mt-0.5">
                        {disp.zoneName}
                      </h2>
                    </div>
                    <RiskBadge level={disp.riskLevel} compact />
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{disp.notes}</p>

                  {/* Recommended Resource Steppers */}
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-medium text-slate-400">
                      Recommended Allocation
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {disp.recommendedUnits.map((rec) => {
                        const count = getUnitCount(disp.id, rec.type, rec.count);
                        return (
                          <div
                            key={rec.type}
                            className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#050a16] px-3 py-2 text-xs"
                          >
                            <span className="text-slate-200 truncate">{rec.type}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={isCompleted}
                                onClick={() => adjustUnit(disp.id, rec.type, -1, rec.count)}
                                aria-label={`Decrease ${rec.type}`}
                                className="w-6 h-6 rounded border border-slate-700 hover:border-cyan-500/50 flex items-center justify-center text-slate-300 disabled:opacity-40 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-mono font-semibold text-cyan-300 w-5 text-center tabular-nums">
                                {count}
                              </span>
                              <button
                                type="button"
                                disabled={isCompleted}
                                onClick={() => adjustUnit(disp.id, rec.type, 1, rec.count)}
                                aria-label={`Increase ${rec.type}`}
                                className="w-6 h-6 rounded border border-slate-700 hover:border-cyan-500/50 flex items-center justify-center text-slate-300 disabled:opacity-40 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {disp.assignedUnits.length > 0 && (
                    <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                      Assigned Fleet:{' '}
                      {disp.assignedUnits.map((u) => `${u.count}x ${u.type}`).join(' · ')}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                    <span>
                      Status: <strong>{disp.status}</strong> · ETA {disp.etaMinutes} min
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {disp.status === 'Pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDispatch(disp.id, disp.recommendedUnits)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Dispatch Units</span>
                      </button>
                    )}

                    {disp.status === 'En Route' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(disp.id, 'On Site')}
                        className="px-3 py-1.5 rounded-lg border border-cyan-500/50 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-xs font-medium cursor-pointer"
                      >
                        Confirm On Site
                      </button>
                    )}

                    {(disp.status === 'En Route' || disp.status === 'On Site') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(disp.id, 'Completed')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-xs font-medium cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Mark Stabilized</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
