/**
 * Storage Repository Layer
 * ------------------------
 * Uses localStorage for the frontend showroom demo.
 * Every method is structured cleanly so it can be replaced
 * with Laravel REST API calls (axios/fetch -> MySQL) without
 * changing page components.
 */

export const STORAGE_KEY = 'gj5_fashion_state_v1';

export interface PersistedState<T> {
  version: number;
  updatedAt: string;
  data: T;
}

export function loadFromStorage<T>(fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as PersistedState<T>;
    if (!parsed || !parsed.data) return fallback;
    return parsed.data;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(data: T): void {
  try {
    const payload: PersistedState<T> = {
      version: 1,
      updatedAt: new Date().toISOString(),
      data,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('Could not persist state to localStorage:', err);
  }
}

export function clearStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
