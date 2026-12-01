import { useMemo, useState } from 'react';
import { Download, FileJson, FileSpreadsheet } from 'lucide-react';
import { buildCsvReport, buildGeoJsonReport } from '../data/samples';
import { CommandCenterState, RiskLevel } from '../types/disaster';

interface ReportsViewProps {
  state: CommandCenterState;
}

export function ReportsView({ state }: ReportsViewProps) {
  const [format, setFormat] = useState<'csv' | 'geojson'>('csv');
  const [riskFilter, setRiskFilter] = useState<RiskLevel | 'All'>('All');
  const [includeHospitals, setIncludeHospitals] = useState(true);
  const [includeRoutes, setIncludeRoutes] = useState(true);
  const [includeIsolation, setIncludeIsolation] = useState(true);
  const [includeDispatches, setIncludeDispatches] = useState(true);
  const [lastDownloaded, setLastDownloaded] = useState<string | null>(null);

  const csvContent = useMemo(
    () => buildCsvReport(state, riskFilter, includeDispatches, includeIsolation),
    [state, riskFilter, includeDispatches, includeIsolation]
  );

  const geoJsonContent = useMemo(
    () =>
      JSON.stringify(
        buildGeoJsonReport(state, riskFilter, includeHospitals, includeRoutes, includeIsolation),
        null,
        2
      ),
    [state, riskFilter, includeHospitals, includeRoutes, includeIsolation]
  );

  function downloadFile(content: string, filename: string, mimeType: string) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setLastDownloaded(filename);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Operational Reports & GIS Exports
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Generate and download structured CSV ledgers and GeoJSON feature collections reflecting
            current dashboard and AI detection state.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadFile(
                csvContent,
                `resqvision-${state.scenarioId}-report.csv`,
                'text/csv;charset=utf-8;'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadFile(
                geoJsonContent,
                `resqvision-${state.scenarioId}.geojson`,
                'application/geo+json;charset=utf-8;'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download GeoJSON</span>
          </button>
        </div>
      </div>

      {lastDownloaded && (
        <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          Exported <span className="font-mono font-semibold">{lastDownloaded}</span> successfully.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Configuration Panel */}
        <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#080f1f] p-5 space-y-5">
          <div>
            <h2 className="font-display text-sm font-semibold text-white">Export Parameters</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize layers and risk filters before downloading.
            </p>
          </div>

          <div>
            <div className="text-xs text-slate-400 mb-2">Preview Format</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormat('csv')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                  format === 'csv'
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-[#050a16] text-slate-400'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                <span>CSV Table</span>
              </button>
              <button
                type="button"
                onClick={() => setFormat('geojson')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                  format === 'geojson'
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-[#050a16] text-slate-400'
                }`}
              >
                <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
                <span>GeoJSON GIS</span>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="report-risk-filter" className="block text-xs text-slate-400 mb-1.5">
              Zone Risk Filter
            </label>
            <select
              id="report-risk-filter"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as RiskLevel | 'All')}
              className="w-full rounded-lg border border-slate-700 bg-[#050a16] px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
            >
              <option value="All">All Risk Tiers</option>
              <option value="Critical">Critical Only</option>
              <option value="High">High Only</option>
              <option value="Moderate">Moderate Only</option>
              <option value="Low">Low Only</option>
            </select>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="text-xs text-slate-400">Included Data Layers</div>
            <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={includeIsolation}
                onChange={(e) => setIncludeIsolation(e.target.checked)}
                className="accent-cyan-500"
              />
              <span>Community Isolation Predictions</span>
            </label>

            {format === 'csv' ? (
              <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDispatches}
                  onChange={(e) => setIncludeDispatches(e.target.checked)}
                  className="accent-cyan-500"
                />
                <span>Emergency Dispatch Queue</span>
              </label>
            ) : (
              <>
                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeHospitals}
                    onChange={(e) => setIncludeHospitals(e.target.checked)}
                    className="accent-cyan-500"
                  />
                  <span>Hospital Facilities (Point Features)</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeRoutes}
                    onChange={(e) => setIncludeRoutes(e.target.checked)}
                    className="accent-cyan-500"
                  />
                  <span>Evacuation Routes (LineString Features)</span>
                </label>
              </>
            )}
          </div>
        </div>

        {/* Live Output Inspector */}
        <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#080f1f] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between text-xs">
            <span className="font-medium text-white">
              {format === 'csv' ? 'CSV Report Preview' : 'GeoJSON FeatureCollection Preview'}
            </span>
            <span className="font-mono text-slate-400 tabular-nums">
              {format === 'csv'
                ? `${csvContent.split('\n').length} rows`
                : `${geoJsonContent.length.toLocaleString()} bytes`}
            </span>
          </div>
          <pre className="p-5 bg-[#040812] text-[11px] font-mono text-cyan-200/90 overflow-x-auto max-h-[460px] leading-relaxed">
            {format === 'csv' ? csvContent : geoJsonContent}
          </pre>
        </div>
      </div>
    </div>
  );
}
