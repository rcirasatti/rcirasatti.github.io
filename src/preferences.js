import { useSyncExternalStore } from 'react';

const listeners = new Set();
const chosen = {};

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function read(key) {
  if (key in chosen) return chosen[key];
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  chosen[key] = value;
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage unavailable: the choice lasts for this visit only
  }
  listeners.forEach((listener) => listener());
}

// A visitor choice kept in localStorage. The prerendered page uses `fallback`,
// and the real value takes over once the page is hydrated.
export function usePreference(key, pick, fallback) {
  const value = useSyncExternalStore(
    subscribe,
    () => pick(read(key)),
    () => fallback,
  );
  return [value, (next) => write(key, next)];
}
