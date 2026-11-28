// [ClaimSense] Deps: react-router-dom, framer-motion, lucide-react | Purpose: Public landing page with value proposition, 3-step flow, and privacy promise.
import { Link } from 'react-router-dom';
import { ShieldCheck, FileSearch, Scale, FileDown, Lock, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/authStore';

export default function LandingPage() {
  const user = useAuthStore((s) => s.user);

  const steps = [
    {
      icon: FileSearch,
      title: '1. Upload Your Documents',
      desc: 'Add your itemized hospital bills, insurance policy wording, and TPA/insurer settlement letter.'
    },
    {
      icon: Scale,
      title: '2. AI + Deterministic Audit',
      desc: 'Claude extracts clauses and reasons while our deterministic engine verifies room-rent proportionate math, sub-limits, and co-pays.'
    },
    {
      icon: FileDown,
      title: '3. Download Recovery Dossier',
      desc: 'Get a print-ready A4 PDF report with cited policy clauses, exact gap amounts, and a draft grievance letter.'
    }
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="text-center"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-700 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Calm, Auditable Health Claim Verification
        </span>
        <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
          Spot Unclaimed &amp; Wrongfully Deducted Insurance Amounts in Minutes
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
          Upload your medical bills, policy document, and settlement letter. ClaimSense cross-checks
          every deduction against your exact policy wording and builds an ombudsman-ready PDF report.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            to={user ? '/cases/new' : '/auth?mode=register'}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-base font-semibold text-white shadow-md hover:bg-teal-700"
          >
            {user ? 'Start a New Claim Audit' : 'Analyze My Claim Free'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to={user ? '/cases' : '/auth?mode=login'}
            className="rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {user ? 'View My Cases' : 'Sign In'}
          </Link>
        </div>
      </motion.section>

      <section aria-labelledby="how-it-works" className="mt-20">
        <h2 id="how-it-works" className="text-center text-2xl font-bold text-slate-900 dark:text-white">
          How ClaimSense Works
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div
              key={s.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                <s.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 rounded-2xl border border-sky-200 bg-sky-50/70 p-8 dark:border-sky-900 dark:bg-sky-950/30">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Privacy-First Health Data Promise
            </h2>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
              Your medical documents are encrypted at rest with AES-256-GCM, stripped of file metadata,
              redacted of Aadhaar/SSN/phone numbers before AI review, never logged, and automatically
              deleted after 30 days — or instantly with one click.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
