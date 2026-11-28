// [ClaimSense] Deps: Node fetch, zod | Purpose: Calls Google Gemini API with PDF/image inlineData, JSON mode, Zod check, and 1 retry.
const env = require('../../config/env');
const logger = require('../../utils/logger');

function extractJsonText(rawText) {
  const trimmed = (rawText || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function toGeminiParts(userContent) {
  if (!Array.isArray(userContent)) {
    return [{ text: String(userContent) }];
  }
  return userContent.map((block) => {
    if (block.type === 'document' || block.type === 'image') {
      return {
        inlineData: {
          mimeType: block.source.media_type,
          data: block.source.data
        }
      };
    }
    return { text: block.text || '' };
  });
}

/**
 * Calls Google Gemini generateContent API with PDF/image inlineData + text,
 * enforces JSON output, validates with Zod, and retries once on invalid output.
 */
async function callGeminiStructured({
  systemPrompt,
  userContent,
  schema,
  maxTokens = 4096
}) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

  let totalInput = 0;
  let totalOutput = 0;
  let lastError = null;
  const baseParts = toGeminiParts(userContent);

  for (let attempt = 1; attempt <= 2; attempt++) {
    const parts =
      attempt === 1
        ? baseParts
        : [
            ...baseParts,
            {
              text: `Your previous JSON response failed schema validation: ${lastError}. Return ONLY valid JSON matching the exact schema.`
            }
          ];

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          responseMimeType: 'application/json',
          maxOutputTokens: maxTokens,
          temperature: 0.1
        }
      })
    });

    const payload = await res.json();
    if (!res.ok) {
      const msg = payload?.error?.message || `Gemini API error (${res.status})`;
      const err = new Error(msg);
      err.status = res.status >= 400 && res.status < 500 ? res.status : 502;
      throw err;
    }

    totalInput += payload.usageMetadata?.promptTokenCount || 0;
    totalOutput += payload.usageMetadata?.candidatesTokenCount || 0;

    const textBlock =
      payload.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';

    try {
      const jsonStr = extractJsonText(textBlock);
      const parsed = JSON.parse(jsonStr);
      const validated = schema.safeParse(parsed);
      if (validated.success) {
        return {
          data: validated.data,
          modelUsed: env.GEMINI_MODEL,
          tokenUsage: {
            inputTokens: totalInput,
            outputTokens: totalOutput,
            totalTokens: totalInput + totalOutput
          }
        };
      }
      lastError = JSON.stringify(validated.error.flatten().fieldErrors);
      logger.warn('Gemini output failed Zod validation, retrying', { attempt });
    } catch (err) {
      lastError = err.message;
      logger.warn('Gemini output JSON parse error, retrying', { attempt });
    }
  }

  const err = new Error(`Gemini structured output validation failed after retry: ${lastError}`);
  err.status = 502;
  throw err;
}

module.exports = { callGeminiStructured };
