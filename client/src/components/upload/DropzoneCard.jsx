// [ClaimSense] Deps: react-dropzone, lucide-react | Purpose: Drag-and-drop file uploader (10 MB max) with progress bar, file list, and delete.
import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, FileText, Trash2, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { uploadWithProgress, apiRequest } from '../../api/client';
import { formatBytes } from '../../utils/formatters';
import { useToastStore } from '../../store/toastStore';

const MAX_BYTES = 10 * 1024 * 1024;

export default function DropzoneCard({
  caseId,
  type,
  title,
  subtitle,
  multiple = false,
  accept,
  documents = [],
  onDocumentsChange
}) {
  const [progress, setProgress] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const addToast = useToastStore((s) => s.addToast);

  const onDrop = useCallback(
    async (acceptedFiles, rejectedFiles) => {
      if (rejectedFiles?.length) {
        const err = rejectedFiles[0]?.errors?.[0]?.message || 'Invalid file (max 10 MB, PDF/image only)';
        addToast(err, 'error');
        return;
      }
      if (!acceptedFiles?.length) return;

      const formData = new FormData();
      formData.append('type', type);
      acceptedFiles.forEach((f) => formData.append('files', f));

      try {
        setProgress(5);
        await uploadWithProgress(`/cases/${caseId}/documents`, formData, (pct) => setProgress(pct));
        addToast(`${acceptedFiles.length} ${type} file(s) uploaded`, 'success');
        onDocumentsChange();
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setProgress(null);
      }
    },
    [caseId, type, addToast, onDocumentsChange]
  );

  const handleDelete = async (docId) => {
    try {
      setDeletingId(docId);
      await apiRequest(`/cases/${caseId}/documents/${docId}`, { method: 'DELETE' });
      addToast('Document removed', 'info');
      onDocumentsChange();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple,
    maxSize: MAX_BYTES,
    accept
  });

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
        {documents.length > 0 && (
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" aria-label="Uploaded" />
        )}
      </div>

      <div
        {...getRootProps()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
          isDragActive
            ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/30'
            : 'border-slate-300 hover:border-teal-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60'
        }`}
      >
        <input {...getInputProps()} aria-label={title} />
        <UploadCloud className="h-7 w-7 text-teal-600 dark:text-teal-400" aria-hidden="true" />
        <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-200">
          {isDragActive ? 'Drop files here...' : 'Drag & drop or click to browse'}
        </p>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          Max 10 MB each {multiple ? '• Multiple files allowed' : '• Replaces existing'}
        </p>
      </div>

      {progress !== null && (
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>Encrypting &amp; uploading...</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className="h-full bg-teal-600 transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {documents.length > 0 && (
        <ul className="mt-3 space-y-2" aria-label={`Uploaded ${type} files`}>
          {documents.map((doc) => (
            <li
              key={doc._id}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/70"
            >
              <div className="flex min-w-0 items-center gap-2">
                {doc.mimeType?.startsWith('image/') ? (
                  <ImageIcon className="h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                ) : (
                  <FileText className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                    {doc.originalName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formatBytes(doc.sizeBytes)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deletingId === doc._id}
                onClick={() => handleDelete(doc._id)}
                aria-label={`Delete ${doc.originalName}`}
                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
