// [ClaimSense] Deps: lucide-react | Purpose: Filterable, sortable line-item table with expandable clause citations and math formulas.
import { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp, Info, ArrowUpDown } from 'lucide-react';
import { formatCurrency, VERDICT_META } from '../../utils/formatters';

export default function ReconciliationTable({ items = [], currency = 'INR' }) {
  const [verdictFilter, setVerdictFilter] = useState('all');
  const [sortBy, setSortBy] = useState('gapAmount');
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const filtered = useMemo(() => {
    const list =
      verdictFilter === 'all' ? items : items.filter((i) => i.verdict === verdictFilter);
    return [...list].sort((a, b) => {
      const av = a[sortBy] ?? 0;
      const bv = b[sortBy] ?? 0;
      return sortAsc ? av - bv : bv - av;
    });
  }, [items, verdictFilter, sortBy, sortAsc]);

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(field);
      setSortAsc(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5 dark:border-slate-800">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Line-Item Reconciliation
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any row to inspect the exact calculation formula and policy clause citation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['all', 'likely_wrongful', 'questionable', 'justified', 'fully_settled'].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVerdictFilter(v)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                verdictFilter === v
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {v === 'all' ? 'All' : VERDICT_META[v]?.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Bill Item</th>
              <th className="px-4 py-3">Policy Clause</th>
              <th className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('billedAmount')}
                  className="inline-flex items-center gap-1 font-semibold hover:text-slate-900 dark:hover:text-white"
                >
                  Billed <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3 text-right">Settled</th>
              <th className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('gapAmount')}
                  className="inline-flex items-center gap-1 font-semibold hover:text-slate-900 dark:hover:text-white"
                >
                  Gap <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3">Verdict</th>
              <th className="px-4 py-3 text-right">Confidence</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {filtered.map((item) => {
              const isOpen = expandedId === item.itemId;
              const badge = VERDICT_META[item.verdict] || VERDICT_META.fully_settled;
              return (
                <>
                  <tr
                    key={item.itemId}
                    onClick={() => setExpandedId(isOpen ? null : item.itemId)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900 dark:text-white">{item.description}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.billRef}</p>
                    </td>
                    <td className="max-w-xs truncate px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {item.policyClause || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium">
                      {formatCurrency(item.billedAmount, currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {formatCurrency(item.settledAmount, currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-rose-600 dark:text-rose-400">
                      {formatCurrency(item.gapAmount, currency)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.badgeClass}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-slate-600 dark:text-slate-300">
                      {Math.round((item.confidence || 0.8) * 100)}%
                    </td>
                    <td className="px-4 py-3.5 text-right text-slate-400">
                      {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </td>
                  </tr>

                  {isOpen && (
                    <tr key={`${item.itemId}-details`} className="bg-slate-50/80 dark:bg-slate-800/30">
                      <td colSpan={8} className="px-6 py-4">
                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-700 dark:text-teal-400">
                              <Info className="h-3.5 w-3.5" /> Why we flagged this
                            </h4>
                            <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-200">
                              {item.reasoning || 'No deduction gap detected.'}
                            </p>
                            {item.policyClause && (
                              <blockquote className="mt-2 border-l-2 border-teal-500 pl-3 text-xs italic text-slate-600 dark:text-slate-300">
                                {item.policyClause} ({item.pageRef || 'Policy'})
                              </blockquote>
                            )}
                            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                              <strong>Insurer Stated Reason:</strong> {item.insurerReason || 'None'}
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900">
                            <h4 className="font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              Deterministic Calculation Trace
                            </h4>
                            <p className="mt-1.5 font-mono text-slate-800 dark:text-slate-200">
                              {item.calculationTrace?.formula}
                            </p>
                            <p className="mt-1 text-slate-600 dark:text-slate-300">
                              Expected Payable: <strong>{formatCurrency(item.expectedPayable, currency)}</strong> |
                              Settled: <strong>{formatCurrency(item.settledAmount, currency)}</strong> |
                              Gap: <strong>{formatCurrency(item.gapAmount, currency)}</strong>
                            </p>
                            {item.calculationTrace?.notes && (
                              <p className="mt-1 text-slate-500 dark:text-slate-400">
                                {item.calculationTrace.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
