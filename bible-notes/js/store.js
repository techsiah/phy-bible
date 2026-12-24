/* Local persistence. Everything here is device-local; Firestore sync lives in
   backend.js. Reading history is mirrored to Firestore when a profile exists. */
import { EVENT } from './config.js';

const P = 'xmas2026';
const KEYS = {
  profile: `${P}.profile.v1`,
  reads: `${P}.reads.v1`,
  milestones: `${P}.milestones.v1`,
  reviews: `${P}.reviews.v1`,
  cache: `${P}.cache.v1`,
  theme: `${P}.theme.v1`,
  font: `${P}.font.v1`,
  legacyTheme: 'bible-notes.theme.v1'
};

/* Kept outside KEYS so clearing app data (logout, reset) does not bring the
   first-visit tour back. */
const TOUR_KEY = `${P}.tour.v1`;

/* Notes were removed from the app. These keys may still exist on older
   devices; they are purged instead of read or written. */
const REMOVED_NOTE_KEYS = [`${P}.notes.v1`, 'bible-notes.notes.v1'];

export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    return false;
  }
}

export function removeKey(key) {
  try { localStorage.removeItem(key); } catch (err) { /* ignore */ }
}

export function loadProfile() {
  const profile = readJSON(KEYS.profile, null);
  if (!profile || typeof profile !== 'object' || !profile.roll) return null;
  return profile;
}

export function saveProfile(profile) {
  return writeJSON(KEYS.profile, profile);
}

export function clearProfile() {
  removeKey(KEYS.profile);
}

export function hasSeenTour() {
  return readJSON(TOUR_KEY, false) === true;
}

export function markTourSeen() {
  writeJSON(TOUR_KEY, true);
}

export function clearData() {
  Object.values(KEYS).forEach((key) => removeKey(key));
  purgeNotes();
}

export function purgeNotes() {
  REMOVED_NOTE_KEYS.forEach((key) => removeKey(key));
}

export function clearDemo() {
  try {
    const doomed = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith('xmas2026.demo.')) doomed.push(key);
    }
    doomed.forEach((key) => localStorage.removeItem(key));
  } catch (err) { /* ignore */ }
}

function validStamp(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

function validInt(value, min, max) {
  if (value == null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function normalizeReads(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, value] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !value || typeof value !== 'object') continue;
    const extraReads = Math.max(0, Number(value.extraReads) || 0);
    const refs = Array.isArray(value.refs)
      ? value.refs.filter((ref) => typeof ref === 'string').map((ref) => ref.slice(0, 120))
      : [];
    const extraReadsAt = Array.isArray(value.extraReadsAt)
      ? value.extraReadsAt.map((ts) => validStamp(ts))
      : [];
    out[key] = {
      planRead: Boolean(value.planRead),
      planReadAt: validStamp(value.planReadAt),
      extraReads,
      refs,
      extraReadsAt,
      counterDone: Boolean(value.counterDone),
      counterAt: validStamp(value.counterAt),
      quizDone: Boolean(value.quizDone),
      quizPoints: validInt(value.quizPoints, 0, 10),
      quizCorrect: validInt(value.quizCorrect, 0, 10),
      quizTotal: validInt(value.quizTotal, 1, 10),
      quizAt: validStamp(value.quizAt),
      updatedAt: validStamp(value.updatedAt)
    };
  }
  return out;
}

export function loadReads() {
  return normalizeReads(readJSON(KEYS.reads, {}));
}

export function saveReads(reads) {
  return writeJSON(KEYS.reads, reads);
}

export function loadMilestones() {
  const raw = readJSON(KEYS.milestones, []);
  return Array.isArray(raw)
    ? [...new Set(raw.filter((n) => Number.isFinite(n)).map(Number))].sort((a, b) => a - b)
    : [];
}

export function saveMilestones(milestones) {
  return writeJSON(KEYS.milestones, milestones);
}

