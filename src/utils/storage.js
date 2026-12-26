import { DEFAULT_SENDER } from './defaults.js';

const HISTORY_KEY = 'ai_invoice_history_v1';
const SENDER_KEY = 'ai_invoice_sender_v1';
const THEME_KEY = 'ai_invoice_theme';
const MAX_HISTORY_ITEMS = 50;

function safeGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function loadHistory() {
  const raw = safeGet(HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(items) {
  const trimmed = Array.isArray(items) ? items.slice(0, MAX_HISTORY_ITEMS) : [];
  return safeSet(HISTORY_KEY, JSON.stringify(trimmed));
}

export function upsertHistoryEntry(entry, existingHistory = []) {
  const now = new Date().toISOString();
  const nextEntry = {
    ...entry,
    updatedAt: now,
  };
  const filtered = existingHistory.filter((item) => item.id !== nextEntry.id);
  const nextList = [nextEntry, ...filtered].slice(0, MAX_HISTORY_ITEMS);
  const saved = saveHistory(nextList);
  return { list: nextList, saved };
}

export function removeHistoryEntry(id, existingHistory = []) {
  const nextList = existingHistory.filter((item) => item.id !== id);
  const saved = saveHistory(nextList);
  return { list: nextList, saved };
}

export function clearAllHistory() {
  try {
    window.localStorage.removeItem(HISTORY_KEY);
    return true;
  } catch {
    return false;
  }
}

export function loadSenderProfile() {
  const raw = safeGet(SENDER_KEY);
  if (!raw) return { ...DEFAULT_SENDER };
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? { ...DEFAULT_SENDER, ...parsed }
      : { ...DEFAULT_SENDER };
  } catch {
    return { ...DEFAULT_SENDER };
  }
}

export function saveSenderProfile(profile) {
  return safeSet(SENDER_KEY, JSON.stringify({ ...DEFAULT_SENDER, ...profile }));
}

export function loadThemePreference() {
  const saved = safeGet(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function saveThemePreference(theme) {
  return safeSet(THEME_KEY, theme === 'dark' ? 'dark' : 'light');
}
