import { CONFIG } from '../src/shared/constants.js';

/**
 * Optional Server-Side AI Adapter (/api/ai-match)
 * - Uses OPENAI_API_KEY strictly on the server (never exposed to browser).
 * - Enforces AbortController request timeout.
 * - Returns { mode: 'rule-based-fallback' } when unconfigured or on provider error.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      mode: 'rule-based-fallback',
      reason: 'OPENAI_API_KEY not configured on server.',
    });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG.AI_REQUEST_TIMEOUT_MS);

  try {
    const { action, lostItem, foundItem } = req.body || {};
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    if (action === 'match') {
      const prompt = `Compare these two Lost & Found reports and return ONLY valid JSON: {"score": <0-100 integer>, "reasons": [<up to 3 short strings>]}.
Lost: ${JSON.stringify({ title: lostItem?.title, category: lostItem?.category, description: lostItem?.description, location: lostItem?.location })}
Found: ${JSON.stringify({ title: foundItem?.title, category: foundItem?.category, description: foundItem?.description, location: foundItem?.location })}`;

      const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          response_format: { type: 'json_object' },
        }),
      });

      if (!aiRes.ok) {
        return res.status(200).json({ mode: 'rule-based-fallback', reason: `Provider HTTP ${aiRes.status}` });
      }
      const data = await aiRes.json();
      const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
      return res.status(200).json({
        mode: 'ai-assisted',
        model,
        score: Math.max(0, Math.min(100, Number(parsed.score) || 50)),
        reasons: Array.isArray(parsed.reasons) ? parsed.reasons.slice(0, 3) : [],
      });
    }

    if (action === 'summarize_evidence') {
      const prompt = `Summarize how well the claimant's answers align with the item report without revealing secret answers. Return JSON: {"summary": "<1-2 concise sentences>"}.
Answers: ${JSON.stringify(req.body?.answers || [])}`;

      const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          response_format: { type: 'json_object' },
        }),
      });

      if (!aiRes.ok) {
        return res.status(200).json({ mode: 'rule-based-fallback' });
      }
      const data = await aiRes.json();
      const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
      return res.status(200).json({
        mode: 'ai-assisted',
        summary: String(parsed.summary || '').slice(0, 300),
      });
    }

    return res.status(400).json({ error: 'UNKNOWN_ACTION' });
  } catch (err) {
    return res.status(200).json({
      mode: 'rule-based-fallback',
      reason: err?.name === 'AbortError' ? 'AI request timed out' : 'AI provider unavailable',
    });
  } finally {
    clearTimeout(timer);
  }
}
