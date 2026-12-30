export const SERVICES = [
  "Cement",
  "Brikon Home Painting",
  "Waterproofing",
  "Interior",
] as const;

export const HIGHLIGHTS = [
  "Good quality",
  "On time",
  "Clean work",
  "Fair price",
  "Polite team",
  "Good communication",
  "Would use again",
  "Would recommend",
] as const;

export const WORD_LIMITS = [30, 50, 100] as const;
export const DEFAULT_WORD_LIMIT = 100;
export const MAX_NOTES_LENGTH = 500;

export type ReviewInput = {
  service: string;
  highlights: string[];
  notes: string;
  wordLimit: number;
};
export type ReviewErrors = Partial<
  Record<"service" | "highlights" | "notes", string>
>;

/** Validates the customer's answers. Used by both the form and the API. */
export function parseReviewInput(
  input: Record<string, unknown>,
): { review: ReviewInput; errors?: never } | { errors: ReviewErrors } {
  const errors: ReviewErrors = {};
  const service = SERVICES.find((item) => item === input.service);
  const wordLimit =
    WORD_LIMITS.find((item) => item === input.wordLimit) ?? DEFAULT_WORD_LIMIT;
  const notes = typeof input.notes === "string" ? input.notes.trim() : "";
  const selected = Array.isArray(input.highlights) ? input.highlights : [];
  const highlights = HIGHLIGHTS.filter((item) => selected.includes(item));

  if (!service) errors.service = "Select a service.";
  // The review is written only from these, so at least one is needed.
  if (highlights.length === 0 && !notes) {
    errors.highlights = "Tap at least one, or write about your experience below.";
  }
  if (notes.length > MAX_NOTES_LENGTH) {
    errors.notes = `Use at most ${MAX_NOTES_LENGTH} characters.`;
  }

  if (!service || errors.highlights || errors.notes) {
    return { errors };
  }
  return { review: { service, highlights, notes, wordLimit } };
}
