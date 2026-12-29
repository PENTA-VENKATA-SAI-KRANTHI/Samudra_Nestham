import { useEffect, useState } from 'react';
const KEY = 'samudra-nestham-voice-v1';
export const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export function useStore(initial) {
  const [s, set] = useState(() => ({ ...initial, ...load() }));
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: keep going without saving */ } }, [s]);
  return [s, patch => set(o => ({ ...o, ...(typeof patch === 'function' ? patch(o) : patch) }))];
}
