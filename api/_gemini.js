const MODEL_CANDIDATES = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen']
const RETRYABLE_STATUSES = new Set([404, 429, 500, 502, 503, 504])

/**
 * Call Gemini generateContent API with JSON response mode on the server.
 * Tries fast/available Flash models in order on 404/503/429/timeout.
 */
export async function callGeminiJson({ apiKey, systemPrompt, userText, temperature = 0.1 }) {
  let lastError = null

  for (const model of MODEL_CANDIDATES) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [
            {
              role: 'user',
              parts: [{ text: userText }],
            },
          ],
          generationConfig: {
            temperature,
            responseMimeType: 'application/json',
          },
        }),
      })

      if (RETRYABLE_STATUSES.has(response.status)) {
        const errBody = await response.text().catch(() => '')
        lastError = new Error(
          `Gemini ${model} HTTP ${response.status}: ${errBody.slice(0, 120)}`
        )
        continue
      }

      if (!response.ok) {
        const errBody = await response.text().catch(() => '')
        throw new Error(`Gemini API HTTP ${response.status} (${model}): ${errBody.slice(0, 160)}`)
      }

      const payload = await response.json()
      const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text
      if (!rawText) {
        lastError = new Error(`Empty Gemini response from ${model}`)
        continue
      }

      return { parsed: JSON.parse(rawText), model }
    } catch (err) {
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
        lastError = new Error(`Gemini ${model} timed out after 8s`)
        continue
      }
      throw err
    }
  }

  throw lastError || new Error('No available Gemini model succeeded')
}
