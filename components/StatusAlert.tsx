"use client";

import { useEffect, useState } from "react";

export type StatusKind = "success" | "error" | "info";

interface StatusAlertProps {
  kind: StatusKind;
  message: string;
}

export function StatusAlert({ kind, message }: StatusAlertProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const id = setTimeout(() => setVisible(false), 6000);
    return () => clearTimeout(id);
  }, []);

  if (!visible) return null;

  const base =
    "fixed bottom-4 right-4 max-w-sm rounded-md border px-4 py-3 text-xs shadow-lg";
  const variant =
    kind === "success"
      ? "border-emerald-500/60 bg-emerald-950/60 text-emerald-100"
      : kind === "error"
      ? "border-rose-500/60 bg-rose-950/60 text-rose-100"
      : "border-slate-500/60 bg-slate-950/60 text-slate-100";

  return <div className={`${base} ${variant}`}>{message}</div>;
}
