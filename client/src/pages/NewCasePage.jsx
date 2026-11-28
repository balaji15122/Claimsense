// [ClaimSense] Deps: react-router-dom | Purpose: Form to create a new claim case (patient, insurer, policy/claim numbers, hospital, dates).
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useToastStore } from '../store/toastStore';

export default function NewCasePage() {
  const [form, setForm] = useState({
    patientName: '',
    insurer: '',
    policyNumber: '',
    claimNumber: '',
    hospital: '',
    admissionDate: '',
    dischargeDate: '',
    currency: 'INR'
  });
  const [submitting, setSubmitting] = useState(false);
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const data = await apiRequest('/cases', { method: 'POST', body: form });
      addToast(`Case ${data.case.caseCode} created`, 'success');
      navigate(`/cases/${data.case._id}`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Create New Claim Case</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Enter the claim metadata from your settlement letter. Next, you will upload your documents.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="patientName" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Patient Name
            </label>
            <input
              id="patientName"
              required
              value={form.patientName}
              onChange={update('patientName')}
              placeholder="e.g., Rohan Sharma"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label htmlFor="insurer" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Insurer / TPA
            </label>
            <input
              id="insurer"
              required
              value={form.insurer}
              onChange={update('insurer')}
              placeholder="e.g., Star Health"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label htmlFor="hospital" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Hospital Name
            </label>
            <input
              id="hospital"
              required
              value={form.hospital}
              onChange={update('hospital')}
              placeholder="e.g., Apollo Specialty Hospital"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label htmlFor="policyNumber" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Policy Number
            </label>
            <input
              id="policyNumber"
              required
              value={form.policyNumber}
              onChange={update('policyNumber')}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label htmlFor="claimNumber" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Claim Number
            </label>
            <input
              id="claimNumber"
              required
              value={form.claimNumber}
              onChange={update('claimNumber')}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label htmlFor="admissionDate" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Admission Date
            </label>
            <input
              id="admissionDate"
              type="date"
              required
              value={form.admissionDate}
              onChange={update('admissionDate')}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label htmlFor="dischargeDate" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Discharge Date
            </label>
            <input
              id="dischargeDate"
              type="date"
              required
              value={form.dischargeDate}
              onChange={update('dischargeDate')}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="currency" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Currency
            </label>
            <select
              id="currency"
              value={form.currency}
              onChange={update('currency')}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>

          <div className="mt-2 sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
            >
              {submitting ? 'Creating Case...' : 'Continue to Document Upload →'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
