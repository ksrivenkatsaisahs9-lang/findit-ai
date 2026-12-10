/**
 * Optional Vercel Serverless Function for AI-powered semantic matching
 * and ownership verification question generation.
 *
 * Set OPENAI_API_KEY in Vercel Environment Variables to enable AI-powered mode.
 * Without an API key, returns { mode: 'fallback' } so the frontend uses its
 * deterministic rule-based engine cleanly.
 */

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      mode: 'fallback',
      reason: 'OPENAI_API_KEY not configured on server; using rule-based engine.',
    });
  }

  try {
    const { action, lostItem, foundItem } = req.body || {};

    if (action === 'match') {
      const prompt = `Compare these two Lost & Found reports and return ONLY valid JSON: {"score": <0-100 integer>, "reasons": [<up to 3 short strings>]}.
Lost: ${JSON.stringify(lostItem)}
Found: ${JSON.stringify(foundItem)}`;

      const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          response_format: { type: 'json_object' },
        }),
      });

      if (!aiRes.ok) {
        return res.status(200).json({ mode: 'fallback' });
      }
      const data = await aiRes.json();
      const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
      return res.status(200).json({
        mode: 'ai-powered',
        score: Number(parsed.score) || 50,
        reasons: Array.isArray(parsed.reasons) ? parsed.reasons : [],
      });
    }

    if (action === 'verify_questions') {
      const prompt = `Generate 3 concise ownership verification questions for a Lost & Found claim based on the found item's secret details. Return ONLY valid JSON: {"questions": [{"question": "...", "expectedHint": "..."}]}.
Lost: ${JSON.stringify(lostItem)}
Found: ${JSON.stringify(foundItem)}`;

      const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          response_format: { type: 'json_object' },
        }),
      });

      if (!aiRes.ok) {
        return res.status(200).json({ mode: 'fallback' });
      }
      const data = await aiRes.json();
      const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
      return res.status(200).json({
        mode: 'ai-powered',
        questions: Array.isArray(parsed.questions) ? parsed.questions : [],
      });
    }

    return res.status(400).json({ error: 'Unknown action' });
  } catch {
    return res.status(200).json({ mode: 'fallback' });
  }
}
