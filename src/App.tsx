import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  Bot,
  Camera,
  FileText,
  Home,
  LayoutDashboard,
  Map,
  Menu,
  Radio,
  Shield,
  Siren,
  X,
} from 'lucide-react';
import { AgentsView } from './components/AgentsView';
import { DashboardView } from './components/DashboardView';
import { DetectionView } from './components/DetectionView';
import { HomeView } from './components/HomeView';
import { IsolationView } from './components/IsolationView';
import { MapView } from './components/MapView';
import { ReportsView } from './components/ReportsView';
import { ResponseView } from './components/ResponseView';
import { RiskView } from './components/RiskView';
import { CommandCenterState, DisasterScenarioId, NavSection } from './types/disaster';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'detection', label: 'AI Detection', icon: Camera },
  { id: 'risk', label: 'Risk Prediction', icon: AlertTriangle },
  { id: 'map', label: 'Interactive Map', icon: Map },
  { id: 'agents', label: 'AI Agents', icon: Bot },
  { id: 'isolation', label: 'Isolation Predictor', icon: Radio },
  { id: 'response', label: 'Emergency Response', icon: Siren },
  { id: 'reports', label: 'Reports', icon: FileText },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [state, setState] = useState<CommandCenterState | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [focusedZoneId, setFocusedZoneId] = useState<string | null>(null);
  const [switchingScenario, setSwitchingScenario] = useState(false);

  async function fetchInitialState() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Failed to connect to ResQVision command API');
      const data = (await res.json()) as CommandCenterState;
      setState(data);
    } catch (err) {
      setError((err as Error).message || 'Unable to load command centre state');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchInitialState();
  }, []);

  async function handleSwitchScenario(scenarioId: DisasterScenarioId) {
    setSwitchingScenario(true);
    try {
      const res = await fetch('/api/scenario/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenarioId }),
      });
      if (!res.ok) throw new Error('Failed to switch disaster scenario');
      const next = (await res.json()) as CommandCenterState;
      setState(next);
      setFocusedZoneId(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSwitchingScenario(false);
    }
  }

  async function handleResetBaseline() {
    const res = await fetch('/api/reset', { method: 'POST' });
    if (res.ok) {
      const next = (await res.json()) as CommandCenterState;
      setState(next);
      setFocusedZoneId(null);
    }
  }

  function handleNavigate(section: NavSection) {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectZoneForMap(zoneId: string) {
    setFocusedZoneId(zoneId);
    handleNavigate('map');
  }

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeSection) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#040812] text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-800/90 bg-[#060b16] min-h-screen sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-slate-800/80">
          <button
            onClick={() => handleNavigate('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-300 shrink-0">
              <Shield className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <div className="font-display text-lg font-bold tracking-tight text-white leading-none">
                ResQVision
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Command Centre</div>
            </div>
          </button>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {state && (
          <div className="p-4 border-t border-slate-800/80 space-y-2 text-xs">
            <div className="text-[11px] text-slate-400">Active Operation</div>
            <div className="font-medium text-slate-100 truncate">{state.scenarioTitle}</div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
              <span>{state.zones.length} Zones</span>
              <span>{state.dispatches.filter((d) => d.status !== 'Completed').length} Open Triage</span>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Compact Header (<= 56px) */}
      <header className="lg:hidden sticky top-0 z-50 h-14 px-4 border-b border-slate-800 bg-[#060b16]/95 backdrop-blur flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="w-9 h-9 rounded-lg border border-slate-800 bg-[#080f1f] flex items-center justify-center text-slate-200 shrink-0 cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="font-display font-bold text-base text-white whitespace-nowrap truncate">
            ResQVision
          </span>
        </div>

        <button
          type="button"
          onClick={() => handleNavigate('detection')}
          className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
        >
          AI Scan
        </button>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-[1000] flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] bg-[#060b16] border-r border-slate-800 h-full flex flex-col p-4 z-10">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <span className="font-display text-lg font-bold text-white">ResQVision</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="w-9 h-9 rounded-lg border border-slate-800 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35'
                        : 'text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Contextual Top Bar */}
        <header className="hidden lg:flex items-center justify-between gap-8 px-8 h-16 border-b border-slate-800/80 bg-[#050a16]/90 backdrop-blur sticky top-0 z-30">
          <div className="flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap shrink-0">
            <span className="text-slate-500">ResQVision</span>
            <span aria-hidden="true">/</span>
            <span className="text-slate-100 font-medium">{activeNavMeta.label}</span>
          </div>

          {state && (
            <div className="flex items-center gap-3 min-w-0">
              <label htmlFor="desktop-scenario-select" className="text-xs text-slate-400 whitespace-nowrap">
                Scenario:
              </label>
              <select
                id="desktop-scenario-select"
                disabled={switchingScenario}
                value={state.scenarioId}
                onChange={(e) => handleSwitchScenario(e.target.value as DisasterScenarioId)}
                className="rounded-lg border border-slate-700 bg-[#080f1f] px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                <option value="coastal-delta">Coastal Typhoon Surge</option>
                <option value="river-basin">North Valley Flash Flood</option>
                <option value="metro-seismic">Metro East Seismic Rupture</option>
              </select>
            </div>
          )}

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('detection')}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Analyze Satellite Image
            </button>
          </div>
        </header>

        {/* Viewport Container */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {loading && !state ? (
            <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-10 text-center space-y-3">
              <Activity className="w-6 h-6 text-cyan-400 mx-auto animate-pulse" aria-hidden="true" />
              <div className="text-sm font-medium text-white">
                Initializing ResQVision Command Centre...
              </div>
              <div className="text-xs text-slate-400">
                Loading spatial hazard polygons, hospital telemetry, and 7-agent pipeline.
              </div>
            </div>
          ) : error && !state ? (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-6 text-center space-y-3">
              <div className="text-sm font-semibold text-red-300">{error}</div>
              <button
                onClick={fetchInitialState}
                className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          ) : state ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeSection === 'home' && (
                  <HomeView
                    state={state}
                    onNavigate={handleNavigate}
                    onSwitchScenario={handleSwitchScenario}
                    switchingScenario={switchingScenario}
                  />
                )}
                {activeSection === 'dashboard' && (
                  <DashboardView
                    state={state}
                    onNavigate={handleNavigate}
                    onSelectZoneForMap={handleSelectZoneForMap}
                    onResetBaseline={handleResetBaseline}
                  />
                )}
                {activeSection === 'detection' && (
                  <DetectionView
                    state={state}
                    onAnalysisComplete={(nextState) => setState(nextState)}
                  />
                )}
                {activeSection === 'risk' && (
                  <RiskView
                    state={state}
                    onSelectZoneForMap={handleSelectZoneForMap}
                    onNavigate={handleNavigate}
                  />
                )}
                {activeSection === 'map' && (
                  <MapView
                    state={state}
                    focusedZoneId={focusedZoneId}
                    onClearFocusedZone={() => setFocusedZoneId(null)}
                    onNavigate={handleNavigate}
                  />
                )}
                {activeSection === 'agents' && (
                  <AgentsView
                    state={state}
                    onAgentsUpdated={(nextState) => setState(nextState)}
                    onNavigate={handleNavigate}
                  />
                )}
                {activeSection === 'isolation' && (
                  <IsolationView
                    state={state}
                    onStateUpdated={(nextState) => setState(nextState)}
                  />
                )}
                {activeSection === 'response' && (
                  <ResponseView
                    state={state}
                    onStateUpdated={(nextState) => setState(nextState)}
                  />
                )}
                {activeSection === 'reports' && <ReportsView state={state} />}
              </motion.div>
            </AnimatePresence>
          ) : null}
        </main>

        {/* Clean Footer */}
        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-800/70 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2 max-w-[1440px] w-full mx-auto">
          <span>ResQVision — See the Disaster. Predict the Risk. Save Lives.</span>
          <span>Simulated baseline telemetry clearly labeled · Modular AI & GIS architecture</span>
        </footer>
      </div>
    </div>
  );
}
