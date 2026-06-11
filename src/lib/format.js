// Presentation helpers shared across the dashboard.
//
// The API stores role/status as lowercase enums (admin/editor/viewer,
// active/invited/suspended); the UI shows them capitalised. These maps and
// helpers keep that translation in one place, ported from the original design.

export const ROLES = [
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' },
];

export const STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'invited', label: 'Invited' },
  { value: 'suspended', label: 'Suspended' },
];

export function cap(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const AVATAR_PALETTE = [
  ['#E3EEE8', '#1E5C47'],
  ['#EAE6F2', '#4A3A6B'],
  ['#F2E9E0', '#7A4A21'],
  ['#E2EBF2', '#34506B'],
  ['#F2E5EA', '#6B3450'],
];

export function nameInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] || '';
  const second = parts[1] ? parts[1][0] : '';
  return (first + second).toUpperCase();
}

// Stable pseudo-random palette pick from a seed string (matches the design's
// hashing so the same name always gets the same colour).
export function avatarColors(seed) {
  const s = seed || '';
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash + s.charCodeAt(i)) % 9973;
  const [bg, fg] = AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
  return { bg, fg };
}

const STATUS_STYLE = {
  active: { dot: '#1E7A53', bg: '#E4F0E9', fg: '#175C40' },
  invited: { dot: '#A87514', bg: '#F6EDD8', fg: '#7A5610' },
  suspended: { dot: '#B3402E', bg: '#F7E7E4', fg: '#8E3325' },
};

export function statusStyle(status) {
  return STATUS_STYLE[status] || STATUS_STYLE.active;
}

// Initials for the signed-in user, derived from their email local-part.
export function emailInitials(email) {
  const local = (email || '').split('@')[0] || '';
  const letters = local.replace(/[^a-zA-Z]/g, '');
  if (letters.length >= 2) return (letters[0] + letters[1]).toUpperCase();
  if (letters.length === 1) return letters[0].toUpperCase();
  return (email || '?').slice(0, 2).toUpperCase();
}
