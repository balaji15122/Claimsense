# ClaimSense — AI Insurance Claim Gap Analyzer

ClaimSense helps patients and policyholders audit health insurance claim settlements by comparing **(1) medical bills**, **(2) policy wording**, and **(3) TPA/insurer settlement statements** to uncover unclaimed, under-settled, or wrongly deducted amounts.

## Architecture Highlights
- **Frontend (`/client`)**: React 18, Vite, React Router, Tailwind CSS (with Dark Mode), Zustand, `react-dropzone`, Framer Motion, Recharts.
- **Backend (`/server`)**: Node.js, Express, MongoDB + Mongoose, JWT (`httpOnly` cookies), Helmet, Rate Limiting, Zod validation, Multer.
- **AI + Deterministic Pipeline**:
  - **Claude Vision/PDF (`@anthropic-ai/sdk`)** extracts structured JSON (validated with Zod + 1 automatic retry) and cites exact policy clauses + page numbers.
  - **Tesseract.js** provides OCR fallback for scanned images.
  - **Plain JS Reconciliation Engine (`calculator.js`)** deterministically computes room-rent proportionate deductions, sub-limits, co-pays, and deductibles so every number is auditable.
  - **`MOCK_AI=true` mode** lets you run the full app and tests without an Anthropic API key.
- **Security & Privacy**:
  - Explicit consent required before upload.
  - Magic-byte MIME verification, EXIF/PDF metadata stripping, pluggable malware scan hook.
  - AES-256-GCM encryption at rest behind a `StorageAdapter` (`local` in dev, `s3` in prod).
  - PII regex redaction (Aadhaar, SSN, phone, email) before AI prompts & in logs.
  - Short-lived HMAC-signed download URLs, per-user anti-IDOR checks, retention auto-cleanup, and one-click `DELETE /api/me/data`.

## Quick Start

1. **Configure environment**:
   ```bash
   cp .env.example .env
   ```
   Leave `MOCK_AI=true` for zero-key demo mode, or set `GEMINI_API_KEY=...` (or `ANTHROPIC_API_KEY=...`) and `MOCK_AI=false` for live AI extraction & analysis.

2. **Install dependencies**:
   ```bash
   npm run install:all
   ```

3. **Generate synthetic sample PDFs** (optional):
   ```bash
   node samples/generate-samples.js
   ```

4. **Seed demo data** (requires MongoDB running locally):
   ```bash
   npm run seed
   ```
   Demo credentials: `demo@claimsense.local` / `DemoPass123!`

5. **Run dev servers** (Frontend on `:5173`, API on `:5001`):
   ```bash
   npm run dev
   ```

## Testing

Run unit tests (deterministic math + PII redactor) and integration tests (in-memory MongoDB + full `upload -> analyze -> PDF report -> wipe data` flow):
```bash
npm test
```
# Claimsense
