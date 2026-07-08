import { NextResponse } from "next/server";
import { z } from "zod";
import { JsonRpcProvider } from "ethers";
import { CERTIFICATE_REGISTRY_ABI } from "@/lib/blockchain";

const verifySchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("college"),
    certificateId: z.string().trim().min(1),
  }),
  z.object({
    type: z.literal("coursera"),
    url: z.string().url().optional(),
    id: z.string().trim().min(1).optional(),
  }).refine((d) => d.url || d.id, {
    message: "Provide a Coursera verification URL or ID.",
  }),
  z.object({
    type: z.literal("linkedin"),
    url: z.string().url(),
  }),
]);

function getRpcProvider() {
  const rpcUrl = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL;
  if (!rpcUrl) {
    throw new Error("NEXT_PUBLIC_SEPOLIA_RPC_URL is not set.");
  }
  return new JsonRpcProvider(rpcUrl);
}

function getContractAddress() {
  const address = process.env.NEXT_PUBLIC_CERTIFICATE_CONTRACT_ADDRESS;
  if (!address) {
    throw new Error("NEXT_PUBLIC_CERTIFICATE_CONTRACT_ADDRESS is not set.");
  }
  return address;
}

async function verifyCollege(certificateId: string) {
  const provider = getRpcProvider();
  const address = getContractAddress();
  try {
    const contract = new (await import("ethers")).Contract(
      address,
      CERTIFICATE_REGISTRY_ABI,
      provider
    );

    const { keccak256, toUtf8Bytes } = await import("ethers");
    const idBytes32 = keccak256(toUtf8Bytes(certificateId));

    const result = await contract.getCertificate(idBytes32);
    const exists: boolean = result[0];

    if (!exists) {
      return {
        status: "FAKE" as const,
        exists: false,
        reason: "Certificate ID not found on-chain.",
      };
    }

    return {
      status: "REAL" as const,
      exists: true,
      studentName: result[1] as string,
      course: result[2] as string,
      ipfsHash: result[3] as string,
      issuedAt: Number(result[4]),
      issuer: result[5] as string,
      reason: "Certificate exists on-chain.",
    };
  } catch (err) {
    console.error("College verification RPC error", err);
    return {
      status: "UNVERIFIED" as const,
      exists: false,
      reason: "Blockchain unavailable or RPC error while verifying certificate.",
    };
  }
}

function buildCourseraUrl(input: { url?: string | null; id?: string | null }): string {
  if (input.url) return input.url;
  if (input.id) {
    // As per spec, verify endpoints should use /verify/{id}
    return `https://www.coursera.org/verify/${input.id}`;
  }
  throw new Error("Missing Coursera URL or ID");
}

async function verifyCoursera(urlOrId: { url?: string; id?: string }) {
  let verificationUrl: string;
  try {
    verificationUrl = buildCourseraUrl(urlOrId);
  } catch {
    return {
      status: "FAKE" as const,
      reason: "Invalid Coursera URL or certificate ID format.",
      url: urlOrId.url || "",
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(verificationUrl);
  } catch {
    return {
      status: "FAKE" as const,
      reason: "Invalid Coursera verification URL.",
      url: verificationUrl,
    };
  }

  const hostnameOk =
    parsed.hostname === "www.coursera.org" || parsed.hostname.endsWith(".coursera.org");
  const pathOk =
    /^\/account\/accomplishments\/(certificate|verify)\//.test(parsed.pathname);

  if (!hostnameOk || !pathOk) {
    return {
      status: "FAKE" as const,
      reason: "URL does not match Coursera certificate verification pattern.",
      url: verificationUrl,
    };
  }

  let res: Response;
  try {
    res = await fetch(verificationUrl, {
      method: "GET",
      redirect: "follow",
    });
  } catch (err) {
    console.error("Coursera fetch error", err);
    return {
      status: "UNVERIFIED" as const,
      reason: "Could not reach Coursera verification page.",
      url: verificationUrl,
    };
  }

  if (!res.ok) {
    return {
      status: "FAKE" as const,
      reason: `Verification page responded with status ${res.status}`,
      url: verificationUrl,
    };
  }

  const html = await res.text();
  const lower = html.toLowerCase();
  const hasBrand = lower.includes("coursera");
  const hasCertificate = lower.includes("certificate") || lower.includes("accomplishment");
  const hasMetaSite = lower.includes("og:site_name") && lower.includes("coursera");

  const isLikelyReal = hostnameOk && pathOk && hasBrand && hasCertificate && hasMetaSite;
  const status: "REAL" | "FAKE" | "UNVERIFIED" = isLikelyReal
    ? "REAL"
    : "FAKE";

  return {
    status,
    reason: isLikelyReal
      ? "Coursera verification page appears valid for this certificate."
      : "Could not confirm this as a valid Coursera certificate page.",
    url: verificationUrl,
  };
}

function isLikelyLinkedInLearningUrl(url: string): boolean {
  const lower = url.toLowerCase();
  // Strictly enforce the certificates path as per requirements.
  return lower.startsWith("https://www.linkedin.com/learning/certificates/");
}

async function verifyLinkedIn(url: string) {
  try {
    // Validate URL format early; we only care that it parses.
    void new URL(url);
  } catch {
    return {
      status: "FAKE" as const,
      reason: "Invalid LinkedIn Learning certificate URL.",
      url,
    };
  }

  if (!isLikelyLinkedInLearningUrl(url)) {
    return {
      status: "FAKE" as const,
      reason: "URL does not look like a LinkedIn Learning certificate URL.",
      url,
    };
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: "GET",
      redirect: "follow",
    });
  } catch (err) {
    console.error("LinkedIn fetch error", err);
    return {
      status: "UNVERIFIED" as const,
      reason: "Could not reach LinkedIn Learning certificate page.",
      url,
    };
  }

  if (!res.ok) {
    return {
      status: "FAKE" as const,
      reason: `Certificate page responded with status ${res.status}`,
      url,
    };
  }

  const html = await res.text();
  const lower = html.toLowerCase();
  const hasBrand = lower.includes("linkedin");
  const hasLearning = lower.includes("linkedin learning") || lower.includes("learning");

  const isLikelyReal = hasBrand && hasLearning;
  const status: "REAL" | "FAKE" | "UNVERIFIED" = isLikelyReal
    ? "REAL"
    : "FAKE";

  return {
    status,
    reason: isLikelyReal
      ? "LinkedIn Learning certificate page appears valid."
      : "Could not confirm this as a valid LinkedIn Learning certificate page.",
    url,
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifySchema.parse(body);

    if (parsed.type === "college") {
      const result = await verifyCollege(parsed.certificateId);
      return NextResponse.json(result, { status: 200 });
    }

    if (parsed.type === "coursera") {
      const result = await verifyCoursera({ url: parsed.url, id: parsed.id });
      return NextResponse.json(result, { status: 200 });
    }

    if (parsed.type === "linkedin") {
      const result = await verifyLinkedIn(parsed.url);
      return NextResponse.json(result, { status: 200 });
    }

    return NextResponse.json({ error: "Unsupported verification type." }, { status: 400 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Verification error", error);
    return NextResponse.json(
      { error: "Unexpected error during verification." },
      { status: 500 }
    );
  }
}
