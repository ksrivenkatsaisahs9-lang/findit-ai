import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  scorePairRuleBased,
  runMatchingAgent,
  clearMatchingCache,
} from '../../src/agents/matchingAgent.js';
import { REPORT_STATUSES } from '../../src/shared/constants.js';

describe('Matching Engine Unit Tests', () => {
  beforeEach(() => {
    clearMatchingCache();
    vi.restoreAllMocks();
  });

  it('scores strong matching lost/found pair above threshold with rule-based engine', () => {
    const lost = {
      id: 'l1',
      type: 'lost',
      title: 'MacBook Pro 14 Space Black',
      category: 'Electronics',
      description: 'Space Black MacBook Pro in navy sleeve',
      location: 'Main Campus Library - 2nd Floor',
      date: '2026-12-09T14:00:00Z',
      colorSignature: [34, 48, 72],
    };
    const found = {
      id: 'f1',
      type: 'found',
      title: 'Apple MacBook Pro 14-inch',
      category: 'Electronics',
      description: 'Dark Space Black MacBook in dark blue sleeve',
      location: 'Main Campus Library - 2nd Floor',
      date: '2026-12-09T15:30:00Z',
      colorSignature: [36, 50, 74],
    };

    const res = scorePairRuleBased(lost, found);
    expect(res.engine).toBe('rule-based');
    expect(res.score).toBeGreaterThanOrEqual(80);
    expect(res.score).toBeLessThanOrEqual(99);
    expect(res.reasons.some((r) => r.includes('Colour similarity'))).toBe(true);
  });

  it('handles missing descriptions, missing dates, and missing color signatures safely', () => {
    const lost = { id: 'l2', type: 'lost', title: 'Keys', category: 'Keys' };
    const found = { id: 'f2', type: 'found', title: 'Honda Keys', category: 'Keys' };

    const res = scorePairRuleBased(lost, found);
    expect(res.score).toBeGreaterThanOrEqual(12);
    expect(res.score).toBeLessThanOrEqual(99);
    expect(res.breakdown.date).toBe(60);
  });

  it('penalizes contradictory category, distant location, and found-far-before-lost timestamps', () => {
    const lost = {
      id: 'l3',
      type: 'lost',
      title: 'Gold Watch',
      category: 'Accessories & Jewelry',
      description: 'Vintage gold wristwatch',
      location: 'North Parking Garage',
      date: '2026-12-10T10:00:00Z',
      colorSignature: [220, 180, 40],
    };
    const found = {
      id: 'f3',
      type: 'found',
      title: 'Blue Backpack',
      category: 'Bags & Backpacks',
      description: 'Nylon school bag',
      location: 'Auditorium Lobby',
      date: '2026-12-01T10:00:00Z',
      colorSignature: [20, 40, 180],
    };

    const res = scorePairRuleBased(lost, found);
    expect(res.score).toBeLessThan(40);
    expect(res.breakdown.category).toBe(15);
    expect(res.breakdown.date).toBe(20);
  });

  it('excludes recovered and closed items and cross-campus items from matching', async () => {
    const newLost = {
      id: 'l4',
      campusId: 'campus-north',
      type: 'lost',
      title: 'Brown Leather Wallet',
      category: 'Wallets & IDs',
      description: 'Brown leather bifold wallet',
      location: 'Central Metro Station',
      date: '2026-12-10T10:00:00Z',
      status: REPORT_STATUSES.OPEN,
    };

    const inventory = [
      {
        id: 'f-rec',
        campusId: 'campus-north',
        type: 'found',
        title: 'Brown Leather Wallet',
        category: 'Wallets & IDs',
        description: 'Brown leather bifold wallet',
        location: 'Central Metro Station',
        date: '2026-12-10T10:30:00Z',
        status: REPORT_STATUSES.RECOVERED,
      },
      {
        id: 'f-other-campus',
        campusId: 'campus-metro',
        type: 'found',
        title: 'Brown Leather Wallet',
        category: 'Wallets & IDs',
        description: 'Brown leather bifold wallet',
        location: 'Central Metro Station',
        date: '2026-12-10T10:30:00Z',
        status: REPORT_STATUSES.OPEN,
      },
    ];

    const matches = await runMatchingAgent(newLost, inventory, [], { useAiApi: false });
    expect(matches).toHaveLength(0);
  });

  it('falls back cleanly to rule-based scoring when AI endpoint fails or times out', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

    const lost = {
      id: 'l5',
      campusId: 'campus-north',
      type: 'lost',
      title: 'Sony WH-1000XM5 Headphones',
      category: 'Electronics',
      description: 'Black Sony wireless headphones in charcoal case',
      location: 'Student Union Food Court',
      date: '2026-12-10T10:00:00Z',
      status: REPORT_STATUSES.OPEN,
    };
    const found = {
      id: 'f5',
      campusId: 'campus-north',
      type: 'found',
      title: 'Black Sony Headphones',
      category: 'Electronics',
      description: 'Black Sony wireless headphones in charcoal case',
      location: 'Student Union Food Court',
      date: '2026-12-10T10:30:00Z',
      status: REPORT_STATUSES.OPEN,
    };

    const matches = await runMatchingAgent(lost, [found], [], { useAiApi: true });
    expect(matches).toHaveLength(1);
    expect(matches[0].engine).toBe('rule-based');
  });
});
