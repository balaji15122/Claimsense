// [ClaimSense] Deps: framer-motion, lucide-react | Purpose: Live 5-step progress indicator (Extracting -> Building report) during analysis.
import { motion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';

const STEPS = [
  { key: 'extracting', label: 'Extracting' },
  { key: 'understanding_policy', label: 'Understanding policy' },
  { key: 'reconciling', label: 'Reconciling' },
  { key: 'finding_gaps', label: 'Finding gaps' },
  { key: 'building_report', label: 'Building report' }
];

export default function ProgressStepper({ status, message }) {
  const activeIdx =
    status === 'completed'
      ? STEPS.length
      : status === 'queued'
        ? 0
        : STEPS.findIndex((s) => s.key === status);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-teal-200 bg-white p-6 shadow-sm dark:border-teal-900/60 dark:bg-slate-900"
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          ClaimSense Analysis Pipeline
        </h3>
        <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
          {message || 'Processing...'}
        </span>
      </div>

      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-5">
        {STEPS.map((step, idx) => {
          const isDone = activeIdx > idx || status === 'completed';
          const isCurrent = activeIdx === idx && status !== 'completed';
          return (
            <li
              key={step.key}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                isDone
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : isCurrent
                    ? 'border-teal-400 bg-teal-50 text-teal-900 dark:border-teal-600 dark:bg-teal-950/50 dark:text-teal-200'
                    : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'
              }`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white shadow-sm dark:bg-slate-800">
                {isDone ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : isCurrent ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </span>
              <span className="truncate">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </motion.div>
  );
}
