import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { LivePreview } from "@/components/live-preview";
import { getPreviewPageEntry } from "@/lib/contentful";

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
};

function readSlug(value: string | string[] | undefined) {
  if (typeof value === "string" && value.length > 0) {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string" && value[0].length > 0) {
    return value[0];
  }

  return "home";
}

async function PreviewContent({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string | string[] }>;
}) {
  const slug = readSlug((await searchParams).slug);
  const entry = await getPreviewPageEntry(slug);

  if (!entry) {
    notFound();
  }

  return (
    <LivePreview
      entry={entry}
      space={process.env.CONTENTFUL_SPACE_ID ?? ""}
      environment={process.env.CONTENTFUL_ENVIRONMENT || "master"}
    />
  );
}

export default function PreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<p className="px-6 py-12 text-lg">Loading preview…</p>}>
      <PreviewContent searchParams={searchParams} />
    </Suspense>
  );
}
