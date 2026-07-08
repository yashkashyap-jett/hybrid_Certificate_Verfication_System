const DEFAULT_GATEWAY = "https://ipfs.io/ipfs/";

export function buildIpfsUrl(cid: string): string {
  if (!cid) {
    throw new Error("CID is required to build IPFS URL");
  }
  const base = process.env.NEXT_PUBLIC_IPFS_GATEWAY || DEFAULT_GATEWAY;
  return `${base.replace(/\/$/, "")}/${cid}`;
}

/**
 * Client-side helper to upload a certificate PDF to the backend, which in
 * turn pins it to IPFS and returns the resulting CID.
 */
export async function uploadCertificatePdf(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const json = (await res.json()) as { cid?: string; error?: string };

  if (!res.ok || !json.cid) {
    throw new Error(json.error || "Failed to upload certificate to IPFS.");
  }

  return json.cid;
}
