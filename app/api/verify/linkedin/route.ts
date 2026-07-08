import { NextResponse } from "next/server";
import { z } from "zod";

const linkedinSchema = z.object({
  url: z.string().url(),
});

function isLikelyLinkedInLearningUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes("linkedin.com/learning") ||
    lower.includes("linkedin.com/learning/certificates") ||
    lower.includes("linkedin.com/learning/learning")
  );
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = linkedinSchema.parse(json);

    const { url } = parsed;

    if (!isLikelyLinkedInLearningUrl(url)) {
      return NextResponse.json(
        {
          status: "FAKE",
          reason: "URL does not look like a LinkedIn Learning certificate URL.",
          url,
        },
        { status: 200 }
      );
    }

    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          status: "FAKE",
          reason: `Certificate page responded with status ${res.status}`,
          url,
        },
        { status: 200 }
      );
    }

    const html = await res.text();
    const lower = html.toLowerCase();

    const isLikelyReal = lower.includes("linkedin") && lower.includes("learning");
    const status: "REAL" | "FAKE" = isLikelyReal ? "REAL" : "FAKE";

    return NextResponse.json(
      {
        status,
        reason: isLikelyReal
          ? "Public LinkedIn Learning certificate page loaded successfully."
          : "Could not find expected LinkedIn Learning markers on the page.",
        url,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("LinkedIn Learning verification error", error);
    return NextResponse.json(
      { error: "Unexpected error during LinkedIn Learning verification." },
      { status: 500 }
    );
  }
}
