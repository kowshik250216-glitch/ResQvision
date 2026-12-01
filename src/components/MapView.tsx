import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, Hospital, Navigation, Route, ShieldAlert } from 'lucide-react';
import { CommandCenterState, NavSection, RiskLevel } from '../types/disaster';
import { RiskBadge } from './RiskBadge';

interface MapViewProps {
  state: CommandCenterState;
  focusedZoneId: string | null;
  onClearFocusedZone: () => void;
  onNavigate: (section: NavSection) => void;
}

const RISK_HEX: Record<RiskLevel, string> = {
  Critical: '#ef4444',
  High: '#f59e0b',
  Moderate: '#22d3ee',
  Low: '#10b981',
};

export function MapView({
  state,
  focusedZoneId,
  onClearFocusedZone,
  onNavigate,
}: MapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [showZones, setShowZones] = useState(true);
  const [showHospitals, setShowHospitals] = useState(true);
  const [showAccessibleRoutes, setShowAccessibleRoutes] = useState(true);
  const [showBlockedRoutes, setShowBlockedRoutes] = useState(true);
  const [showIsolation, setShowIsolation] = useState(true);

  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    focusedZoneId || state.zones[0]?.id || ''
  );

  useEffect(() => {
    if (focusedZoneId) {
      setSelectedZoneId(focusedZoneId);
    }
  }, [focusedZoneId]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: state.centerCoordinates,
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-center when scenario changes
  useEffect(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView(state.centerCoordinates, 12, { animate: true });
    }
  }, [state.scenarioId, state.centerCoordinates]);

  // Pan to focused zone
  useEffect(() => {
    if (!focusedZoneId || !mapInstanceRef.current) return;
    const target = state.zones.find((z) => z.id === focusedZoneId);
    if (target) {
      mapInstanceRef.current.setView(target.coordinates, 14, { animate: true });
    }
  }, [focusedZoneId, state.zones]);

  // Render markers, circles, and routes cleanly whenever layers or state update
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (showZones) {
      for (const zone of state.zones) {
        const color = RISK_HEX[zone.riskLevel];
        const isSelected = zone.id === selectedZoneId;

        L.circle(zone.coordinates, {
          radius: zone.radiusMeters,
          color,
          weight: isSelected ? 3 : 1.5,
          opacity: 0.9,
          fillColor: color,
          fillOpacity: isSelected ? 0.28 : 0.16,
        })
          .bindPopup(
            `<div style="min-width:200px">
              <div style="font-weight:700;font-size:13px;color:#fff">${zone.name}</div>
              <div style="font-size:11px;color:#94a3b8;margin-top:2px">${zone.sector} · ${zone.riskLevel} Risk (${zone.riskScore}/100)</div>
              <div style="font-size:11px;color:#e2e8f0;margin-top:8px;line-height:1.5">
                Affected Area: <b>${zone.affectedAreaKm2} km²</b><br/>
                Damaged Bldgs: <b>${zone.damagedBuildings}</b><br/>
                Flood Depth: <b>${zone.floodDepthMeters} m</b><br/>
                At-Risk Pop: <b>${zone.populationAtRisk.toLocaleString()}</b>
              </div>
              <div style="font-size:10px;color:#fbbf24;margin-top:6px">${zone.source}</div>
            </div>`
          )
          .on('click', () => {
            setSelectedZoneId(zone.id);
            onClearFocusedZone();
          })
          .addTo(group);

        const zoneIcon = L.divIcon({
          className: 'resq-zone-pin',
          html: `<div style="width:14px;height:14px;border-radius:9999px;background:${color};border:2px solid #040812;box-shadow:0 0 0 2px rgba(255,255,255,0.25);"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });

        L.marker(zone.coordinates, { icon: zoneIcon })
          .bindTooltip(`${zone.name} (${zone.riskLevel})`, { direction: 'top' })
          .on('click', () => setSelectedZoneId(zone.id))
          .addTo(group);
      }
    }

    if (showHospitals) {
      for (const h of state.hospitals) {
        const hospIcon = L.divIcon({
          className: 'resq-hosp-pin',
          html: `<div style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:6px;background:#082f49;border:1.5px solid #22d3ee;color:#22d3ee;font-weight:700;font-size:13px;box-shadow:0 2px 10px rgba(0,0,0,0.6);">+</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        L.marker(h.coordinates, { icon: hospIcon })
          .bindPopup(
            `<div style="min-width:190px">
              <div style="font-weight:700;font-size:13px;color:#22d3ee">${h.name}</div>
              <div style="font-size:11px;color:#94a3b8;margin-top:2px">${h.traumaLevel} · ${h.powerStatus}</div>
              <div style="font-size:11px;color:#e2e8f0;margin-top:6px">
                Available Beds: <b>${h.availableBeds} / ${h.totalBeds}</b><br/>
                Helipad: <b>${h.helipadAvailable ? 'Operational' : 'None'}</b>
              </div>
            </div>`
          )
          .addTo(group);
      }
    }

    for (const r of state.routes) {
      if (r.status === 'Accessible' && !showAccessibleRoutes) continue;
      if (r.status !== 'Accessible' && !showBlockedRoutes) continue;

      const color =
        r.status === 'Accessible' ? '#10b981' : r.status === 'Degraded' ? '#f59e0b' : '#ef4444';

      L.polyline(r.path, {
        color,
        weight: r.status === 'Accessible' ? 4 : 3,
        opacity: 0.9,
        dashArray: r.status === 'Accessible' ? undefined : '7 7',
      })
        .bindPopup(
          `<div style="min-width:190px">
            <div style="font-weight:700;font-size:12px;color:#fff">${r.name}</div>
            <div style="font-size:11px;color:${color};margin-top:2px">Status: ${r.status}</div>
            <div style="font-size:11px;color:#e2e8f0;margin-top:6px">
              ${
                r.status === 'Blocked'
                  ? `Blocked: ${r.blockageReason || 'Impassable'}`
                  : `Est. Ambulance Transit: <b>${r.estimatedMinutes} min</b>`
              }
            </div>
          </div>`
        )
        .addTo(group);
    }

    if (showIsolation) {
      for (const c of state.isolationCommunities) {
        const isoIcon = L.divIcon({
          className: 'resq-iso-pin',
          html: `<div style="width:12px;height:12px;transform:rotate(45deg);background:#f59e0b;border:2px solid #040812;"></div>`,
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        });
        L.marker(c.coordinates, { icon: isoIcon })
          .bindPopup(
            `<div style="min-width:190px">
              <div style="font-weight:700;font-size:12px;color:#fbbf24">${c.communityName}</div>
              <div style="font-size:11px;color:#e2e8f0;margin-top:4px">
                Isolation Risk: <b>${c.isolationProbabilityPct}%</b> (${c.hoursUntilIsolation}h)<br/>
                Population: <b>${c.population.toLocaleString()}</b><br/>
                Supply: <b>${c.supplyDispatched ? 'Dispatched' : c.recommendedSupply}</b>
              </div>
            </div>`
          )
          .addTo(group);
      }
    }
  }, [
    state,
    showZones,
    showHospitals,
    showAccessibleRoutes,
    showBlockedRoutes,
    showIsolation,
    selectedZoneId,
    onClearFocusedZone,
  ]);

  const activeZone = state.zones.find((z) => z.id === selectedZoneId) || state.zones[0];

  function focusOnCoordinate(coords: [number, number], zoom = 14) {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView(coords, zoom, { animate: true });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Interactive Tactical GIS Map
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Leaflet command map tracking hazard polygons, trauma hospitals, accessible medical
            corridors, and blocked roads.
          </p>
        </div>

        <button
          onClick={() => focusOnCoordinate(state.centerCoordinates, 12)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 hover:border-cyan-500/50 bg-[#080f1f] text-xs font-medium text-cyan-300 transition-colors self-start cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Recenter Sector</span>
        </button>
      </div>

      {/* Layer Controls */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#080f1f] p-3">
        {[
          { label: 'Affected Zones', active: showZones, toggle: () => setShowZones((v) => !v) },
          { label: 'Hospitals', active: showHospitals, toggle: () => setShowHospitals((v) => !v) },
          {
            label: 'Accessible Routes',
            active: showAccessibleRoutes,
            toggle: () => setShowAccessibleRoutes((v) => !v),
          },
          {
            label: 'Blocked / Degraded Roads',
            active: showBlockedRoutes,
            toggle: () => setShowBlockedRoutes((v) => !v),
          },
          {
            label: 'At-Risk Communities',
            active: showIsolation,
            toggle: () => setShowIsolation((v) => !v),
          },
        ].map((layer) => (
          <button
            key={layer.label}
            type="button"
            onClick={layer.toggle}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layer.active
                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-[#050a16] text-slate-400 hover:text-slate-200'
            }`}
          >
            {layer.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Leaflet Map Container */}
        <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#050a16] overflow-hidden relative min-h-[440px] lg:min-h-[540px]">
          <div ref={mapContainerRef} className="w-full h-full min-h-[440px] lg:min-h-[540px]" />

          {/* Clean Legend */}
          <div className="absolute bottom-3 left-3 z-[400] rounded-lg border border-slate-700/80 bg-[#040812]/90 backdrop-blur px-3 py-2 text-[11px] text-slate-300 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Critical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> High
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Moderate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-emerald-500" /> Accessible Route
            </span>
          </div>
        </div>

        {/* Side Inspector Panel */}
        <div className="lg:col-span-4 space-y-4">
          {/* Active Zone Quick Focus */}
          {activeZone && (
            <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-medium text-cyan-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Selected Zone</span>
                </div>
                <RiskBadge level={activeZone.riskLevel} compact />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  {activeZone.name}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {activeZone.sector} · {activeZone.coordinates[0].toFixed(4)},{' '}
                  {activeZone.coordinates[1].toFixed(4)}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-[#050a16] border border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-400">Flood Depth</div>
                  <div className="font-mono font-semibold text-cyan-300 tabular-nums mt-0.5">
                    {activeZone.floodDepthMeters} m
                  </div>
                </div>
                <div className="rounded-lg bg-[#050a16] border border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-400">Blocked Roads</div>
                  <div className="font-mono font-semibold text-amber-300 tabular-nums mt-0.5">
                    {activeZone.blockedRoads}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => focusOnCoordinate(activeZone.coordinates, 14)}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-500/50 text-xs font-medium text-slate-200 cursor-pointer"
                >
                  Zoom to Zone
                </button>
                <button
                  onClick={() => onNavigate('response')}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  Dispatch Rescue
                </button>
              </div>
            </div>
          )}

          {/* Hospitals List */}
          <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Hospital className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              <span>Operational Hospitals</span>
            </div>
            <div className="space-y-2">
              {state.hospitals.map((h) => (
                <button
                  key={h.id}
                  onClick={() => focusOnCoordinate(h.coordinates, 14)}
                  className="w-full text-left rounded-lg border border-slate-800 bg-[#050a16] hover:border-cyan-500/40 p-2.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-100 truncate">{h.name}</span>
                    <span className="font-mono text-emerald-300 tabular-nums shrink-0">
                      {h.availableBeds} beds
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {h.traumaLevel} · Power: {h.powerStatus}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Route Corridors */}
          <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Route className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              <span>Evacuation & Medical Corridors</span>
            </div>
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {state.routes.map((r) => (
                <button
                  key={r.id}
                  onClick={() => focusOnCoordinate(r.path[0], 13)}
                  className="w-full text-left rounded-lg border border-slate-800 bg-[#050a16] hover:border-slate-600 p-2.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-100 truncate">{r.name}</span>
                    <span
                      className={`font-medium shrink-0 ${
                        r.status === 'Accessible'
                          ? 'text-emerald-300'
                          : r.status === 'Degraded'
                            ? 'text-amber-300'
                            : 'text-red-400'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                    <Navigation className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {r.status === 'Blocked'
                        ? r.blockageReason
                        : `${r.estimatedMinutes} min estimated transit`}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
