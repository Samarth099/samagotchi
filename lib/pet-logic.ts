export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type FeedEntry = { url: string; at: string };

export type PersistedState = {
  createdAt: string;
  lastFedAt: string | null;
  feeds: FeedEntry[];
};

const STORAGE_KEY = "samagotchi-v1";
const LEGACY_STORAGE_KEY = "design-tamagotchi-v1";
const MAX_FEEDS = 40;

function parsePersisted(raw: string): PersistedState | null {
  try {
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed.createdAt || !Array.isArray(parsed.feeds)) return null;
    return {
      createdAt: parsed.createdAt,
      lastFedAt: parsed.lastFedAt ?? null,
      feeds: parsed.feeds.slice(0, MAX_FEEDS),
    };
  } catch {
    return null;
  }
}

export function defaultState(): PersistedState {
  return {
    createdAt: new Date().toISOString(),
    lastFedAt: null,
    feeds: [],
  };
}

export function loadState(): PersistedState | null {
  if (typeof window === "undefined") return null;
  const primary = localStorage.getItem(STORAGE_KEY);
  if (primary) {
    const s = parsePersisted(primary);
    if (s) return s;
  }
  const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
  if (legacy) {
    const s = parsePersisted(legacy);
    if (s) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      return s;
    }
  }
  return null;
}

export function saveState(state: PersistedState): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearState(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(LEGACY_STORAGE_KEY);
}

export function isAllowedDesignUrl(raw: string): boolean {
  let u: URL;
  try {
    const trimmed = raw.trim();
    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    u = new URL(withProto);
  } catch {
    return false;
  }

  const host = u.hostname.toLowerCase();
  const allowed = new Set([
    "twitter.com",
    "www.twitter.com",
    "mobile.twitter.com",
    "m.twitter.com",
    "x.com",
    "www.x.com",
    "instagram.com",
    "www.instagram.com",
  ]);
  return allowed.has(host);
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** Reference instant for the weekly window: last feed, or account creation. */
export function referenceInstant(state: PersistedState): number {
  const fed = state.lastFedAt ? Date.parse(state.lastFedAt) : NaN;
  if (!Number.isNaN(fed)) return fed;
  return Date.parse(state.createdAt);
}

export function deadlineAt(state: PersistedState): number {
  return referenceInstant(state) + WEEK_MS;
}

export function isDead(state: PersistedState, now: number): boolean {
  return now >= deadlineAt(state);
}

export type Vitality = "thriving" | "ok" | "hungry" | "critical";

export function vitality(state: PersistedState, now: number): Vitality {
  if (isDead(state, now)) return "critical";
  const msLeft = deadlineAt(state) - now;
  const daysLeft = msLeft / (24 * 60 * 60 * 1000);
  if (daysLeft > 4) return "thriving";
  if (daysLeft > 2) return "ok";
  if (daysLeft > 1) return "hungry";
  return "critical";
}

export function feed(
  state: PersistedState,
  url: string,
  now: Date = new Date()
): PersistedState {
  const at = now.toISOString();
  const entry: FeedEntry = { url: normalizeUrl(url), at };
  const feeds = [entry, ...state.feeds].slice(0, MAX_FEEDS);
  return {
    ...state,
    lastFedAt: at,
    feeds,
  };
}
