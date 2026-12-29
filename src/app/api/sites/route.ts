import { callGoogleScript } from "@/lib/google-script";
import { parseSiteDetails } from "@/lib/site-details";

export const maxDuration = 60;

const DRIVE_LINK = /^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view$/;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = parseSiteDetails(body ?? {});
  const photoLinks: unknown = body?.photoLinks;
  if (
    parsed.errors ||
    !Array.isArray(photoLinks) ||
    photoLinks.length === 0 ||
    photoLinks.length > 100 ||
    !photoLinks.every((link) => typeof link === "string" && DRIVE_LINK.test(link))
  ) {
    return Response.json({ error: "Invalid site details" }, { status: 400 });
  }

  try {
    await callGoogleScript("saveSite", { ...parsed.details, photoLinks });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Saving site failed:", error);
    return Response.json({ error: "Save failed" }, { status: 502 });
  }
}
