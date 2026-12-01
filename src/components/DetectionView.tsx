import { ChangeEvent, DragEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Cpu,
  Eye,
  Layers,
  Loader2,
  Scan,
  Sparkles,
  Upload,
} from 'lucide-react';
import { SAMPLE_RECON_IMAGES, SampleReconImage } from '../data/samples';
import {
  AnalysisResult,
  CommandCenterState,
  DetectionBox,
  DetectionLabel,
} from '../types/disaster';
import { RiskBadge } from './RiskBadge';

interface DetectionViewProps {
  state: CommandCenterState;
  onAnalysisComplete: (nextState: CommandCenterState) => void;
}

const BOX_COLORS: Record<
  DetectionLabel,
  { border: string; bg: string; labelBg: string; text: string }
> = {
  'Flood Zone': {
    border: 'border-cyan-400',
    bg: 'bg-cyan-400/15',
    labelBg: 'bg-cyan-500 text-slate-950',
    text: 'text-cyan-300',
  },
  'Damaged Building': {
    border: 'border-red-400',
    bg: 'bg-red-500/15',
    labelBg: 'bg-red-500 text-white',
    text: 'text-red-300',
  },
  'Blocked Road': {
    border: 'border-amber-400',
    bg: 'bg-amber-400/15',
    labelBg: 'bg-amber-400 text-slate-950',
    text: 'text-amber-300',
  },
  'Stranded Vehicle': {
    border: 'border-violet-400',
    bg: 'bg-violet-400/15',
    labelBg: 'bg-violet-400 text-slate-950',
    text: 'text-violet-300',
  },
};

