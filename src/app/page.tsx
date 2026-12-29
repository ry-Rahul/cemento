import { SiteForm } from "@/components/site-form";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-10">
      <h1 className="mb-8 text-2xl font-semibold">Site details</h1>
      <SiteForm />
    </main>
  );
}
