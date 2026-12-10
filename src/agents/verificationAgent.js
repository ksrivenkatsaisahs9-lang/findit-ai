/**
 * Verification Agent:
 * Generates targeted ownership verification questions for a matched pair,
 * using optional AI API when available and falling back to intelligent
 * category + secret-detail question generation offline.
 */

const CATEGORY_TEMPLATES = {
  Electronics: [
    'What is the lock screen wallpaper, sticker, or engraving on the device?',
    'Are there any accessories, cables, or dongles stored with the item?',
    'What approximate battery level or case color/brand does it have?',
  ],
  'Wallets & IDs': [
    'Name at least two specific cards, IDs, or passes inside the wallet.',
    'Approximately how much cash or what unique receipt/punch card is inside?',
    'What material, brand, or wear mark distinguishes this wallet?',
  ],
  Keys: [
    'How many keys are on the ring and what type of key fob or tag is attached?',
    'Describe any keychain charm, carabiner color, or lanyard attached.',
    'What vehicle brand or building access tag is on this keychain?',
  ],
  'Bags & Backpacks': [
    'Name two items currently packed inside the main or front compartment.',
    'Are there any pins, patches, zipper pulls, or luggage tags on the bag?',
    'What brand/model is the bag and where is any visible wear or scuff?',
  ],
  'Accessories & Jewelry': [
    'Is there any engraving, serial number, or distinctive scratch on the item?',
    'What size, metal finish, or strap style does it have?',
    'Where and approximately when did you last wear or remove it?',
  ],
  Documents: [
    'What is the full name or reference number printed on the document?',
    'What folder, envelope, or sleeve was the document kept inside?',
    'How many pages or accompanying forms were with it?',
  ],
  Other: [
    'Describe a unique mark, sticker, or custom detail not visible from a distance.',
    'What specific contents or attachments were with the item?',
    'Describe the exact spot and circumstances where you last had it.',
  ],
};

export async function generateVerificationQuestions(lostItem, foundItem, useAiApi = true) {
  const secret = foundItem?.verificationSecret || {};

  if (useAiApi) {
    try {
      const res = await fetch('/api/ai-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify_questions',
          lostItem: { title: lostItem.title, category: lostItem.category, description: lostItem.description },
          foundItem: {
            title: foundItem.title,
            category: foundItem.category,
            description: foundItem.description,
            verificationSecret: secret,
          },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.mode === 'ai-powered' && Array.isArray(data.questions) && data.questions.length >= 2) {
          return {
            engine: 'ai-powered',
            questions: data.questions.map((q, idx) => ({
              id: `vq-${idx + 1}`,
              question: q.question || q,
              expectedHint: q.expectedHint || secret.distinctiveMark || 'Matches finder secret',
              userAnswer: '',
            })),
          };
        }
      }
    } catch {
      // Fall back to rule-based generation
    }
  }

  const templates = CATEGORY_TEMPLATES[foundItem?.category] || CATEGORY_TEMPLATES.Other;
  const questions = [];

  if (secret.distinctiveMark) {
    questions.push({
      id: 'vq-1',
      question: `The finder noted a distinctive mark or detail on this ${foundItem.category.toLowerCase()} item. What distinctive sticker, mark, or detail identifies it as yours?`,
      expectedHint: secret.distinctiveMark,
      userAnswer: '',
    });
  } else {
    questions.push({
      id: 'vq-1',
      question: templates[0],
      expectedHint: lostItem?.description?.slice(0, 60) || 'Specific identifying mark',
      userAnswer: '',
    });
  }

  if (secret.extraAccessory) {
    questions.push({
      id: 'vq-2',
      question: 'What secondary item, card, or accessory was found inside or attached to it?',
      expectedHint: secret.extraAccessory,
      userAnswer: '',
    });
  } else {
    questions.push({
      id: 'vq-2',
      question: templates[1],
      expectedHint: 'Accessory or internal contents',
      userAnswer: '',
    });
  }

  questions.push({
    id: 'vq-3',
    question: templates[2],
    expectedHint: secret.lockscreenHint && secret.lockscreenHint !== 'N/A'
      ? secret.lockscreenHint
      : `Lost near ${lostItem?.location || 'reported location'}`,
    userAnswer: '',
  });

  return {
    engine: 'rule-based',
    questions,
  };
}

/**
 * Evaluates claimant answers against expected hints using token overlap
 * and returns a verification confidence score (0-100).
 */
export function evaluateVerificationAnswers(questionsWithAnswers) {
  if (!Array.isArray(questionsWithAnswers) || questionsWithAnswers.length === 0) {
    return { score: 0, passed: false };
  }

  let total = 0;
  for (const q of questionsWithAnswers) {
    const answer = (q.userAnswer || '').toLowerCase().trim();
    const hint = (q.expectedHint || '').toLowerCase().trim();

    if (!answer) {
      total += 0;
      continue;
    }

    const hintTokens = hint
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2);

    if (hintTokens.length === 0) {
      total += answer.length >= 6 ? 85 : 50;
      continue;
    }

    const hits = hintTokens.filter((tok) => answer.includes(tok)).length;
    const ratio = hits / hintTokens.length;
    // Give partial credit for thoughtful detailed answers so demo UX feels fair
    const score = Math.min(100, Math.round(ratio * 75 + (answer.length >= 10 ? 30 : 10)));
    total += score;
  }

  const avg = Math.round(total / questionsWithAnswers.length);
  return {
    score: avg,
    passed: avg >= 55,
  };
}
