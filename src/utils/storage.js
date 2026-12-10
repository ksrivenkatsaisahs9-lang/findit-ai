import {
  INITIAL_ITEMS,
  INITIAL_MATCHES,
  INITIAL_CLAIMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_AGENT_LOGS,
} from '../data/demoData';

const STORAGE_KEY = 'findit_ai_state_v1';

export function getInitialState() {
  return {
    items: INITIAL_ITEMS,
    matches: INITIAL_MATCHES,
    claims: INITIAL_CLAIMS,
    notifications: INITIAL_NOTIFICATIONS,
    agentLogs: INITIAL_AGENT_LOGS,
    aiMode: 'auto', // 'auto' tries /api/ai-match and falls back cleanly to rule-based
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialState();
      saveState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    return {
      ...getInitialState(),
      ...parsed,
    };
  } catch {
    return getInitialState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function resetState() {
  const fresh = getInitialState();
  saveState(fresh);
  return fresh;
}
