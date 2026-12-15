import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageView } from "@/components/page-view";
import { getPageBySlug } from "@/lib/contentful";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("home");

  return {
    title: page?.title || "Home",
  };
}

export default async function Home() {
  const page = await getPageBySlug("home");

  if (!page) {
    notFound();
  }

  return <PageView page={page} />;
}
