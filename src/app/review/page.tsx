import type { Metadata } from "next";
import { ReviewForm } from "@/components/review-form";

export const metadata: Metadata = {
  title: "Write a review | Cemento",
  description: "Tell us about your experience and get help writing your review.",
};

export default function ReviewPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-10">
      <h1 className="mb-2 text-2xl font-semibold">Write a review</h1>
      <p className="mb-8">
        Used one of our services? Tell us how it went, and AI will help you put
        it into words.
      </p>
      <ReviewForm />
    </main>
  );
}
