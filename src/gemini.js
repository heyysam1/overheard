// Gemini generateContent client. The API key is passed in per call (server
// env key for residents, visitor BYOK key for Talk) and is never stored,
// logged, or echoed by this module.

export class GeminiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export function createGeminiClient({ model, timeoutMs, fetchImpl = fetch }) {
  return {
    async generate({ apiKey, systemPrompt, transcript, maxOutputTokens = 220 }) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const contents = transcript.map((m) => ({
        role: m.role, // 'user' | 'model'
        parts: [{ text: m.text }],
      }));
      let response;
      try {
        response = await fetchImpl(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              maxOutputTokens,
              temperature: 0.9,
            },
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (err) {
        throw new GeminiError(
          err && err.name === 'TimeoutError' ? 'The AI took too long to reply.' : 'Could not reach the AI provider.',
          0,
        );
      }
      if (!response.ok) {
        // Do not include the provider body: it can echo request details.
        if (response.status === 429) {
          throw new GeminiError('The AI provider rate limit was hit. Try again in a bit.', 429);
        }
        if (response.status === 400 || response.status === 401 || response.status === 403) {
          throw new GeminiError('The AI provider rejected the API key or request.', response.status);
        }
        throw new GeminiError('The AI provider returned an error.', response.status);
      }
      const data = await response.json().catch(() => null);
      const text = data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim();
      if (!text) throw new GeminiError('The AI returned an empty reply.', 502);
      return text;
    },
  };
}
