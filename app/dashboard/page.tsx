"use client";

import { useEffect, useState } from "react";
import { readVerificationSummary, type VerificationSummary } from "@/lib/verify";

export default function DashboardPage() {
  const [summary] = useState<VerificationSummary | null>(readVerificationSummary());

  // Note: For simplicity, metrics are read once on mount. If you need live
  // cross-tab updates you can extend this with a storage event listener.
  useEffect(() => {
    // No-op effect; kept here for potential future subscriptions.
  }, []);

  const total = summary?.total ?? 0;
  const college = summary?.college ?? 0;
  const mooc = summary?.mooc ?? 0;

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
          Dashboard
        </h1>
        <p className="max-w-2xl text-sm text-slate-300">
          Live overview of verifications performed by the Hybrid Certificate
          Verification System.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Total verifications
          </h2>
          <p className="mt-2 text-3xl font-semibold text-slate-50">{total}</p>
          <p className="mt-1 text-xs text-slate-400">College + MOOC combined.</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            College certificates
          </h2>
          <p className="mt-2 text-3xl font-semibold text-emerald-400">{college}</p>
          <p className="mt-1 text-xs text-slate-400">On-chain verifications on Sepolia.</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            MOOC certificates
          </h2>
          <p className="mt-2 text-3xl font-semibold text-sky-400">{mooc}</p>
          <p className="mt-1 text-xs text-slate-400">Coursera + LinkedIn Learning.</p>
        </div>
      </div>
    </section>
  );
}
