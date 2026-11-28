// [ClaimSense] Deps: tailwindcss | Purpose: Displays 5 KPI cards: Total Billed, Claimed, Settled, Recoverable Range, and Confidence.
import { formatCurrency } from '../../utils/formatters';

export default function SummaryCards({ totals, confidence, currency = 'INR' }) {
  const cards = [
    {
      label: 'Total Billed',
      value: formatCurrency(totals?.billed, currency),
      sub: 'Sum of hospital invoices'
    },
    {
      label: 'Total Claimed',
      value: formatCurrency(totals?.claimed, currency),
      sub: 'Submitted to insurer/TPA'
    },
    {
      label: 'Total Settled',
      value: formatCurrency(totals?.settled, currency),
      sub: 'Approved & paid out'
    },
    {
      label: 'Potential Unclaimed',
      value: `${formatCurrency(totals?.recoverableConservative, currency)} – ${formatCurrency(totals?.recoverableOptimistic, currency)}`,
      sub: 'Conservative to optimistic range',
      highlight: true
    },
    {
      label: 'Audit Confidence',
      value: `${Math.round((confidence || 0.85) * 100)}%`,
      sub: 'Based on clause clarity'
    }
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((c) => (
        <div
          key={c.label}
          className={`rounded-2xl border p-5 shadow-sm ${
            c.highlight
              ? 'border-teal-300 bg-teal-50/70 dark:border-teal-700 dark:bg-teal-950/40'
              : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {c.label}
          </p>
          <p
            className={`mt-2 text-xl font-bold ${
              c.highlight ? 'text-teal-700 dark:text-teal-300' : 'text-slate-900 dark:text-white'
            }`}
          >
            {c.value}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{c.sub}</p>
        </div>
      ))}
    </div>
  );
}
