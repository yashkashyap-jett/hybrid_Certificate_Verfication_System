"use client";

export type VerificationType = "college" | "coursera" | "linkedin";
export type VerificationStatus = "REAL" | "FAKE";

export interface VerificationSummary {
  total: number;
  college: number;
  mooc: number;
  lastUpdated: number | null;
}

const STORAGE_KEY = "hybrid-cert-verification-summary";

function getDefaultSummary(): VerificationSummary {
  return {
    total: 0,
    college: 0,
    mooc: 0,
    lastUpdated: null,
  };
}

function safeReadSummary(): VerificationSummary {
  if (typeof window === "undefined") return getDefaultSummary();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultSummary();
    const parsed = JSON.parse(raw) as VerificationSummary;
    if (
      typeof parsed.total === "number" &&
      typeof parsed.college === "number" &&
      typeof parsed.mooc === "number"
    ) {
      return parsed;
    }
    return getDefaultSummary();
  } catch {
    return getDefaultSummary();
  }
}

export function recordVerification(type: VerificationType, _status: VerificationStatus) {
  // Currently we do not differentiate REAL vs FAKE in the aggregate counters,
  // but the status parameter is kept for future expansion.
  if (typeof window === "undefined") return;
  const current = safeReadSummary();
  const updated: VerificationSummary = {
    ...current,
    total: current.total + 1,
    lastUpdated: Date.now(),
  };

  if (type === "college") {
    updated.college += 1;
  } else {
    // Treat Coursera + LinkedIn as MOOC
    updated.mooc += 1;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function readVerificationSummary(): VerificationSummary | null {
  if (typeof window === "undefined") return null;
  return safeReadSummary();
}
