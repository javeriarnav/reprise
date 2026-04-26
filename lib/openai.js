/**
 * OpenAI Vision API helper — checks review screenshots for authenticity.
 */

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions'

/**
 * Check whether a screenshot looks like a genuine Google/platform review.
 * Returns { isReal: boolean, confidence: number (0-1), reason: string }
 *
 * @param {Buffer} imageBuffer - Raw image bytes
 * @param {string} mimeType    - e.g. 'image/jpeg'
 */
export async function checkScreenshot(imageBuffer, mimeType = 'image/jpeg') {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY not configured.')

  const base64 = imageBuffer.toString('base64')
  const dataUrl = `data:${mimeType};base64,${base64}`

  const payload = {
    model: 'gpt-4o',
    max_tokens: 300,
    messages: [
      {
        role: 'system',
        content: `You are a screenshot verification assistant. Your job is to determine whether an image is a genuine review screenshot from Google Maps, Google Reviews, or a similar review platform.

Respond ONLY with valid JSON in this exact format (no markdown, no explanation):
{"isReal": true, "confidence": 0.95, "reason": "one-sentence explanation"}

Guidelines:
- isReal: true if it looks like a genuine review platform screenshot
- confidence: 0.0 to 1.0 (how sure you are)
- reason: one short sentence explaining your decision
- Mark false if it's a chat screenshot, photo of something unrelated, blurry/cropped fake, or clearly fabricated`,
      },
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: dataUrl, detail: 'low' },
          },
          {
            type: 'text',
            text: 'Is this a genuine review screenshot? Respond only with the JSON.',
          },
        ],
      },
    ],
  }

  const res = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30000),
  })

  const data = await res.json()
  if (!res.ok) {
    throw new Error(`OpenAI error ${res.status}: ${data?.error?.message || JSON.stringify(data)}`)
  }

  const text = data.choices?.[0]?.message?.content?.trim() || ''
  try {
    return JSON.parse(text)
  } catch {
    return { isReal: false, confidence: 0, reason: `Could not parse AI response: ${text.slice(0, 100)}` }
  }
}
