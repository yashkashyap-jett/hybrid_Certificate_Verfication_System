import { NextResponse } from "next/server";
import { z } from "zod";

const courseraSchema = z
  .object({
    url: z.string().url().optional(),
    id: z.string().trim().min(1).optional(),
  })
  .refine((data) => data.url || data.id, {
    message: "Provide either a Coursera verification URL or certificate ID.",
  });

function buildCourseraUrl(input: { url?: string | null; id?: string | null }): string {
  if (input.url) {
    return input.url;
  }
  if (input.id) {
    return `https://www.coursera.org/account/accomplishments/certificate/${input.id}`;
  }
  throw new Error("Missing Coursera URL or ID");
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = courseraSchema.parse(json);

    const verificationUrl = buildCourseraUrl(parsed);

    const res = await fetch(verificationUrl, {
      method: "GET",
      redirect: "follow",
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          status: "FAKE",
          reason: `Verification page responded with status ${res.status}`,
        },
        { status: 200 }
      );
    }

    const html = await res.text();
    const lower = html.toLowerCase();
    const isLikelyReal = lower.includes("coursera") && lower.includes("certificate");
    const status: "REAL" | "FAKE" = isLikelyReal ? "REAL" : "FAKE";

    return NextResponse.json(
      {
        status,
        reason: isLikelyReal
          ? "Public Coursera verification page loaded successfully."
          : "Could not find expected Coursera certificate markers on the page.",
        url: verificationUrl,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Coursera verification error", error);
    return NextResponse.json(
      { error: "Unexpected error during Coursera verification." },
      { status: 500 }
    );
  }
}
