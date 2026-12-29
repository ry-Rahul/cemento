/** Server only: calls the Apps Script in google-apps-script.gs. */
export async function callGoogleScript(
  action: "photo" | "saveSite",
  payload: Record<string, unknown>,
): Promise<{ link?: string }> {
  const url = process.env.GOOGLE_SCRIPT_URL;
  const secret = process.env.GOOGLE_SCRIPT_SECRET;
  if (!url || !secret) {
    throw new Error("Set GOOGLE_SCRIPT_URL and GOOGLE_SCRIPT_SECRET");
  }

  const response = await fetch(url, {
    method: "POST",
    body: JSON.stringify({ ...payload, action, secret }),
    signal: AbortSignal.timeout(55_000),
  });
  // Apps Script answers with an HTML page when it is deployed incorrectly.
  const result = await response.json().catch(() => null);
  if (!result?.ok) {
    throw new Error(
      `Google script failed (HTTP ${response.status}): ${result?.error ?? "not a JSON reply, check the web app's access setting"}`,
    );
  }
  return result;
}
