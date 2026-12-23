import { AdminItem, Item, ItemComment } from '../types';

const BT_ID_STRICT_REGEX = /^(24|25|26)BT(?!0000)\d{4}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{10}$/;
const PIN_REGEX = /^\d{4}$/;

export function normalizeBtId(raw: string): string {
  return raw.replace(/\s+/g, '').toUpperCase();
}

export function isValidStudentBtId(raw: string): boolean {
  return BT_ID_STRICT_REGEX.test(normalizeBtId(raw));
}

export function isValidEmail(raw: string): boolean {
  return EMAIL_REGEX.test(raw.trim());
}

export function isValidOptionalPhone(raw: string): boolean {
  const value = raw.trim();
  return value === '' || PHONE_REGEX.test(value);
}

export function isValidPin(raw: string): boolean {
  return PIN_REGEX.test(raw.trim());
}

export function getSafeUrl(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function buildMailtoUrl(email: string, subject: string): string {
  const cleanEmail = email.trim();
  if (!cleanEmail) return '';
  return `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(subject)}`;
}

export function formatRelativeTime(isoOrDate: string): string {
  const ts = new Date(isoOrDate).getTime();
  if (Number.isNaN(ts)) return 'Recently';
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDisplayDate(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '—';
  // Handle YYYY-MM-DD without timezone shift
  const ymd = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (ymd) {
    const date = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
  }
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return trimmed;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function toInputDateValue(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  const ymd = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (ymd) return ymd[1];
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayInputDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildItemShareUrl(itemId: string): string {
  const url = new URL(window.location.href);
  url.hash = `item-${encodeURIComponent(itemId)}`;
  return url.toString();
}

export function parseHashRoute(hash: string): { isAdmin: boolean; itemId: string | null } {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean) return { isAdmin: false, itemId: null };
  if (clean.toLowerCase() === 'admin') {
    return { isAdmin: true, itemId: null };
  }
  if (clean.startsWith('item-')) {
    const rawId = clean.slice(5).trim();
    if (!rawId) return { isAdmin: false, itemId: null };
    try {
      return { isAdmin: false, itemId: decodeURIComponent(rawId) };
    } catch {
      return { isAdmin: false, itemId: rawId };
    }
  }
  return { isAdmin: false, itemId: null };
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function sanitizeItem(raw: Partial<Item>): Item {
  const comments: ItemComment[] = Array.isArray(raw.comments)
    ? raw.comments.map((c) => ({
        id: String(c?.id ?? ''),
        name: String(c?.name ?? ''),
        text: String(c?.text ?? ''),
        createdAt: String(c?.createdAt ?? ''),
      }))
    : [];

  return {
    id: String(raw.id ?? ''),
    type: raw.type === 'found' ? 'found' : 'lost',
    title: String(raw.title ?? ''),
    category: String(raw.category ?? 'Other'),
    description: String(raw.description ?? ''),
    location: String(raw.location ?? 'Other'),
    date: String(raw.date ?? ''),
    name: String(raw.name ?? ''),
    email: String(raw.email ?? ''),
    phone: String(raw.phone ?? ''),
    holding: raw.holding === 'with_me' || raw.holding === 'submitted' ? raw.holding : '',
    place: String(raw.place ?? ''),
    department: String(raw.department ?? ''),
    photo: getSafeUrl(String(raw.photo ?? '')),
    status: raw.status === 'returned' || raw.status === 'hidden' ? raw.status : 'open',
    createdAt: String(raw.createdAt ?? ''),
    likes: Number.isFinite(Number(raw.likes)) ? Number(raw.likes) : 0,
    liked: Boolean(raw.liked),
    comments,
  };
}

export function sanitizeAdminItem(raw: Partial<AdminItem>): AdminItem {
  const base = sanitizeItem(raw);
  const adminComments = Array.isArray(raw.comments)
    ? raw.comments.map((c) => ({
        id: String(c?.id ?? ''),
        name: String(c?.name ?? ''),
        text: String(c?.text ?? ''),
        createdAt: String(c?.createdAt ?? ''),
        studentId: String(c?.studentId ?? ''),
      }))
    : [];
  return {
    ...base,
    studentId: String(raw.studentId ?? ''),
    flags: Number.isFinite(Number(raw.flags)) ? Number(raw.flags) : 0,
    comments: adminComments,
  };
}
