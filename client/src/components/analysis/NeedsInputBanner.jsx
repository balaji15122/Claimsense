// [ClaimSense] Deps: lucide-react | Purpose: Prompts the user to fill unreadable/missing fields when the AI returns needs_user_input.
import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useToastStore } from '../../store/toastStore';

export default function NeedsInputBanner({ caseId, missingInputs = [], onResolved }) {
  const [values, setValues] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const addToast = useToastStore((s) => s.addToast);

  if (!missingInputs.length) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await apiRequest(`/cases/${caseId}/resolve-inputs`, {
        method: 'POST',
        body: { overrides: values }
      });
      addToast('Resuming analysis with your inputs...', 'success');
      onResolved();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 dark:border-amber-700 dark:bg-amber-950/40">
      <div className="flex items-start gap-3">
        <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
        <div className="flex-1">
          <h3 className="text-base font-semibold text-amber-900 dark:text-amber-200">
            Needs Your Input
          </h3>
          <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
            Some fields in your scanned documents were unreadable. Rather than guessing, please confirm them below:
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            {missingInputs.map((mi) => (
              <div key={mi.field}>
                <label className="block text-xs font-semibold text-amber-900 dark:text-amber-200">
                  {mi.label} ({mi.documentType})
                </label>
                <p className="text-xs text-amber-700 dark:text-amber-400">{mi.reason}</p>
                <input
                  type={mi.valueType === 'number' ? 'number' : 'text'}
                  required
                  value={values[mi.field] || ''}
                  onChange={(e) => setValues({ ...values, [mi.field]: e.target.value })}
                  className="mt-1 w-full max-w-md rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-amber-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            ))}
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              {submitting ? 'Resuming...' : 'Submit & Resume Analysis'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
