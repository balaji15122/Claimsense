// [ClaimSense] Deps: lucide-react | Purpose: Plain-language privacy notice and explicit consent checkbox required before uploading files.
import { useState } from 'react';
import { Lock } from 'lucide-react';

export default function ConsentBanner({ onAccept, loading }) {
  const [checked, setChecked] = useState(false);

  return (
    <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-6 dark:border-teal-800 dark:bg-teal-950/30">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
          <Lock className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Your Health Data Privacy &amp; Consent
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Before uploading medical bills or policy documents, please review how ClaimSense handles your files:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
            <li>Files are stripped of metadata, encrypted at rest (AES-256-GCM), and never shared with third parties.</li>
            <li>Personal IDs (such as Aadhaar, SSN, and phone numbers) are redacted before AI text processing.</li>
            <li>All uploaded files are automatically deleted after 30 days, or immediately via one-click deletion.</li>
          </ul>

          <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>
              I consent to ClaimSense securely processing my uploaded medical and insurance documents for claim gap analysis.
            </span>
          </label>

          <button
            type="button"
            disabled={!checked || loading}
            onClick={onAccept}
            className="mt-4 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Saving consent...' : 'Confirm & Unlock Document Upload'}
          </button>
        </div>
      </div>
    </div>
  );
}
