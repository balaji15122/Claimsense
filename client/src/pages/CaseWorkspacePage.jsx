// [ClaimSense] Deps: react-router-dom, lucide-react | Purpose: Main workspace uniting consent, 3 dropzones, live stepper, dashboard, and PDF modal.
import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Sparkles, FileDown, ArrowLeft, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToastStore } from '../store/toastStore';
import { useAnalysisPoller } from '../hooks/useAnalysisPoller';
import { formatDate } from '../utils/formatters';
import { SkeletonCard } from '../components/common/Skeleton';
import ConsentBanner from '../components/common/ConsentModal';
import DropzoneCard from '../components/upload/DropzoneCard';
import ProgressStepper from '../components/analysis/ProgressStepper';
import NeedsInputBanner from '../components/analysis/NeedsInputBanner';
import SummaryCards from '../components/analysis/SummaryCards';
import CategoryChart from '../components/analysis/CategoryChart';
import ReconciliationTable from '../components/analysis/ReconciliationTable';
import ReportPreviewModal from '../components/report/ReportPreviewModal';

const ACTIVE_STATUSES = new Set([
  'queued',
  'extracting',
  'understanding_policy',
  'reconciling',
  'finding_gaps',
  'building_report'
]);

export default function CaseWorkspacePage() {
  const { id } = useParams();
  const [caseDoc, setCaseDoc] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingConsent, setSavingConsent] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [reportModal, setReportModal] = useState(null);
  const addToast = useToastStore((s) => s.addToast);

  const loadCase = useCallback(async () => {
    try {
      const data = await apiRequest(`/cases/${id}`);
      setCaseDoc(data.case);
      setDocuments(data.documents || []);
      if (data.hasAnalysis) {
        const aData = await apiRequest(`/cases/${id}/analysis`);
        setAnalysis(aData.analysis);
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, addToast]);

  useEffect(() => {
    loadCase();
  }, [loadCase]);

  const handleStatusUpdate = useCallback(
    (statusPayload) => {
      setCaseDoc((prev) =>
        prev
          ? {
              ...prev,
              status: statusPayload.status,
              currentStepMessage: statusPayload.currentStepMessage,
              errorMessage: statusPayload.errorMessage,
              missingInputs: statusPayload.missingInputs
            }
          : prev
      );
      if (statusPayload.status === 'completed') {
        loadCase();
      }
    },
    [loadCase]
  );

  useAnalysisPoller(id, caseDoc?.status, handleStatusUpdate);

  const handleConsent = async () => {
    try {
      setSavingConsent(true);
      const data = await apiRequest(`/cases/${id}`, {
        method: 'PATCH',
        body: { consentGiven: true }
      });
      setCaseDoc(data.case);
      addToast('Privacy consent recorded', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingConsent(false);
    }
  };

  const handleAnalyze = async () => {
    try {
      setAnalyzing(true);
      await apiRequest(`/cases/${id}/analyze`, { method: 'POST' });
      setCaseDoc((prev) => ({ ...prev, status: 'queued', currentStepMessage: 'Queued...' }));
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGeneratePdf = async () => {
    try {
      setGeneratingPdf(true);
      const data = await apiRequest(`/cases/${id}/report`, { method: 'POST' });
      setReportModal({ downloadUrl: data.downloadUrl });
      addToast('PDF Report generated', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!caseDoc) return null;

  const billDocs = documents.filter((d) => d.type === 'bill');
  const policyDocs = documents.filter((d) => d.type === 'policy');
  const settlementDocs = documents.filter((d) => d.type === 'settlement');
  const readyToAnalyze = billDocs.length > 0 && policyDocs.length > 0 && settlementDocs.length > 0;
  const isRunning = ACTIVE_STATUSES.has(caseDoc.status);

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <Link
          to="/cases"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Cases
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              {caseDoc.caseCode}
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {caseDoc.patientName} — {caseDoc.insurer}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Policy: {caseDoc.policyNumber} • Claim: {caseDoc.claimNumber} • {caseDoc.hospital} (
              {formatDate(caseDoc.admissionDate)} – {formatDate(caseDoc.dischargeDate)})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!readyToAnalyze || isRunning || analyzing}
              onClick={handleAnalyze}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {isRunning ? 'Analyzing...' : analysis ? 'Re-run Analysis' : 'Analyze Claim'}
            </button>

            {analysis && (
              <button
                type="button"
                disabled={generatingPdf}
                onClick={handleGeneratePdf}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                {generatingPdf ? 'Building PDF...' : 'Generate PDF Report'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Consent or 3 Upload Dropzones */}
      {!caseDoc.consentGivenAt ? (
        <ConsentBanner onAccept={handleConsent} loading={savingConsent} />
      ) : (
        <section aria-label="Document uploads" className="grid gap-5 md:grid-cols-3">
          <DropzoneCard
            caseId={id}
            type="bill"
            title="1. Medical Bills"
            subtitle="Hospital final bill, pharmacy & lab invoices"
            multiple
            accept={{
              'application/pdf': ['.pdf'],
              'image/png': ['.png'],
              'image/jpeg': ['.jpg', '.jpeg'],
              'image/webp': ['.webp']
            }}
            documents={billDocs}
            onDocumentsChange={loadCase}
          />
          <DropzoneCard
            caseId={id}
            type="policy"
            title="2. Insurance Policy Document"
            subtitle="Policy schedule & wording (PDF)"
            multiple={false}
            accept={{ 'application/pdf': ['.pdf'] }}
            documents={policyDocs}
            onDocumentsChange={loadCase}
          />
          <DropzoneCard
            caseId={id}
            type="settlement"
            title="3. Claim Settlement Letter"
            subtitle="TPA / Insurer deduction sheet"
            multiple={false}
            accept={{
              'application/pdf': ['.pdf'],
              'image/png': ['.png'],
              'image/jpeg': ['.jpg', '.jpeg'],
              'image/webp': ['.webp']
            }}
            documents={settlementDocs}
            onDocumentsChange={loadCase}
          />
        </section>
      )}

      {/* Live Pipeline Stepper */}
      {(isRunning || caseDoc.status === 'failed') && (
        <>
          <ProgressStepper status={caseDoc.status} message={caseDoc.currentStepMessage} />
          {caseDoc.status === 'failed' && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-5 text-sm text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <strong>Analysis Failed:</strong> {caseDoc.errorMessage || caseDoc.currentStepMessage}
              </div>
            </div>
          )}
        </>
      )}

      {/* Needs User Input State */}
      {caseDoc.status === 'needs_user_input' && (
        <NeedsInputBanner
          caseId={id}
          missingInputs={caseDoc.missingInputs}
          onResolved={loadCase}
        />
      )}

      {/* Results Dashboard */}
      {analysis && (
        <section aria-label="Analysis results" className="space-y-6">
          <SummaryCards
            totals={analysis.totals}
            confidence={analysis.confidence}
            currency={caseDoc.currency}
          />

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Executive Findings
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {analysis.gapSummary}
            </p>
          </div>

          <CategoryChart data={analysis.categoryBreakdown} currency={caseDoc.currency} />

          <ReconciliationTable items={analysis.lineItems} currency={caseDoc.currency} />

          {analysis.nextSteps?.grievanceLetterDraft && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Suggested Next Steps &amp; Draft Grievance Letter
              </h2>
              <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-serif text-xs leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {analysis.nextSteps.grievanceLetterDraft}
              </pre>
            </div>
          )}
        </section>
      )}

      {reportModal && (
        <ReportPreviewModal
          caseId={id}
          downloadUrl={reportModal.downloadUrl}
          onClose={() => setReportModal(null)}
        />
      )}
    </main>
  );
}
