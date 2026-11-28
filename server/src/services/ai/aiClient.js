// [ClaimSense] Deps: none | Purpose: Routes AI requests to Gemini or Anthropic based on AI_PROVIDER and configured API keys.
const env = require('../../config/env');
const { callGeminiStructured } = require('./geminiClient');
const { callClaudeStructured } = require('./claudeClient');

async function callAiStructured(params) {
  const provider =
    env.AI_PROVIDER === 'auto'
      ? env.GEMINI_API_KEY
        ? 'gemini'
        : 'anthropic'
      : env.AI_PROVIDER;

  if (provider === 'gemini') {
    if (!env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }
    return callGeminiStructured(params);
  }

  if (!env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is not configured');
  }
  return callClaudeStructured(params);
}

module.exports = { callAiStructured };
