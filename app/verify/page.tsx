"use client";

import { FormEvent, useState } from "react";
import { StatusAlert, type StatusKind } from "@/components/StatusAlert";
import { buildIpfsUrl } from "@/lib/ipfs";
import { recordVerification } from "@/lib/verify";

interface VerifyResult {
  kind: StatusKind;
  message: string;
}

export default function VerifyPage() {
  const [collegeId, setCollegeId] = useState("");
  const [courseraInput, setCourseraInput] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<VerifyResult | null>(null);
  const [collegeDetails, setCollegeDetails] = useState<
    | null
    | {
        studentName: string;
        course: string;
        ipfsUrl: string;
        issuedAt: number;
        issuer: string;
      }
  >(null);

  async function handleCollegeVerify(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    setCollegeDetails(null);

    try {
      setLoading(true);
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "college", certificateId: collegeId }),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json?.error || "Failed to verify certificate.");
      }

      if (!json.exists) {
        recordVerification("college", json.status as "REAL" | "FAKE");
        setStatus({ kind: "error", message: "Certificate not found. Marked as FAKE." });
        return;
      }

      const ipfsUrl = buildIpfsUrl(json.ipfsHash as string);
      setCollegeDetails({
        studentName: json.studentName as string,
        course: json.course as string,
        ipfsUrl,
        issuedAt: json.issuedAt as number,
        issuer: json.issuer as string,
      });
      recordVerification("college", json.status as "REAL" | "FAKE");
      setStatus({ kind: "success", message: "Certificate is REAL and exists on-chain." });
    } catch (error: unknown) {
      console.error("College verify error", error);
      setStatus({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Failed to verify college certificate.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleCourseraVerify(e: FormEvent) {
    e.preventDefault();
    setStatus(null);

    try {
      setLoading(true);
      const isUrl = courseraInput.startsWith("http://") || courseraInput.startsWith("https://");
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isUrl
            ? { type: "coursera", url: courseraInput }
            : { type: "coursera", id: courseraInput }
        ),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json?.error || "Failed to verify Coursera certificate.");
      }

      const kind: StatusKind = json.status === "REAL" ? "success" : "error";
      recordVerification("coursera", json.status as "REAL" | "FAKE");
      setStatus({
        kind,
        message: `${json.status}: ${json.reason as string}`,
      });
    } catch (error: unknown) {
      console.error("Coursera verify error", error);
      setStatus({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Failed to verify Coursera certificate.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleLinkedinVerify(e: FormEvent) {
    e.preventDefault();
    setStatus(null);

    try {
      setLoading(true);
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "linkedin", url: linkedinUrl }),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json?.error || "Failed to verify LinkedIn Learning certificate.");
      }

      const kind: StatusKind = json.status === "REAL" ? "success" : "error";
      recordVerification("linkedin", json.status as "REAL" | "FAKE");
      setStatus({
        kind,
        message: `${json.status}: ${json.reason as string}`,
      });
    } catch (error: unknown) {
      console.error("LinkedIn verify error", error);
      setStatus({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "Failed to verify LinkedIn Learning certificate.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
          Verify Certificates
        </h1>
        <p className="max-w-2xl text-sm text-slate-300">
          Verify whether a certificate is REAL or FAKE using on-chain data for college
          certificates and public verification URLs for Coursera and LinkedIn
          Learning.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <form
          onSubmit={handleCollegeVerify}
          className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/40 p-4"
        >
          <h2 className="text-sm font-semibold text-slate-50">College</h2>
          <p className="text-xs text-slate-300">
            Verifies using the on-chain Certificate ID against the
            CertificateRegistry smart contract.
          </p>
          <div className="space-y-1 text-xs">
            <label className="block text-slate-300" htmlFor="college-id">
              Certificate ID
            </label>
            <input
              id="college-id"
              type="text"
              required
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-50 outline-none focus:border-sky-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="mt-1 inline-flex items-center justify-center rounded-md bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify"}
          </button>

          {collegeDetails && (
            <div className="mt-3 space-y-1 rounded-md border border-emerald-500/40 bg-emerald-950/20 p-2 text-[11px] text-emerald-50">
              <div>
                <span className="font-semibold">Student:</span> {collegeDetails.studentName}
              </div>
              <div>
                <span className="font-semibold">Course:</span> {collegeDetails.course}
              </div>
              <div>
                <span className="font-semibold">IPFS:</span>{" "}
                <a
                  href={collegeDetails.ipfsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  View PDF
                </a>
              </div>
              <div>
                <span className="font-semibold">Issuer:</span> {collegeDetails.issuer}
              </div>
            </div>
          )}
        </form>

        <form
          onSubmit={handleCourseraVerify}
          className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/40 p-4"
        >
          <h2 className="text-sm font-semibold text-slate-50">Coursera</h2>
          <p className="text-xs text-slate-300">
            Validates via the official Coursera public verification page.
          </p>
          <div className="space-y-1 text-xs">
            <label className="block text-slate-300" htmlFor="coursera-input">
              Certificate ID or verification URL
            </label>
            <input
              id="coursera-input"
              type="text"
              required
              value={courseraInput}
              onChange={(e) => setCourseraInput(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-50 outline-none focus:border-sky-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="mt-1 inline-flex items-center justify-center rounded-md bg-sky-600 px-3 py-1 text-xs font-medium text-white hover:bg-sky-500 disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify"}
          </button>
        </form>

        <form
          onSubmit={handleLinkedinVerify}
          className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/40 p-4"
        >
          <h2 className="text-sm font-semibold text-slate-50">LinkedIn Learning</h2>
          <p className="text-xs text-slate-300">
            Validates using the public LinkedIn Learning certificate URL.
          </p>
          <div className="space-y-1 text-xs">
            <label className="block text-slate-300" htmlFor="linkedin-url">
              Public certificate URL
            </label>
            <input
              id="linkedin-url"
              type="url"
              required
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-50 outline-none focus:border-sky-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="mt-1 inline-flex items-center justify-center rounded-md bg-amber-600 px-3 py-1 text-xs font-medium text-white hover:bg-amber-500 disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify"}
          </button>
        </form>
      </div>

      {status && <StatusAlert kind={status.kind} message={status.message} />}
    </section>
  );
}
