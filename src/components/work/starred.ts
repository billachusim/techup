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
  write(on ? [...ids, id] : ids.filter((x) => x !== id));
  return on;
}