const REVIEW_LIMIT = 5000;

export function normalizeReviews(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [key, value] of Object.entries(raw)) {
    if (!key || !value || typeof value !== 'object') continue;
    out[key] = {
      experience: typeof value.experience === 'string' ? value.experience.slice(0, REVIEW_LIMIT) : '',
      seen: Boolean(value.seen),
      updatedAt: validStamp(value.updatedAt)
    };
  }
  return out;
}

export function loadReviews() {
  return normalizeReviews(readJSON(KEYS.reviews, {}));
}

export function loadReview(key) {
  const all = loadReviews();
  return all[key] || { experience: '', seen: false, updatedAt: null };
}

export function saveReview(key, patch = {}) {
  const all = loadReviews();
  const prev = all[key] || { experience: '', seen: false, updatedAt: null };
  const next = {
    experience: patch.experience !== undefined
      ? String(patch.experience || '').slice(0, REVIEW_LIMIT)
      : prev.experience,
    seen: patch.seen !== undefined ? Boolean(patch.seen) : prev.seen,
    updatedAt: Date.now()
  };
  all[key] = next;
  writeJSON(KEYS.reviews, all);
  return next;
}

export function mergeReviews(raw) {
  const incoming = normalizeReviews(raw);
  const all = loadReviews();
  for (const [key, value] of Object.entries(incoming)) {
    const prev = all[key];
    if (!prev || (value.updatedAt || 0) >= (prev.updatedAt || 0)) all[key] = value;
  }
  writeJSON(KEYS.reviews, all);
  return all;
}

export function loadCache() {
  const cache = readJSON(KEYS.cache, null);
  if (!cache || !Array.isArray(cache.readers)) return null;
  return cache;
}

export function saveCache(cache) {
  return writeJSON(KEYS.cache, cache);
}

export function getTheme() {
  const theme = readJSON(KEYS.theme, null);
  if (theme === 'day' || theme === 'candle') return theme;
  const legacy = readJSON(KEYS.legacyTheme, null);
  return legacy === 'candle' ? 'candle' : 'day';
}

export function setTheme(theme) {
  const next = theme === 'candle' ? 'candle' : 'day';
  writeJSON(KEYS.theme, next);
  return next;
}

export function getFont() {
  const size = Number(readJSON(KEYS.font, 18));
  return Number.isFinite(size) ? Math.min(24, Math.max(15, size)) : 18;
}

export function setFont(size) {
  const next = Math.min(24, Math.max(15, Number(size) || 18));
  writeJSON(KEYS.font, next);
  return next;
}

export function formatDate(ts) {
  const date = new Date(ts);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) return 'Today';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric'
  }).format(date);
}

export function longDate(date) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

export function download(filename, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function copyText(text) {
  if (!text) return false;
  try {
    if (!navigator.clipboard) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.append(helper);
    helper.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (copyErr) { ok = false; }
    helper.remove();
    return ok;
  }
}

export function exportBackup(state) {
  return JSON.stringify({
    app: 'Advent 26',
    version: 3,
    exportedAt: new Date().toISOString(),
    event: EVENT.id,
    profile: state.profile,
    reads: state.reads,
    milestones: state.milestones,
    reviews: loadReviews()
  }, null, 2);
}

export async function importBackup(file) {
  if (file.size > 5 * 1024 * 1024) throw new Error('That backup is too large.');
  const raw = await file.text();
  const data = JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Not an Advent 26 backup.');
  }
  if (!data.reads && !data.profile && !data.milestones) {
    throw new Error('Not an Advent 26 backup.');
  }

  return {
    profile: data.profile && data.profile.roll ? data.profile : null,
    reads: normalizeReads(data.reads || {}),
    milestones: Array.isArray(data.milestones)
      ? [...new Set(data.milestones.filter((n) => Number.isFinite(n)).map(Number))]
      : [],
    reviews: normalizeReviews(data.reviews || {})
  };
}
