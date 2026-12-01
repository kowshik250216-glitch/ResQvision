import { useState } from 'react';
import {
  AlertCircle,
  Bot,
  Compass,
  Cpu,
  Eye,
  HeartPulse,
  Loader2,
  Play,
  Route,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { AgentId, AgentOutput, CommandCenterState, NavSection } from '../types/disaster';

interface AgentsViewProps {
  state: CommandCenterState;
  onAgentsUpdated: (nextState: CommandCenterState) => void;
  onNavigate: (section: NavSection) => void;
}

const AGENT_ICONS: Record<AgentId, typeof Bot> = {
  vision: Eye,
  damage: Wrench,
  geo: Compass,
  risk: ShieldAlert,
  route: Route,
  rescue: HeartPulse,
  coordinator: Bot,
};

export function AgentsView({ state, onAgentsUpdated, onNavigate }: AgentsViewProps) {
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId>('vision');
  const [mode, setMode] = useState<'simulated-yolo' | 'gemini-vision'>('simulated-yolo');
  const [runningAll, setRunningAll] = useState(false);
  const [runningAgentId, setRunningAgentId] = useState<AgentId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeAgent: AgentOutput =
    state.agents.find((a) => a.id === selectedAgentId) || state.agents[0];

  async function executeAgents(targetAgentId?: AgentId) {
    setErrorMsg(null);
    if (targetAgentId) {
      setRunningAgentId(targetAgentId);
    } else {
      setRunningAll(true);
    }

    try {
      const res = await fetch('/api/agents/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, agentId: targetAgentId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Agent execution failed');
      }
      onAgentsUpdated(data);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setRunningAll(false);
      setRunningAgentId(null);
    }
  }

  const ActiveIcon = AGENT_ICONS[activeAgent.id];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            7-Agent Command Intelligence
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Coordinated Vision, Damage, Geo, Risk, Route, Rescue, and Coordinator agents synced to
            live scenario telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#080f1f] border border-slate-800 rounded-lg">
            <button
              onClick={() => setMode('simulated-yolo')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'simulated-yolo'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Simulated Pipeline</span>
            </button>
            <button
              onClick={() => setMode('gemini-vision')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'gemini-vision'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Gemini AI (Live)</span>
            </button>
          </div>

          <button
            onClick={() => executeAgents()}
            disabled={runningAll}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {runningAll ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Orchestrating...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Run All 7 Agents</span>
              </>
            )}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 flex items-start gap-3 text-xs text-red-200"
        >
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-semibold text-red-300">Agent Pipeline Error</div>
            <div className="mt-0.5">{errorMsg}</div>
          </div>
        </div>
      )}

      {/* Pipeline Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {state.agents.map((agent, index) => {
          const Icon = AGENT_ICONS[agent.id];
          const isSelected = agent.id === activeAgent.id;
          const isRunning = runningAll || runningAgentId === agent.id;

          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => setSelectedAgentId(agent.id)}
              className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                isSelected
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-slate-800 bg-[#080f1f] hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-slate-400">0{index + 1}</span>
                {isRunning ? (
                  <Loader2 className="w-3.5 h-3.5 text-cyan-300 animate-spin" aria-hidden="true" />
                ) : (
                  <Icon className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                )}
              </div>
              <div className="font-display text-sm font-semibold text-white mt-2 truncate">
                {agent.name}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                {agent.isSimulated ? 'Simulated' : 'Live Gemini'} ·{' '}
                <span className="font-mono tabular-nums">{Math.round(agent.confidence * 100)}%</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Agent Deep Inspector */}
      <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-300 shrink-0">
              <ActiveIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-semibold text-white">
                  {activeAgent.name}
                </h2>
                <span className="text-xs text-slate-500">·</span>
                <span
                  className={`text-xs font-medium ${
                    activeAgent.isSimulated ? 'text-amber-300' : 'text-cyan-300'
                  }`}
                >
                  {activeAgent.isSimulated ? 'Simulated Reasoning' : 'Live Gemini Reasoning'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{activeAgent.role}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => executeAgents(activeAgent.id)}
              disabled={runningAll || runningAgentId === activeAgent.id}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 hover:border-cyan-500/50 bg-[#050a16] text-xs font-medium text-cyan-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Re-run {activeAgent.name}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div>
              <div className="text-xs font-medium text-slate-400">Operational Summary</div>
              <p className="text-sm text-slate-100 mt-1.5 leading-relaxed">{activeAgent.summary}</p>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-400 mb-2">Key Findings</div>
              <ul className="space-y-2">
                {activeAgent.findings.map((finding, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg border border-slate-800/90 bg-[#050a16] px-3.5 py-2.5 text-xs text-slate-200"
                  >
                    {finding}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-4">
              <div className="text-xs font-semibold text-cyan-300">Recommended Command Action</div>
              <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                {activeAgent.recommendation}
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <div className="rounded-lg border border-slate-800 bg-[#050a16] p-4 space-y-3">
              <div className="text-xs font-semibold text-white">Agent Telemetry</div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Confidence</span>
                  <span className="font-mono text-cyan-300 tabular-nums">
                    {(activeAgent.confidence * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Processing Time</span>
                  <span className="font-mono text-slate-200 tabular-nums">
                    {activeAgent.latencyMs} ms
                  </span>
                </div>
                {Object.entries(activeAgent.metrics).map(([key, val]) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-slate-400">{key}</span>
                    <span className="font-mono text-slate-200 tabular-nums">{String(val)}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => onNavigate('response')}
              className="w-full px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-100 transition-colors cursor-pointer"
            >
              Apply in Emergency Response
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
