import { NextResponse } from "next/server";

const PINATA_ENDPOINT = "https://api.pinata.cloud/pinning/pinFileToIPFS";

export const runtime = "nodejs";

/**
 * POST /api/upload
 *
 * Handles uploading a certificate PDF to IPFS and returns the CID.
 * The actual blockchain write is performed on the client using MetaMask
 * and the returned CID.
 */
export async function POST(request: Request) {
  try {
    const pinataJwt = process.env.IPFS_PINATA_JWT;
    if (!pinataJwt) {
      return NextResponse.json(
        { error: "IPFS upload is not configured. Set IPFS_PINATA_JWT in your environment." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Missing file field in form-data." },
        { status: 400 }
      );
    }

    if (file.type && file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Only PDF certificate files are allowed." },
        { status: 400 }
      );
    }

    const outboundForm = new FormData();
    outboundForm.append("file", file);

    const uploadRes = await fetch(PINATA_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${pinataJwt}`,
      },
      body: outboundForm,
    });

    if (!uploadRes.ok) {
      const text = await uploadRes.text();
      return NextResponse.json(
        { error: "Failed to upload to IPFS", details: text },
        { status: 502 }
      );
    }

    const json = (await uploadRes.json()) as { IpfsHash?: string };
    const cid = json.IpfsHash;

    if (!cid) {
      return NextResponse.json(
        { error: "IPFS service did not return a CID." },
        { status: 502 }
      );
    }

    return NextResponse.json({ cid }, { status: 200 });
  } catch (error) {
    console.error("Upload error", error);
    return NextResponse.json(
      { error: "Unexpected error while uploading certificate." },
      { status: 500 }
    );
  }
}
