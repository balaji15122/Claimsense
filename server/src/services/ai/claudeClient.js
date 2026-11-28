// [ClaimSense] Deps: @anthropic-ai/sdk, zod | Purpose: Calls Anthropic Claude API with PDF/image input, Zod validation, and 1 retry.
const Anthropic = require('@anthropic-ai/sdk');
const env = require('../../config/env');
const logger = require('../../utils/logger');

let client = null;

function getClient() {
  if (!client) {
    client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  }
  return client;
}

function extractJsonText(rawText) {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

/**
 * Calls Anthropic Claude with optional document/image content blocks,
 * validates the JSON response against a Zod schema, and retries once on invalid output.
 */
async function callClaudeStructured({
  systemPrompt,
  userContent,
  schema,
  maxTokens = 4096
}) {
  const anthropic = getClient();
  let totalInput = 0;
  let totalOutput = 0;
  let lastError = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    const messages = [
      {
        role: 'user',
        content:
          attempt === 1
            ? userContent
            : [
                ...(Array.isArray(userContent) ? userContent : [{ type: 'text', text: userContent }]),
                {
                  type: 'text',
                  text: `Your previous JSON response failed schema validation: ${lastError}. Return ONLY valid JSON matching the exact schema.`
                }
              ]
      }
    ];

    const response = await anthropic.messages.create({
      model: env.CLAUDE_MODEL,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages
    });

    totalInput += response.usage?.input_tokens || 0;
    totalOutput += response.usage?.output_tokens || 0;

    const textBlock = response.content.find((c) => c.type === 'text')?.text || '';
    try {
      const jsonStr = extractJsonText(textBlock);
      const parsed = JSON.parse(jsonStr);
      const validated = schema.safeParse(parsed);
      if (validated.success) {
        return {
          data: validated.data,
          modelUsed: env.CLAUDE_MODEL,
          tokenUsage: {
            inputTokens: totalInput,
            outputTokens: totalOutput,
            totalTokens: totalInput + totalOutput
          }
        };
      }
      lastError = JSON.stringify(validated.error.flatten().fieldErrors);
      logger.warn('Claude output failed Zod validation, retrying', { attempt });
    } catch (err) {
      lastError = err.message;
      logger.warn('Claude output JSON parse error, retrying', { attempt });
    }
  }

  const err = new Error(`AI structured output validation failed after retry: ${lastError}`);
  err.status = 502;
  throw err;
}

module.exports = { callClaudeStructured };
