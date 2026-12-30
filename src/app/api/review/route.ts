import { BusyError, writeReview } from "@/lib/gemini";
import { parseReviewInput } from "@/lib/review";

export const maxDuration = 60;

export async function POST(request: Request) {
  const parsed = parseReviewInput((await request.json().catch(() => null)) ?? {});
  if (parsed.errors) {
    return Response.json({ error: "Invalid review details" }, { status: 400 });
  }

  try {
    return Response.json({ review: await writeReview(parsed.review) });
  } catch (error) {
    console.error("Writing review failed:", error);
    if (error instanceof BusyError) {
      return Response.json({ error: "Too many requests" }, { status: 429 });
    }
    return Response.json({ error: "Writing failed" }, { status: 502 });
  }
}
