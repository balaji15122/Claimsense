// [ClaimSense] Deps: react-router-dom, lucide-react | Purpose: Case history dashboard with re-run, delete case, and one-click Delete All My Data.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FolderOpen, Plus, Trash2, RefreshCw, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../api/client';
import { formatCurrency, formatDate } from '../utils/formatters';
import { useToastStore } from '../store/toastStore';
import { SkeletonCard } from '../components/common/Skeleton';
import EmptyState from '../components/common/EmptyState';

export default function CasesPage() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wiping, setWiping] = useState(false);
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();

  const loadCases = async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/cases');
      setCases(data.cases || []);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCases();
  }, []);

  const handleDeleteCase = async (id, code) => {
    if (!window.confirm(`Delete case ${code} and all its encrypted documents?`)) return;
    try {
      await apiRequest(`/cases/${id}`, { method: 'DELETE' });
      addToast(`Case ${code} deleted`, 'info');
      setCases((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleRerun = async (id) => {
    try {
      await apiRequest(`/cases/${id}/analyze`, { method: 'POST' });
      addToast('Re-running analysis...', 'success');
      navigate(`/cases/${id}`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteAllData = async () => {
    if (
      !window.confirm(
        'Permanently delete ALL your cases, uploaded documents, analyses, and PDF reports? This cannot be undone.'
      )
    ) {
      return;
    }
    try {
      setWiping(true);
      await apiRequest('/me/data', { method: 'DELETE' });
      addToast('All your cases and files have been permanently wiped.', 'success');
      setCases([]);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setWiping(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Your Claim Cases</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Review past audits, re-run analyses, or wipe your stored health data anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {cases.length > 0 && (
            <button
              type="button"
              disabled={wiping}
              onClick={handleDeleteAllData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              {wiping ? 'Wiping...' : 'Delete All My Data'}
            </button>
          )}
          <Link
            to="/cases/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Claim Case
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : cases.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No claim cases yet"
          description="Create your first case to upload hospital bills, your policy wording, and settlement statement."
          action={
            <Link
              to="/cases/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" /> Create First Case
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {cases.map((c) => (
            <div
              key={c._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                      {c.caseCode}
                    </span>
                    <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                      {c.patientName} — {c.insurer}
                    </h2>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {c.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Claim #{c.claimNumber} • {c.hospital} • {formatDate(c.admissionDate)} – {formatDate(c.dischargeDate)}
                </p>

                {c.summaryTotals && (
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Billed</span>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(c.summaryTotals.billed, c.currency)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Settled</span>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(c.summaryTotals.settled, c.currency)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Recoverable</span>
                      <p className="font-bold text-teal-600 dark:text-teal-400">
                        {formatCurrency(c.summaryTotals.recoverableConservative, c.currency)}–
                        {formatCurrency(c.summaryTotals.recoverableOptimistic, c.currency)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                <Link
                  to={`/cases/${c._id}`}
                  className="text-sm font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
                >
                  Open Workspace →
                </Link>
                <div className="flex items-center gap-2">
                  {c.documentCount >= 3 && (
                    <button
                      type="button"
                      onClick={() => handleRerun(c._id)}
                      title="Re-run analysis"
                      aria-label={`Re-run analysis for ${c.caseCode}`}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-teal-600 dark:hover:bg-slate-800"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteCase(c._id, c.caseCode)}
                    title="Delete case"
                    aria-label={`Delete case ${c.caseCode}`}
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
