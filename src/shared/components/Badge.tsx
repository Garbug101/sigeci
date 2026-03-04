// ============================================================
// SIGECI – Componente Badge reutilizable (estilo formal)
// ============================================================
interface BadgeProps {
  label: string;
  color: 'green' | 'red' | 'yellow' | 'blue' | 'purple' | 'gray' | 'orange' | 'indigo' | 'teal';
  size?: 'sm' | 'md';
}

const colorMap = {
  green:  'bg-emerald-50 text-emerald-700 border border-emerald-200',
  red:    'bg-red-50 text-red-700 border border-red-200',
  yellow: 'bg-amber-50 text-amber-700 border border-amber-200',
  blue:   'bg-sky-50 text-sky-700 border border-sky-200',
  purple: 'bg-violet-50 text-violet-700 border border-violet-200',
  gray:   'bg-gray-100 text-gray-600 border border-gray-200',
  orange: 'bg-orange-50 text-orange-700 border border-orange-200',
  indigo: 'bg-slate-100 text-slate-700 border border-slate-200',
  teal:   'bg-teal-50 text-teal-700 border border-teal-200',
};

export default function Badge({ label, color, size = 'sm' }: BadgeProps) {
  const sizeClass = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-2.5 py-1';
  return (
    <span className={`inline-flex items-center rounded font-medium tracking-wide ${sizeClass} ${colorMap[color]}`}>
      {label}
    </span>
  );
}
