import { callGoogleScript } from "@/lib/google-script";

export const maxDuration = 60;

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const photo = form?.get("photo");
  if (
    !(photo instanceof File) ||
    !/^image\/(jpeg|png|webp|heic|heif)$/.test(photo.type) ||
    photo.size > MAX_BYTES
  ) {
    return Response.json({ error: "Invalid photo" }, { status: 400 });
  }

  try {
    const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
    if (!folderId) throw new Error("Set GOOGLE_DRIVE_FOLDER_ID");
    const extension = photo.type.split("/")[1].replace("jpeg", "jpg");
    const { link } = await callGoogleScript("photo", {
      folderId,
      name: `site-${new Date().toISOString().replace(/[:.]/g, "-")}.${extension}`,
      type: photo.type,
      data: Buffer.from(await photo.arrayBuffer()).toString("base64"),
    });
    return Response.json({ link });
  } catch (error) {
    console.error("Photo upload failed:", error);
    return Response.json({ error: "Upload failed" }, { status: 502 });
  }
}
