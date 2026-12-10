import { getDemoInitialState } from '../data/demoData.js';

const PREFS_KEY = 'findit_prefs_v1';
const DEMO_KEY = 'findit_demo_state_v1';

export function loadPreferences() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ok: true, data: { aiMode: 'auto' }, error: null };
    const parsed = JSON.parse(raw);
    return { ok: true, data: { aiMode: parsed?.aiMode === 'offline' ? 'offline' : 'auto' }, error: null };
  } catch (err) {
    return { ok: false, data: { aiMode: 'auto' }, error: `Preferences storage unreadable: ${err.message}` };
  }
}

export function savePreferences(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ aiMode: prefs.aiMode }));
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: `Could not save preferences: ${err.message}` };
  }
}

export function loadDemoState() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (!raw) {
      const initial = getDemoInitialState();
      const saveRes = saveDemoState(initial);
      return { ok: saveRes.ok, data: initial, error: saveRes.error, corrupted: false };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items) || !Array.isArray(parsed.matches)) {
      const recovered = getDemoInitialState();
      saveDemoState(recovered);
      return {
        ok: false,
        data: recovered,
        error: 'Corrupt demo storage detected; reset to clean fictional demo state.',
        corrupted: true,
      };
    }
    return { ok: true, data: { ...getDemoInitialState(), ...parsed }, error: null, corrupted: false };
  } catch (err) {
    const recovered = getDemoInitialState();
    return {
      ok: false,
      data: recovered,
      error: `Failed to parse demo storage (${err.message}); loaded fresh fictional demo state.`,
      corrupted: true,
    };
  }
}

export function saveDemoState(state) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(state));
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: `Browser storage write failed: ${err.message}` };
  }
}

export function resetDemoState() {
  const fresh = getDemoInitialState();
  const res = saveDemoState(fresh);
  return { data: fresh, error: res.error };
}
