import { useMemo, useState } from 'react';
import { Check, Radio, RotateCcw, Send, Sliders } from 'lucide-react';
import { CommandCenterState } from '../types/disaster';

interface IsolationViewProps {
  state: CommandCenterState;
  onStateUpdated: (nextState: CommandCenterState) => void;
}

export function IsolationView({ state, onStateUpdated }: IsolationViewProps) {
  // Interactive What-If simulation multipliers
  const [rainfallMmHr, setRainfallMmHr] = useState<number>(45);
  const [surgeAddMeters, setSurgeAddMeters] = useState<number>(0.4);
  const [bridgeStressPct, setBridgeStressPct] = useState<number>(15);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  const simulatedCommunities = useMemo(() => {
    const rainFactor = (rainfallMmHr - 45) * 0.28;
    const surgeFactor = (surgeAddMeters - 0.4) * 14;
    const bridgeFactor = (bridgeStressPct - 15) * 0.35;

    return state.isolationCommunities.map((comm) => {
      const adjustedProb = Math.min(
        99,
        Math.max(8, Math.round(comm.isolationProbabilityPct + rainFactor + surgeFactor + bridgeFactor))
      );
      const adjustedHours = Math.max(
        0.5,
        Number(
          (
            comm.hoursUntilIsolation -
            (rainFactor + surgeFactor + bridgeFactor) * 0.14
          ).toFixed(1)
        )
      );
      const adjustedBridge = Math.max(
        5,
        Math.min(100, Math.round(comm.bridgeIntegrityPct - bridgeStressPct * 0.45))
      );

      let status: typeof comm.isolationStatus = 'Connected';
      if (adjustedProb >= 80 || adjustedHours <= 6) {
        status = 'Imminent (<6h)';
      } else if (adjustedProb >= 60 || adjustedHours <= 12) {
        status = 'High Risk (<12h)';
      } else if (adjustedProb >= 35 || adjustedHours <= 24) {
        status = 'Watch (<24h)';
      }

      return {
        ...comm,
        adjustedProb,
        adjustedHours,
        adjustedBridge,
        adjustedStatus: status,
      };
    });
  }, [state.isolationCommunities, rainfallMmHr, surgeAddMeters, bridgeStressPct]);

  const totalCutoffPop = simulatedCommunities
    .filter((c) => c.adjustedProb >= 60)
    .reduce((sum, c) => sum + c.population, 0);

  async function handleDispatchSupply(id: string) {
    setDispatchingId(id);
    try {
      const res = await fetch(`/api/isolation/${id}/dispatch`, { method: 'POST' });
      if (res.ok) {
        const next = await res.json();
        onStateUpdated(next);
      }
    } finally {
      setDispatchingId(null);
    }
  }

  function resetSliders() {
    setRainfallMmHr(45);
    setSurgeAddMeters(0.4);
    setBridgeStressPct(15);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Community Isolation Predictor
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Models road link redundancy, bridge integrity, and floodwater rise to warn before
            settlements become unreachable (Interactive Simulation).
          </p>
        </div>

        <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200 font-mono tabular-nums self-start">
          Projected High-Risk Cutoffs: {totalCutoffPop.toLocaleString()} residents
        </div>
      </div>

      {/* What-If Interactive Hydrological & Infrastructure Sliders */}
      <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sliders className="w-4 h-4 text-cyan-400" aria-hidden="true" />
            <span>What-If Forecast Parameters</span>
          </div>
          <button
            onClick={resetSliders}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Sliders</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="rain-slider" className="text-slate-300">
                Rainfall Intensity
              </label>
              <span className="font-mono text-cyan-300 tabular-nums">{rainfallMmHr} mm/h</span>
            </div>
            <input
              id="rain-slider"
              type="range"
              min={10}
              max={130}
              step={5}
              value={rainfallMmHr}
              onChange={(e) => setRainfallMmHr(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="surge-slider" className="text-slate-300">
                Additional Surge / Runoff
              </label>
              <span className="font-mono text-cyan-300 tabular-nums">
                +{surgeAddMeters.toFixed(1)} m
              </span>
            </div>
            <input
              id="surge-slider"
              type="range"
              min={0}
              max={2.2}
              step={0.1}
              value={surgeAddMeters}
              onChange={(e) => setSurgeAddMeters(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="bridge-slider" className="text-slate-300">
                Bridge Scour / Load Stress
              </label>
              <span className="font-mono text-amber-300 tabular-nums">{bridgeStressPct}%</span>
            </div>
            <input
              id="bridge-slider"
              type="range"
              min={0}
              max={60}
              step={5}
              value={bridgeStressPct}
              onChange={(e) => setBridgeStressPct(Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Predicted Isolation Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {simulatedCommunities.map((comm) => {
          const isImminent = comm.adjustedStatus.startsWith('Imminent');
          const isHigh = comm.adjustedStatus.startsWith('High');
          const statusColor = isImminent
            ? 'text-red-300 border-red-500/40 bg-red-500/10'
            : isHigh
              ? 'text-amber-300 border-amber-500/40 bg-amber-500/10'
              : 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10';

          return (
            <div
              key={comm.id}
              className="rounded-xl border border-slate-800 bg-[#080f1f] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-semibold text-white">
                      {comm.communityName}
                    </h2>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {comm.sector} · {comm.population.toLocaleString()} residents
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border text-[11px] font-medium whitespace-nowrap shrink-0 ${statusColor}`}
                  >
                    {comm.adjustedStatus}
                  </span>
                </div>

                {/* Probability Meter */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Isolation Probability</span>
                    <span className="font-mono font-bold text-white tabular-nums">
                      {comm.adjustedProb}% · {comm.adjustedHours}h lead
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        isImminent ? 'bg-red-500' : isHigh ? 'bg-amber-500' : 'bg-cyan-400'
                      }`}
                      style={{ width: `${comm.adjustedProb}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs pt-1">
                  <div className="rounded-lg border border-slate-800 bg-[#050a16] p-2.5">
                    <div className="text-[11px] text-slate-400">Intact Road Links</div>
                    <div className="font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
                      {comm.roadLinksIntact} / {comm.roadLinksTotal}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#050a16] p-2.5">
                    <div className="text-[11px] text-slate-400">Bridge Integrity</div>
                    <div className="font-mono font-semibold text-amber-300 tabular-nums mt-0.5">
                      {comm.adjustedBridge}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#050a16] p-2.5">
                    <div className="text-[11px] text-slate-400">Telecom Link</div>
                    <div className="font-medium text-slate-200 mt-0.5 flex items-center gap-1">
                      <Radio className="w-3 h-3 text-cyan-400" aria-hidden="true" />
                      <span>{comm.telecomStatus}</span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#050a16] p-2.5">
                    <div className="text-[11px] text-slate-400">Power Outage Risk</div>
                    <div className="font-mono font-semibold text-red-300 tabular-nums mt-0.5">
                      {comm.powerOutageRiskPct}%
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">
                  Plan: <strong className="text-slate-200 font-medium">{comm.recommendedSupply}</strong>
                </span>
                <button
                  type="button"
                  disabled={comm.supplyDispatched || dispatchingId === comm.id}
                  onClick={() => handleDispatchSupply(comm.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    comm.supplyDispatched
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 cursor-default'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold'
                  }`}
                >
                  {comm.supplyDispatched ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Supply Dispatched</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Stage {comm.recommendedSupply}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
