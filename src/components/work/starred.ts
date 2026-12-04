import { useSyncExternalStore } from "react";

// Starred conversations, like Slack's "Starred" section. Kept on this device for now
// (localStorage), so starring is instant and works offline.
const KEY = "tfwork.starred";
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    const raw =
      typeof window === "undefined" ? null : localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : [];
    cache = Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(ids: string[]) {
  cache = ids;
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* storage full or blocked: keep the in-memory list */
  }
  listeners.forEach((l) => l());
}

const EMPTY: string[] = [];

export function useStarred(): string[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          cache = null;
          l();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", onStorage);
      };
    },
    read,
    () => EMPTY,
  );
}

export function isStarred(id: string) {
  return read().includes(id);
}

export function toggleStar(id: string): boolean {
  const ids = read();
  const on = !ids.includes(id);
  if (on) removeFromSections(id);
  write(on ? [...ids, id] : ids.filter((x) => x !== id));
  return on;
}

// Custom sidebar sections ("Move to New Section", like Slack), also kept on this device.
export type Section = { id: string; name: string; ids: string[] };
const SKEY = "tfwork.sections";
const sListeners = new Set<() => void>();
let sCache: Section[] | null = null;
const NO_SECTIONS: Section[] = [];

function readSections(): Section[] {
  if (sCache) return sCache;
  try {
    const raw =
      typeof window === "undefined" ? null : localStorage.getItem(SKEY);
    const v = raw ? JSON.parse(raw) : [];
    sCache = Array.isArray(v) ? v : [];
  } catch {
    sCache = [];
  }
  return sCache;
}

function writeSections(v: Section[]) {
  sCache = v.filter((s) => s.ids.length > 0);
  try {
    localStorage.setItem(SKEY, JSON.stringify(sCache));
  } catch {
    /* keep in memory */
  }
  sListeners.forEach((l) => l());
}

export function useSections(): Section[] {
  return useSyncExternalStore(
    (l) => {
      sListeners.add(l);
      return () => sListeners.delete(l);
    },
    readSections,
    () => NO_SECTIONS,
  );
}

/** Moves a chat into a section (creating it when `name` is new), out of any other section and Starred. */
export function moveToSection(convId: string, name: string) {
  const clean = name.trim().slice(0, 40);
  if (!clean) return;
  const rest = readSections().map((s) => ({
    ...s,
    ids: s.ids.filter((x) => x !== convId),
  }));
  const hit = rest.find((s) => s.name.toLowerCase() === clean.toLowerCase());
  if (hit) hit.ids.push(convId);
  else rest.push({ id: `s${Date.now()}`, name: clean, ids: [convId] });
  if (read().includes(convId)) write(read().filter((x) => x !== convId));
  writeSections(rest);
}

export function removeFromSections(convId: string) {
  writeSections(
    readSections().map((s) => ({
      ...s,
      ids: s.ids.filter((x) => x !== convId),
    })),
  );
}

export function sectionOf(convId: string): Section | undefined {
  return readSections().find((s) => s.ids.includes(convId));
}
