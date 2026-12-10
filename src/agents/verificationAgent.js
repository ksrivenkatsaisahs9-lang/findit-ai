import { CLAIM_STATUSES } from '../shared/constants.js';

/**
 * Verification Agent (Client-safe):
 * - Generates non-leading ownership verification questions without exposing expected answers.
 * - Never awards verification success for long/non-empty answers.
 * - Only authorized staff can approve claims after reviewing submitted evidence.
 */

const CATEGORY_QUESTIONS = {
  Electronics: [
    'Describe any sticker, engraving, or physical mark not visible in the public listing.',
    'List any accessories, cables, adapters, or protective sleeve items stored with it.',
    'Provide a non-public detail such as the lock screen wallpaper or device serial prefix.',
  ],
  'Wallets & IDs': [
    'Name at least two specific cards, IDs, or passes kept inside.',
    'Describe any unique receipt, loyalty card, or distinguishing wear mark.',
    'Which card is placed in the front or most accessible slot?',
  ],
  Keys: [
    'How many keys are on the ring and what type of fob or access tag is attached?',
    'Describe any carabiner colour, charm, or lanyard attached.',
    'Which building, vehicle, or lock does the primary key belong to?',
  ],
  'Bags & Backpacks': [
    'Name two specific items packed inside the main or front compartment.',
    'Describe any zipper pull, pin, patch, or luggage tag on the exterior.',
    'What brand/model is the bag and where is any visible wear?',
  ],
  'Accessories & Jewelry': [
    'Describe any engraving, hallmark, or scratch on the item.',
    'Specify the size, metal finish, or strap style.',
    'Describe the exact circumstances where you last wore or removed it.',
  ],
  Documents: [
    'What is the full name or reference identifier printed on the document?',
    'What folder, envelope, or sleeve was it kept inside?',
    'How many pages or accompanying forms were with it?',
  ],
  Other: [
    'Describe a unique mark, sticker, or custom detail not visible in the public listing.',
    'What specific contents or attachments were with the item?',
    'Describe the exact spot and circumstances where you last had it.',
  ],
};

export async function generateVerificationQuestions(foundItem) {
  const category = foundItem?.category || 'Other';
  const prompts = CATEGORY_QUESTIONS[category] || CATEGORY_QUESTIONS.Other;

  return {
    engine: 'rule-based',
    questions: prompts.map((prompt, idx) => ({
      id: `vq-${idx + 1}`,
      question: prompt,
      userAnswer: '',
    })),
  };
}

/**
 * Checks whether the claimant provided substantive answers.
 * Does NOT grant approval or pass merely for answer length;
 * missing/empty answers return INSUFFICIENT_EVIDENCE, otherwise UNDER_REVIEW for staff.
 */
export function prepareEvidenceSubmission(questionsWithAnswers) {
  if (!Array.isArray(questionsWithAnswers) || questionsWithAnswers.length === 0) {
    return {
      status: CLAIM_STATUSES.INSUFFICIENT_EVIDENCE,
      summary: 'No ownership evidence submitted.',
    };
  }

  const answeredCount = questionsWithAnswers.filter(
    (q) => String(q.userAnswer || '').trim().length >= 3
  ).length;

  if (answeredCount < 2) {
    return {
      status: CLAIM_STATUSES.INSUFFICIENT_EVIDENCE,
      summary: `Only ${answeredCount}/${questionsWithAnswers.length} questions answered; insufficient evidence for approval.`,
    };
  }

  return {
    status: CLAIM_STATUSES.UNDER_REVIEW,
    summary: `Submitted ${answeredCount}/${questionsWithAnswers.length} ownership responses. Awaiting staff review.`,
  };
}
