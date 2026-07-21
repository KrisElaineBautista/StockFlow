// Deterministic color per name so the same person always gets the same color,
// without needing to store an actual avatar image anywhere.
const COLORS = [
  'bg-indigo-500', 'bg-blue-500', 'bg-emerald-500', 'bg-amber-500',
  'bg-rose-500', 'bg-violet-500', 'bg-cyan-500', 'bg-orange-500',
];

function colorForName(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return COLORS[Math.abs(hash) % COLORS.length];
}

function initialsFor(name = '') {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? '?';
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Avatar({ name, avatarUrl, size = 'h-9 w-9', textSize = 'text-sm', className = '' }) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${size} flex-shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex ${size} flex-shrink-0 items-center justify-center rounded-full font-medium text-white ${colorForName(name)} ${className}`}
    >
      <span className={textSize}>{initialsFor(name)}</span>
    </div>
  );
}
