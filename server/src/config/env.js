// [ClaimSense] Deps: dotenv, zod | Purpose: Validates all .env variables at startup and auto-enables MOCK_AI if no API key is set.
const path = require('path');
const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5001),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/claimsense'),
  JWT_SECRET: z.string().min(16).default('dev_jwt_secret_change_me_at_least_32_chars_long'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  FILE_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'FILE_ENCRYPTION_KEY must be 64 hex chars (32 bytes)')
    .default('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'),
  SIGNED_URL_SECRET: z.string().min(16).default('dev_signed_url_secret_change_me_32_chars'),
  // AI (Gemini or Anthropic)
  AI_PROVIDER: z.enum(['auto', 'gemini', 'anthropic']).default('auto'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
  ANTHROPIC_API_KEY: z.string().optional().default(''),
  CLAUDE_MODEL: z.string().default('claude-sonnet-4-20250514'),
  MOCK_AI: z
    .string()
    .optional()
    .transform((v) => v === 'true')
    .default('false'),
  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  UPLOAD_DIR: z.string().default(path.resolve(__dirname, '../../../uploads')),
  RETENTION_DAYS: z.coerce.number().int().positive().default(30),
  S3_BUCKET: z.string().optional().default(''),
  S3_REGION: z.string().optional().default(''),
  S3_ENDPOINT: z.string().optional().default(''),
  S3_ACCESS_KEY_ID: z.string().optional().default(''),
  S3_SECRET_ACCESS_KEY: z.string().optional().default('')
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;
// Automatically enable mock AI if neither Gemini nor Anthropic key is configured in dev/test
if (!env.GEMINI_API_KEY && !env.ANTHROPIC_API_KEY && env.NODE_ENV !== 'production') {
  env.MOCK_AI = true;
}

module.exports = env;
