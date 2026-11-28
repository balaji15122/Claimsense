// [ClaimSense] Deps: lucide-react | Purpose: Modal showing live A4 HTML report preview and short-lived signed PDF download button.
import { X, Download } from 'lucide-react';

export default function ReportPreviewModal({ caseId, downloadUrl, onClose }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PDF Report Preview"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
    >
      <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              ClaimSense Audit Report Preview
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              A4 Print-Ready Dossier • Download link valid for 5 minutes
            </p>
          </div>
          <div className="flex items-center gap-3">
            {downloadUrl && (
              <a
                href={downloadUrl}
                download
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <iframe
          title="Report HTML Preview"
          src={`/api/cases/${caseId}/report/preview`}
          className="h-full w-full flex-1 bg-white"
        />
      </div>
    </div>
  );
}
