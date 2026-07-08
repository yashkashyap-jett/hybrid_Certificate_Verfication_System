"use client";

import { FormEvent, useState } from "react";
import { getSigner } from "@/lib/metamask";
import { getCertificateContract, hashCertificateId } from "@/lib/blockchain";
import { uploadCertificatePdf } from "@/lib/ipfs";
import { StatusAlert, type StatusKind } from "@/components/StatusAlert";

export default function UploadPage() {
  const [certificateId, setCertificateId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [course, setCourse] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ kind: StatusKind; message: string } | null>(
    null
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus(null);

    if (!file) {
      setStatus({ kind: "error", message: "Please choose a PDF certificate file." });
      return;
    }

    try {
      setSubmitting(true);

      // 1) Upload PDF to IPFS through the backend.
      const cid = await uploadCertificatePdf(file);

      // 2) Use MetaMask to write certificate data on-chain.
      const signer = await getSigner();
      const contract = getCertificateContract(signer);
      const idBytes32 = hashCertificateId(certificateId);

      const tx = await contract.issueCertificate(
        idBytes32,
        studentName,
        course,
        cid
      );

      await tx.wait();

      setStatus({
        kind: "success",
        message: "Certificate issued successfully on-chain and stored on IPFS.",
      });

      setCertificateId("");
      setStudentName("");
      setCourse("");
      setFile(null);
    } catch (error: unknown) {
      console.error("Upload/issue error", error);
      setStatus({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "Failed to issue certificate. Please check MetaMask and your network.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
          Upload / Issue Certificates
        </h1>
        <p className="max-w-2xl text-sm text-slate-300">
          Upload a college certificate PDF to IPFS and write its hash and metadata
          to the CertificateRegistry smart contract on Sepolia.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/40 p-4"
        >
          <h2 className="text-sm font-semibold text-slate-50">College certificate</h2>
          <p className="text-xs text-slate-300">
            This flow requires MetaMask and will send an on-chain transaction from
            your connected wallet.
          </p>

          <div className="space-y-1 text-xs">
            <label className="block text-slate-300" htmlFor="certificateId">
              Certificate ID
            </label>
            <input
              id="certificateId"
              type="text"
              required
              value={certificateId}
              onChange={(e) => setCertificateId(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-50 outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1 text-xs">
            <label className="block text-slate-300" htmlFor="studentName">
              Student name
            </label>
            <input
              id="studentName"
              type="text"
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-50 outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1 text-xs">
            <label className="block text-slate-300" htmlFor="course">
              Course / Program
            </label>
            <input
              id="course"
              type="text"
              required
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-50 outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1 text-xs">
            <label className="block text-slate-300" htmlFor="file">
              Certificate PDF
            </label>
            <input
              id="file"
              type="file"
              accept="application/pdf"
              required
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-slate-200 file:mr-2 file:rounded-md file:border-none file:bg-slate-800 file:px-2 file:py-1 file:text-xs file:text-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex items-center justify-center rounded-md bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
          >
            {submitting ? "Issuing..." : "Upload & Issue"}
          </button>
        </form>

        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/40 p-4">
          <h2 className="text-sm font-semibold text-slate-50">MOOC certificates</h2>
          <p className="text-xs text-slate-300">
            Coursera and LinkedIn Learning certificates are verified using their
            public verification URLs. Use the Verify page to check those
            certificates and see REAL / FAKE results.
          </p>
        </div>
      </div>

      {status && <StatusAlert kind={status.kind} message={status.message} />}
    </section>
  );
}
