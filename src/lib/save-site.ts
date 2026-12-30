import type { SiteDetails } from "@/lib/site-details";

const MAX_SIDE = 2000;

// Remembers finished uploads so that retrying a failed save doesn't repeat them.
const uploadedLinks = new WeakMap<File, string>();

/** Shrinks a photo to a JPEG, which also removes its embedded GPS location. */
async function shrinkPhoto(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(
      `Couldn't read "${file.name}". Remove it or use a JPG or PNG photo.`,
    );
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!blob) throw new Error(`Couldn't read "${file.name}".`);
  return blob;
}

async function post(url: string, init: RequestInit, failure: string) {
  const response = await fetch(url, { method: "POST", ...init }).catch(
    () => null,
  );
  if (!response?.ok) throw new Error(failure);
  return response.json();
}

/** Uploads the photos one by one, then saves the details with their links. */
export async function saveSite(
  details: SiteDetails,
  photos: File[],
  onProgress: (message: string) => void,
  onPhotosUploaded: (count: number) => void,
) {
  const photoLinks: string[] = [];
  let uploaded = 0;
  for (const [index, file] of photos.entries()) {
    let link = uploadedLinks.get(file);
    if (!link) {
      onProgress(`Uploading photo ${index + 1} of ${photos.length}…`);
      const body = new FormData();
      body.append("photo", await shrinkPhoto(file), "photo.jpg");
      const result = await post(
        "/api/photos",
        { body },
        `Couldn't upload photo ${index + 1}. Please try again.`,
      );
      link = result.link as string;
      uploadedLinks.set(file, link);
      uploaded += 1;
    }
    photoLinks.push(link);
  }

  if (uploaded > 0) onPhotosUploaded(uploaded);

  onProgress("Saving…");
  await post(
    "/api/sites",
    {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...details, photoLinks }),
    },
    "Couldn't save the site details. Please try again.",
  );
}
