"use client";

import { useState } from "react";
import { Toast, type ToastMessage } from "@/components/toast";
import {
  DEFAULT_WORD_LIMIT,
  HIGHLIGHTS,
  MAX_NOTES_LENGTH,
  SERVICES,
  WORD_LIMITS,
  parseReviewInput,
  type ReviewErrors,
} from "@/lib/review";

const optionClass =
  "flex cursor-pointer items-center justify-center rounded-lg border border-line bg-surface px-4 py-3 text-center font-medium has-checked:border-primary has-checked:bg-primary has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-focus has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background";

const textareaClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-focus focus:ring-1 focus:ring-focus aria-invalid:border-red-600 dark:aria-invalid:border-red-400";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-red-600 dark:text-red-400">
      {message}
    </p>
  );
}

export function ReviewForm() {
  const [errors, setErrors] = useState<ReviewErrors>({});
  const [review, setReview] = useState("");
  const [writing, setWriting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setToast(null);

    const parsed = parseReviewInput({
      service: data.get("service"),
      highlights: data.getAll("highlights"),
      notes: data.get("notes"),
      wordLimit: Number(data.get("wordLimit")),
    });
    setErrors(parsed.errors ?? {});
    if (parsed.errors) {
      const { errors } = parsed;
      const first = (["service", "highlights", "notes"] as const).find(
        (name) => errors[name],
      );
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setWriting(true);
    try {
      const response = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.review),
      });
      if (response.status === 429) {
        setToast({
          type: "error",
          text: "Too many reviews right now. Please try again in a minute.",
        });
        return;
      }
      if (!response.ok) throw new Error("Request failed");
      setReview((await response.json()).review);
      setToast({ type: "success", text: "Your review is ready." });
    } catch {
      setToast({
        type: "error",
        text: "Couldn't write the review. Please try again.",
      });
    } finally {
      setWriting(false);
    }
  }

  async function copyReview() {
    try {
      await navigator.clipboard.writeText(review);
      setToast({ type: "success", text: "Review copied." });
    } catch {
      setToast({
        type: "error",
        text: "Couldn't copy. Select the text and copy it yourself.",
      });
    }
  }

  return (
    <>
      <form
        onSubmit={handleSubmit}
        onChange={(event) => {
          const { name } = event.target as unknown as HTMLInputElement;
          setErrors((current) => ({
            ...current,
            [name]: undefined,
            // Notes can be given instead of highlights.
            ...(name === "notes" && { highlights: undefined }),
          }));
        }}
        noValidate
        className="flex flex-col gap-6"
      >
        <fieldset aria-describedby={errors.service && "service-error"}>
          <legend className="mb-2 font-medium">Which service did you use? *</legend>
          <div className="grid grid-cols-2 gap-2">
            {SERVICES.map((service) => (
              <label key={service} className={optionClass}>
                <input
                  type="radio"
                  name="service"
                  value={service}
                  className="sr-only"
                />
                {service}
              </label>
            ))}
          </div>
          <FieldError id="service-error" message={errors.service} />
        </fieldset>

        <fieldset aria-describedby={errors.highlights && "highlights-error"}>
          <legend className="mb-2 font-medium">What applies?</legend>
          <div className="flex flex-wrap gap-2">
            {HIGHLIGHTS.map((highlight) => (
              <label key={highlight} className={optionClass}>
                <input
                  type="checkbox"
                  name="highlights"
                  value={highlight}
                  className="sr-only"
                />
                {highlight}
              </label>
            ))}
          </div>
          <FieldError id="highlights-error" message={errors.highlights} />
        </fieldset>

        <div>
          <label htmlFor="notes" className="mb-2 block font-medium">
            Your experience in a line or two (optional)
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            maxLength={MAX_NOTES_LENGTH}
            placeholder="What work was done, and how did it go? Hindi, English or Hinglish is fine."
            aria-invalid={Boolean(errors.notes)}
            aria-describedby={errors.notes && "notes-error"}
            className={textareaClass}
          />
          <FieldError id="notes-error" message={errors.notes} />
        </div>

        <fieldset>
          <legend className="mb-2 font-medium">Review length</legend>
          <div className="grid grid-cols-3 gap-2">
            {WORD_LIMITS.map((limit) => (
              <label key={limit} className={optionClass}>
                <input
                  type="radio"
                  name="wordLimit"
                  value={limit}
                  defaultChecked={limit === DEFAULT_WORD_LIMIT}
                  className="sr-only"
                />
                {limit} words
              </label>
            ))}
          </div>
          <p className="mt-2 text-sm">
            For a longer review, tap more options or add more details.
          </p>
        </fieldset>

        <button
          type="submit"
          disabled={writing}
          className="rounded-lg bg-primary px-5 py-3 font-medium text-white outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50"
        >
          {writing ? "Writing…" : review ? "Write again" : "Write review"}
        </button>
      </form>

      {review && (
        <section className="mt-8 flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
          <label htmlFor="review" className="text-lg font-semibold">
            Your review
          </label>
          <textarea
            id="review"
            rows={9}
            value={review}
            onChange={(event) => setReview(event.target.value)}
            className={`${textareaClass} field-sizing-content`}
          />
          <p className="text-sm">
            Edit anything that isn&apos;t right, then post it from your own
            account.
          </p>
          <button
            type="button"
            onClick={copyReview}
            className="rounded-lg border border-line px-4 py-3 font-medium outline-none hover:border-focus focus-visible:ring-2 focus-visible:ring-focus"
          >
            Copy review
          </button>
        </section>
      )}

      <Toast message={toast} onClose={setToast} />
    </>
  );
}
