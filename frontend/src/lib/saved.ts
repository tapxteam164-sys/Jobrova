import { useSyncExternalStore } from "react";
import { MAX_SAVED } from "./config";

// Saved jobs live in the visitor's own browser (no login needed).
// Only the job numbers are kept, newest first.
const KEY = "nj_saved";
const listeners = new Set<() => void>();
let cache: number[] | null = null;

function read(): number[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((n): n is number => Number.isInteger(n)) : [];
  } catch {
    return [];
  }
}

function snapshot(): number[] {
  if (cache === null) cache = read();
  return cache;
}

function write(ids: number[]) {
  cache = ids;
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* storage blocked: saving works until the page is closed */
  }
  listeners.forEach((l) => l());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  // Another tab changed the saved jobs
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function toggleSaved(id: number) {
  const current = snapshot();
  write(current.includes(id) ? current.filter((x) => x !== id) : [id, ...current].slice(0, MAX_SAVED));
}

export function removeSaved(ids: number[]) {
  const drop = new Set(ids);
  write(snapshot().filter((x) => !drop.has(x)));
}

export function useSaved() {
  const ids = useSyncExternalStore(subscribe, snapshot, () => []);
  return { ids, count: ids.length, isSaved: (id: number) => ids.includes(id), toggle: toggleSaved };
}
