import { compareColorSignatures } from '../utils/imageUtils.js';
import { CONFIG, REPORT_STATUSES } from '../shared/constants.js';

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'is', 'was', 'near', 'inside', 'left', 'found', 'lost',
  'item', 'my', 'i', 'it', 'this', 'that',
]);

const SYNONYMS = {
  laptop: ['macbook', 'notebook', 'computer', 'pc'],
  macbook: ['laptop', 'apple', 'notebook'],
  phone: ['iphone', 'smartphone', 'mobile', 'android', 'pixel', 'galaxy'],
  wallet: ['billfold', 'bifold', 'purse', 'cardholder'],
  headphones: ['earphones', 'airpods', 'earbuds', 'headset', 'sony', 'bose'],
  backpack: ['bag', 'rucksack', 'pack', 'satchel'],
  keys: ['keychain', 'fob', 'keyring', 'carabiner'],
  black: ['dark', 'charcoal', 'space', 'matte'],
  brown: ['chestnut', 'tan', 'leather'],
  navy: ['blue', 'dark'],
};

const pairFeatureCache = new Map();

export function clearMatchingCache() {
  pairFeatureCache.clear();
}

function tokenize(text = '') {
  const words = String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
  const expanded = new Set(words);
  for (const w of words) {
    if (SYNONYMS[w]) {
      for (const syn of SYNONYMS[w]) expanded.add(syn);
    }
  }
  return { raw: new Set(words), expanded };
}

function computeTextScore(itemA, itemB) {
  const textA = `${itemA.title || ''} ${itemA.description || ''}`;
  const textB = `${itemB.title || ''} ${itemB.description || ''}`;
  const tokA = tokenize(textA);
  const tokB = tokenize(textB);

  if (tokA.raw.size === 0 || tokB.raw.size === 0) return { score: 0, shared: [] };

  const shared = [];
  for (const w of tokA.raw) {
    if (tokB.expanded.has(w)) shared.push(w);
  }
  for (const w of tokB.raw) {
    if (tokA.expanded.has(w) && !shared.includes(w)) shared.push(w);
  }

  const unionSize = new Set([...tokA.expanded, ...tokB.expanded]).size;
  const intersectionSize = [...tokA.expanded].filter((w) => tokB.expanded.has(w)).length;
  const jaccard = unionSize > 0 ? intersectionSize / unionSize : 0;

  const rawOverlap = [...tokA.raw].filter((w) => tokB.raw.has(w)).length;
  const rawRatio = rawOverlap / Math.max(1, Math.min(tokA.raw.size, tokB.raw.size));

  const combined = Math.min(1, jaccard * 0.65 + rawRatio * 0.55);
  return { score: Math.round(combined * 100), shared: shared.slice(0, 6) };
}

function computeLocationScore(locA = '', locB = '') {
  const a = String(locA).toLowerCase().trim();
  const b = String(locB).toLowerCase().trim();
  if (!a || !b) return 40;
  if (a === b) return 100;

  const tokA = new Set(a.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2));
  const tokB = new Set(b.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2));
  const overlap = [...tokA].filter((w) => tokB.has(w)).length;
  if (overlap === 0) return 20;
  const ratio = overlap / Math.max(1, Math.min(tokA.size, tokB.size));
  return Math.round(35 + ratio * 60);
}

function computeDateScore(lostDateStr, foundDateStr) {
  if (!lostDateStr || !foundDateStr) return 60;
  const lostMs = new Date(lostDateStr).getTime();
  const foundMs = new Date(foundDateStr).getTime();
  if (Number.isNaN(lostMs) || Number.isNaN(foundMs)) return 60;

  const diffHours = (foundMs - lostMs) / (1000 * 60 * 60);
  if (diffHours >= -2 && diffHours <= 48) return 96;
  if (diffHours > 48 && diffHours <= 168) return 80;
  if (diffHours > 168 && diffHours <= 720) return 55;
  if (diffHours < -24) return 20;
  return 45;
}

export function scorePairRuleBased(lostItem, foundItem) {
  const textRes = computeTextScore(lostItem, foundItem);
  const categoryScore = lostItem.category === foundItem.category ? 100 : 15;
  const locationScore = computeLocationScore(lostItem.location, foundItem.location);
  const dateScore = computeDateScore(lostItem.date || lostItem.occurredAt, foundItem.date || foundItem.occurredAt);
  const imageScore = Math.round(
    compareColorSignatures(lostItem.colorSignature, foundItem.colorSignature) * 100
  );

  const weighted =
    textRes.score * 0.4 +
    categoryScore * 0.2 +
    locationScore * 0.2 +
    dateScore * 0.1 +
    imageScore * 0.1;

  const totalScore = Math.max(12, Math.min(99, Math.round(weighted)));

  const reasons = [];
  if (locationScore >= 85) {
    reasons.push(`Location match: ${foundItem.location}`);
  } else if (locationScore >= 50) {
    reasons.push(`Nearby location zone: ${foundItem.location}`);
  }
  if (textRes.shared.length > 0) {
    reasons.push(`Keyword overlap: ${textRes.shared.join(', ')}`);
  }
  if (categoryScore === 100) {
    reasons.push(`Same category: ${lostItem.category}`);
  }
  if (dateScore >= 85) {
    reasons.push('Timestamp window aligns closely');
  }
  if (imageScore >= 80) {
    reasons.push(`Colour similarity: ${imageScore}%`);
  }

  return {
    score: totalScore,
    engine: 'rule-based',
    breakdown: {
      text: textRes.score,
      category: categoryScore,
      location: locationScore,
      date: dateScore,
      image: imageScore,
    },
    reasons,
  };
}

