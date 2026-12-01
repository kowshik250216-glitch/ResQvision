import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { RiskLevel } from '../types/disaster';

interface RiskBadgeProps {
  level: RiskLevel;
  compact?: boolean;
}

const STYLES: Record<
  RiskLevel,
  { text: string; border: string; bg: string; Icon: typeof ShieldAlert }
> = {
  Critical: {
    text: 'text-red-300',
    border: 'border-red-500/35',
    bg: 'bg-red-500/10',
    Icon: ShieldAlert,
  },
  High: {
    text: 'text-amber-300',
    border: 'border-amber-500/35',
    bg: 'bg-amber-500/10',
    Icon: AlertTriangle,
  },
  Moderate: {
    text: 'text-cyan-300',
    border: 'border-cyan-500/35',
    bg: 'bg-cyan-500/10',
    Icon: Info,
  },
  Low: {
    text: 'text-emerald-300',
    border: 'border-emerald-500/35',
    bg: 'bg-emerald-500/10',
    Icon: CheckCircle2,
  },
};

export function RiskBadge({ level, compact = false }: RiskBadgeProps) {
  const cfg = STYLES[level];
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border ${cfg.border} ${cfg.bg} ${cfg.text} ${
        compact ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-medium'
      } whitespace-nowrap shrink-0`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{level}</span>
    </span>
  );
}
