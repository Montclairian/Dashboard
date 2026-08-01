import { getStore } from '@netlify/blobs'

export const MIN_MINUTES_BETWEEN_RUNS = 20

async function callClaudeWithSearch(prompt, maxSearches) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
      tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: maxSearches }],
    }),
  })
  if (!res.ok) throw new Error(`Anthropic API error ${res.status}`)
  const data = await res.json()
  const text = data.content
    .map((block) => (block.type === 'text' ? block.text : ''))
    .filter(Boolean)
    .join('\n')
  return text
}

function parseJsonLoose(text) {
  const cleaned = text.replace(/```json|```/g, '').trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/)
    if (match) {
      try { return JSON.parse(match[0]) } catch { /* noop */ }
    }
    return null
  }
}

async function fetchPsaFirearms() {
  const prompt = `Search Palmetto State Armory's (palmettostatearmory.com) website for today's current deals or ` +
    `sale-priced items. ONLY include complete firearms (whole guns) that are on sale. Do NOT include ammunition, ` +
    `optics, magazines, accessories, parts, or anything that is not a complete firearm. Give up to 5 short bullet ` +
    `highlights. Respond ONLY with JSON, no preamble, no markdown fences, in exactly this shape: ` +
    `{"highlights": ["short highlight 1"]}. Keep each highlight under 15 words.`
  try {
    const raw = await callClaudeWithSearch(prompt, 2)
    const parsed = parseJsonLoose(raw)
    return parsed?.highlights || []
  } catch (e) {
    console.error('fetchPsaFirearms FAILED:', e)
    return []
  }
}

// Cheap, fast check -- just reads the cache, no AI calls. Safe to call from
// a regular (non-background) function that must respond in under 10s.
export async function getCooldownStatus() {
  const store = getStore('daily-dashboard')
  const existing = await store.get('latest-digest', { type: 'json' })
  if (!existing?.generatedAt) return { inCooldown: false, existing: null }

  const ageMinutes = (Date.now() - new Date(existing.generatedAt).getTime()) / 60000
  if (ageMinutes < MIN_MINUTES_BETWEEN_RUNS) {
    return {
      inCooldown: true,
      minutesLeft: Math.ceil(MIN_MINUTES_BETWEEN_RUNS - ageMinutes),
      existing,
    }
  }
  return { inCooldown: false, existing }
}

// The slow part (can take 30-60+ seconds). Only ever called from the
// background function, which has a 15-minute execution budget instead of
// the normal 10-second limit.
export async function buildDigest() {
  const psaFirearms = await fetchPsaFirearms()

  const digest = {
    generatedAt: new Date().toISOString(),
    psaFirearms,
  }

  try {
    const store = getStore('daily-dashboard')
    await store.setJSON('latest-digest', digest)
  } catch (e) {
    console.error('buildDigest: FAILED to write to blob store:', e)
    throw e
  }
  return digest
}