async function imageUrlToBase64(url: string): Promise<{ base64: string; mimeType: string }> {
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve({
        base64: String(reader.result || ''),
        mimeType: blob.type || 'image/jpeg',
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function DetectionView({ state, onAnalysisComplete }: DetectionViewProps) {
  const [selectedImageUrl, setSelectedImageUrl] = useState<string>(SAMPLE_RECON_IMAGES[0].url);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [imageName, setImageName] = useState<string>(SAMPLE_RECON_IMAGES[0].title);
  const [sectorName, setSectorName] = useState<string>(SAMPLE_RECON_IMAGES[0].sectorName);
  const [samplePreset, setSamplePreset] = useState<string | undefined>(
    SAMPLE_RECON_IMAGES[0].presetKey
  );

  const [mode, setMode] = useState<'simulated-yolo' | 'gemini-vision'>('simulated-yolo');
  const [autoCommit, setAutoCommit] = useState<boolean>(true);
  const [minConfidence, setMinConfidence] = useState<number>(0.7);
  const [visibleLabels, setVisibleLabels] = useState<Record<DetectionLabel, boolean>>({
    'Flood Zone': true,
    'Damaged Building': true,
    'Blocked Road': true,
    'Stranded Vehicle': true,
  });

  const [analyzing, setAnalyzing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeAnalysis, setActiveAnalysis] = useState<AnalysisResult | null>(
    state.analyses[0] || null
  );
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  function handleSelectSample(sample: SampleReconImage) {
    setErrorMsg(null);
    setSelectedImageUrl(sample.url);
    setImageBase64(null);
    setMimeType('image/jpeg');
    setImageName(sample.title);
    setSectorName(sample.sectorName);
    setSamplePreset(sample.presetKey);
    setSelectedBoxId(null);
  }

  function processUploadedFile(file: File) {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid satellite or drone image file (JPG, PNG, WEBP).');
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setSelectedImageUrl(result);
      setImageBase64(result);
      setMimeType(file.type || 'image/jpeg');
      setImageName(file.name);
      setSectorName(
        file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .slice(0, 32) || 'Uploaded Aerial Sector'
      );
      setSamplePreset(undefined);
      setSelectedBoxId(null);
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processUploadedFile(file);
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processUploadedFile(file);
  }

  async function handleRunDetection() {
    setAnalyzing(true);
    setErrorMsg(null);
    try {
      let payloadBase64 = imageBase64;
      let payloadMime = mimeType;

      if (mode === 'gemini-vision' && !payloadBase64) {
        const converted = await imageUrlToBase64(selectedImageUrl);
        payloadBase64 = converted.base64;
        payloadMime = converted.mimeType;
      }

      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: payloadBase64,
          mimeType: payloadMime,
          imageName,
          sectorName,
          mode,
          commitToDashboard: autoCommit,
          samplePreset,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Analysis failed');
      }

      setActiveAnalysis(data.analysis);
      setSelectedBoxId(data.analysis.boxes?.[0]?.id ?? null);
      onAnalysisComplete(data.state);
    } catch (err) {
      setErrorMsg((err as Error).message || 'Failed to analyze image');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleCommitAnalysis() {
    if (!activeAnalysis || activeAnalysis.committedToDashboard) return;
    setCommitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/analyses/${activeAnalysis.id}/commit`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Commit failed');
      setActiveAnalysis({ ...activeAnalysis, committedToDashboard: true });
      onAnalysisComplete(data);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setCommitting(false);
    }
  }

  const filteredBoxes = useMemo(() => {
    if (!activeAnalysis) return [];
    return activeAnalysis.boxes.filter(
      (b) => b.confidence >= minConfidence && visibleLabels[b.label]
    );
  }, [activeAnalysis, minConfidence, visibleLabels]);

  const selectedBox: DetectionBox | undefined = filteredBoxes.find(
    (b) => b.id === selectedBoxId
  );

  function toggleLabel(label: DetectionLabel) {
    setVisibleLabels((prev) => ({ ...prev, [label]: !prev[label] }));
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            AI Satellite & Drone Detection
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Upload disaster reconnaissance imagery or select a sample frame to detect floods,
            damaged buildings, and blocked roads.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#080f1f] border border-slate-800 rounded-lg self-start">
          <button
            onClick={() => setMode('simulated-yolo')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'simulated-yolo'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
            <span>YOLO v8 + OpenCV (Simulated)</span>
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
            <span>Gemini Vision AI (Live)</span>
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
            <div className="font-semibold text-red-300">Detection Error</div>
            <div className="mt-0.5">{errorMsg}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls & Upload Column */}
        <div className="lg:col-span-5 space-y-5">
          {/* Upload Dropzone */}
          <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-white">
              1. Input Reconnaissance Image
            </h2>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
                dragActive
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-slate-700 hover:border-cyan-500/50 bg-[#050a16]'
              }`}
            >
              <Upload className="w-6 h-6 text-cyan-400 mb-2" aria-hidden="true" />
              <div className="text-xs font-medium text-slate-200">
                Drop satellite or drone image here, or click to browse
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Supports PNG, JPG, WEBP · Instant preview
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {/* Sample Frames */}
            <div>
              <div className="text-xs text-slate-400 mb-2">
                Or select a demonstration reconnaissance frame:
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {SAMPLE_RECON_IMAGES.map((sample) => {
                  const active = selectedImageUrl === sample.url;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleSelectSample(sample)}
                      className={`text-left rounded-lg overflow-hidden border transition-colors cursor-pointer ${
                        active
                          ? 'border-cyan-400 ring-1 ring-cyan-400/50'
                          : 'border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <img
                        src={sample.url}
                        alt={sample.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-16 object-cover"
                      />
                      <div className="p-2 bg-[#050a16]">
                        <div className="text-[11px] font-medium text-slate-200 truncate">
                          {sample.title}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pipeline Parameters */}
          <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-white">
              2. Detection Parameters
            </h2>

            <div>
              <label htmlFor="sector-name-input" className="block text-xs text-slate-400 mb-1.5">
                Target Sector Name
              </label>
              <input
                id="sector-name-input"
                type="text"
                value={sectorName}
                onChange={(e) => setSectorName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#050a16] px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                placeholder="e.g. Harbour Ward 7"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="confidence-slider" className="text-slate-400">
                  Confidence Threshold
                </label>
                <span className="font-mono text-cyan-300 tabular-nums">
                  {Math.round(minConfidence * 100)}%
                </span>
              </div>
              <input
                id="confidence-slider"
                type="range"
                min={0.5}
                max={0.95}
                step={0.05}
                value={minConfidence}
                onChange={(e) => setMinConfidence(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="text-xs text-slate-400 mb-2">Overlay Classes</div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(visibleLabels) as DetectionLabel[]).map((label) => {
                  const active = visibleLabels[label];
                  const colors = BOX_COLORS[label];
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleLabel(label)}
                      className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                        active
                          ? `${colors.border} ${colors.bg} text-slate-100`
                          : 'border-slate-800 bg-[#050a16] text-slate-500'
                      }`}
                    >
                      <span className="truncate">{label}</span>
                      <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={autoCommit}
                onChange={(e) => setAutoCommit(e.target.checked)}
                className="rounded border-slate-600 bg-slate-900 accent-cyan-500"
              />
              <span>Automatically sync results to Dashboard, Map & Reports</span>
            </label>

            <button
              type="button"
              onClick={handleRunDetection}
              disabled={analyzing}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Running Vision Pipeline...</span>
                </>
              ) : (
                <>
                  <Scan className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Run {mode === 'gemini-vision' ? 'Gemini Vision AI' : 'Simulated YOLO + OpenCV'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Interactive Preview & Results Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Interactive Bounding-Box Canvas */}
          <div className="rounded-xl border border-slate-800 bg-[#080f1f] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <Layers className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                <span className="font-medium text-white">{imageName}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-400">{sectorName}</span>
              </div>
              {activeAnalysis && (
                <div className="text-xs font-medium">
                  {activeAnalysis.isSimulated ? (
                    <span className="text-amber-300">Simulated YOLO + OpenCV Output</span>
                  ) : (
                    <span className="text-cyan-300">Live Gemini Vision AI Output</span>
                  )}
                </div>
              )}
            </div>

            <div className="relative bg-[#040812] aspect-[4/3] w-full overflow-hidden">
              <img
                src={selectedImageUrl}
                alt={`Preview of ${imageName}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />

              {/* Detection Bounding Box Overlay */}
              {activeAnalysis &&
                filteredBoxes.map((box) => {
                  const [ymin, xmin, ymax, xmax] = box.bbox;
                  const top = `${ymin / 10}%`;
                  const left = `${xmin / 10}%`;
                  const height = `${Math.max(4, (ymax - ymin) / 10)}%`;
                  const width = `${Math.max(4, (xmax - xmin) / 10)}%`;
                  const colors = BOX_COLORS[box.label];
                  const isSelected = box.id === selectedBoxId;

                  return (
                    <button
                      key={box.id}
                      type="button"
                      onClick={() => setSelectedBoxId(box.id)}
                      style={{ top, left, width, height }}
                      className={`absolute border-2 ${colors.border} ${colors.bg} transition-all cursor-pointer ${
                        isSelected ? 'ring-2 ring-white z-20' : 'z-10 hover:z-20'
                      }`}
                    >
                      <span
                        className={`absolute -top-5 left-0 px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded-t ${colors.labelBg} whitespace-nowrap`}
                      >
                        {box.label} {(box.confidence * 100).toFixed(0)}%
                      </span>
                    </button>
                  );
                })}
            </div>

            {/* Selected Box Detail Bar */}
            {selectedBox && (
              <div className="px-5 py-3 bg-[#050a16] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className={`font-semibold ${BOX_COLORS[selectedBox.label].text}`}>
                    {selectedBox.label}
                  </span>
                  <span className="text-slate-500 mx-2">·</span>
                  <span className="text-slate-300">{selectedBox.notes}</span>
                </div>
                <span className="font-mono text-slate-400 tabular-nums">
                  Confidence {(selectedBox.confidence * 100).toFixed(1)}% · Severity {selectedBox.severity}
                </span>
              </div>
            )}
          </div>

          {/* Detection Summary Card */}
          {activeAnalysis ? (
            <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="font-display text-base font-semibold text-white">
                    Analysis Telemetry
                  </h3>
                  <RiskBadge level={activeAnalysis.overallRisk} />
                </div>

                <button
                  type="button"
                  disabled={activeAnalysis.committedToDashboard || committing}
                  onClick={handleCommitAnalysis}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeAnalysis.committedToDashboard
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 cursor-default'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {activeAnalysis.committedToDashboard
                      ? 'Synced to Dashboard & Map'
                      : committing
                        ? 'Syncing...'
                        : 'Sync to Dashboard'}
                  </span>
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{activeAnalysis.summary}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="rounded-lg border border-slate-800 bg-[#050a16] p-3">
                  <div className="text-[11px] text-slate-400">Affected Area</div>
                  <div className="font-mono text-lg font-bold text-white tabular-nums mt-0.5">
                    {activeAnalysis.affectedAreaKm2} km²
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#050a16] p-3">
                  <div className="text-[11px] text-slate-400">Damaged Bldgs</div>
                  <div className="font-mono text-lg font-bold text-red-300 tabular-nums mt-0.5">
                    {activeAnalysis.damagedBuildingsCount}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#050a16] p-3">
                  <div className="text-[11px] text-slate-400">Flood Zones</div>
                  <div className="font-mono text-lg font-bold text-cyan-300 tabular-nums mt-0.5">
                    {activeAnalysis.floodZonesCount}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#050a16] p-3">
                  <div className="text-[11px] text-slate-400">Blocked Roads</div>
                  <div className="font-mono text-lg font-bold text-amber-300 tabular-nums mt-0.5">
                    {activeAnalysis.blockedRoadsCount}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-[#080f1f] p-6 text-center text-xs text-slate-400">
              Select a sample aerial frame or upload your own satellite/drone photo, then click
              <strong className="text-cyan-300 font-medium"> Run Detection</strong> to inspect
              bounding boxes and sync findings into the Dashboard.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