export async function tryAiSemanticMatch(lostItem, foundItem, { timeoutMs = CONFIG.AI_REQUEST_TIMEOUT_MS, maxRetries = CONFIG.AI_MAX_RETRIES } = {}) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch('/api/ai-match', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'match',
          lostItem: {
            title: lostItem.title,
            category: lostItem.category,
            description: lostItem.description,
            location: lostItem.location,
            date: lostItem.date || lostItem.occurredAt,
          },
          foundItem: {
            title: foundItem.title,
            category: foundItem.category,
            description: foundItem.description,
            location: foundItem.location,
            date: foundItem.date || foundItem.occurredAt,
          },
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.mode === 'ai-assisted' && typeof data.score === 'number') {
        return data;
      }
      return null;
    } catch {
      if (attempt === maxRetries) return null;
      await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;
  async function runner() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runner());
  await Promise.all(workers);
  return results;
}

/**
 * Matching Agent:
 * 1. Pre-filters by campus, opposite type, and unresolved status.
 * 2. Checks pair cache by (reportVersion, modelVersion).
 * 3. Runs optional AI-assisted refinement with bounded concurrency + timeouts.
 */
export async function runMatchingAgent(newItem, allItems, existingMatches = [], options = {}) {
  const {
    threshold = CONFIG.MATCH_THRESHOLD,
    useAiApi = true,
    concurrency = CONFIG.AI_MAX_CONCURRENCY,
  } = options;
  const targetType = newItem.type === 'lost' ? 'found' : 'lost';

  const candidates = allItems.filter(
    (item) =>
      item.id !== newItem.id &&
      item.type === targetType &&
      (!newItem.campusId || !item.campusId || item.campusId === newItem.campusId) &&
      item.status !== REPORT_STATUSES.RECOVERED &&
      item.status !== REPORT_STATUSES.CLOSED
  );

  const pairsToEvaluate = [];
  for (const candidate of candidates) {
    const lostItem = newItem.type === 'lost' ? newItem : candidate;
    const foundItem = newItem.type === 'found' ? newItem : candidate;
    const alreadyExists = existingMatches.some(
      (m) => m.lostItemId === lostItem.id && m.foundItemId === foundItem.id
    );
    if (!alreadyExists) {
      pairsToEvaluate.push({ lostItem, foundItem });
    }
  }

  const evaluated = await runWithConcurrency(pairsToEvaluate, concurrency, async ({ lostItem, foundItem }) => {
    const cacheKey = `${lostItem.id}:v${lostItem.version || 1}:${foundItem.id}:v${foundItem.version || 1}:${CONFIG.MODEL_VERSION}`;
    let base = pairFeatureCache.get(cacheKey);
    if (!base) {
      base = scorePairRuleBased(lostItem, foundItem);
      pairFeatureCache.set(cacheKey, base);
    }

    let finalResult = base;
    if (useAiApi && base.score >= CONFIG.AI_CANDIDATE_FLOOR) {
      const aiResult = await tryAiSemanticMatch(lostItem, foundItem);
      if (aiResult) {
        finalResult = {
          score: Math.round(aiResult.score * 0.7 + base.score * 0.3),
          engine: 'ai-assisted',
          breakdown: { ...base.breakdown, text: aiResult.score },
          reasons:
            Array.isArray(aiResult.reasons) && aiResult.reasons.length > 0
              ? aiResult.reasons
              : base.reasons,
        };
      }
    }

    if (finalResult.score < threshold) return null;

    return {
      id: `match-${lostItem.id}-${foundItem.id}-${Date.now().toString(36)}`,
      campusId: lostItem.campusId || 'campus-north',
      lostItemId: lostItem.id,
      foundItemId: foundItem.id,
      score: finalResult.score,
      engine: finalResult.engine,
      modelVersion: CONFIG.MODEL_VERSION,
      breakdown: finalResult.breakdown,
      reasons: finalResult.reasons,
      createdAt: new Date().toISOString(),
    };
  });

  return evaluated.filter(Boolean).sort((a, b) => b.score - a.score);
}
