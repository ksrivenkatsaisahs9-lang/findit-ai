import { compareColorSignatures } from '../utils/imageUtils.js';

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

function tokenize(text = '') {
  const words = text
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
  const textA = `${itemA.title} ${itemA.description}`;
  const textB = `${itemB.title} ${itemB.description}`;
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

  // Boost when direct raw keywords match
  const rawOverlap = [...tokA.raw].filter((w) => tokB.raw.has(w)).length;
  const rawRatio = rawOverlap / Math.max(1, Math.min(tokA.raw.size, tokB.raw.size));

  const combined = Math.min(1, jaccard * 0.65 + rawRatio * 0.55);
  return { score: Math.round(combined * 100), shared: shared.slice(0, 6) };
}

function computeLocationScore(locA = '', locB = '') {
  const a = locA.toLowerCase().trim();
  const b = locB.toLowerCase().trim();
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
  // Found slightly after lost is ideal
  if (diffHours >= -2 && diffHours <= 48) return 96;
  if (diffHours > 48 && diffHours <= 168) return 80;
  if (diffHours > 168 && diffHours <= 720) return 55;
  if (diffHours < -24) return 20; // Found significantly before reported lost
  return 45;
}

export function scorePairRuleBased(lostItem, foundItem) {
  const textRes = computeTextScore(lostItem, foundItem);
  const categoryScore = lostItem.category === foundItem.category ? 100 : 15;
  const locationScore = computeLocationScore(lostItem.location, foundItem.location);
  const dateScore = computeDateScore(lostItem.date, foundItem.date);
  const imageScore = Math.round(
    compareColorSignatures(lostItem.colorSignature, foundItem.colorSignature) * 100
  );

  // Weighted aggregate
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
    reasons.push(`Visual color signature similarity: ${imageScore}%`);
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

export async function tryAiSemanticMatch(lostItem, foundItem) {
  try {
    const res = await fetch('/api/ai-match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'match',
        lostItem: {
          title: lostItem.title,
          category: lostItem.category,
          description: lostItem.description,
          location: lostItem.location,
          date: lostItem.date,
        },
        foundItem: {
          title: foundItem.title,
          category: foundItem.category,
          description: foundItem.description,
          location: foundItem.location,
          date: foundItem.date,
        },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data && data.mode === 'ai-powered' && typeof data.score === 'number') {
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Matching Agent entry point:
 * Evaluates a newly reported item against all opposite-type open/matched items.
 * Returns matches with score >= threshold (default 52%).
 */
export async function runMatchingAgent(newItem, allItems, existingMatches = [], options = {}) {
  const { threshold = 52, useAiApi = true } = options;
  const targetType = newItem.type === 'lost' ? 'found' : 'lost';

  const candidates = allItems.filter(
    (item) => item.type === targetType && item.status !== 'recovered' && item.id !== newItem.id
  );

  const newMatches = [];

  for (const candidate of candidates) {
    const lostItem = newItem.type === 'lost' ? newItem : candidate;
    const foundItem = newItem.type === 'found' ? newItem : candidate;

    const alreadyExists = existingMatches.some(
      (m) => m.lostItemId === lostItem.id && m.foundItemId === foundItem.id
    );
    if (alreadyExists) continue;

    const base = scorePairRuleBased(lostItem, foundItem);

    // Only call optional AI API for plausible candidates (>= 42%) to save latency/tokens
    let finalResult = base;
    if (useAiApi && base.score >= 42) {
      const aiResult = await tryAiSemanticMatch(lostItem, foundItem);
      if (aiResult) {
        finalResult = {
          score: Math.round(aiResult.score * 0.7 + base.score * 0.3),
          engine: 'ai-powered',
          breakdown: {
            ...base.breakdown,
            text: aiResult.score,
          },
          reasons: Array.isArray(aiResult.reasons) && aiResult.reasons.length > 0
            ? aiResult.reasons
            : base.reasons,
        };
      }
    }

    if (finalResult.score >= threshold) {
      newMatches.push({
        id: `match-${lostItem.id}-${foundItem.id}-${Date.now().toString(36)}`,
        lostItemId: lostItem.id,
        foundItemId: foundItem.id,
        score: finalResult.score,
        engine: finalResult.engine,
        breakdown: finalResult.breakdown,
        reasons: finalResult.reasons,
        createdAt: new Date().toISOString(),
      });
    }
  }

  return newMatches.sort((a, b) => b.score - a.score);
}
