import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "contentful";
import { readPage, type PageContent } from "@/lib/map-page";

export const pagesCacheTag = "pages";

export function pageCacheTag(slug: string) {
  return `page:${slug}`;
}

function createContentfulClient(preview: boolean) {
  const space = process.env.CONTENTFUL_SPACE_ID;
  const accessToken = preview
    ? process.env.CONTENTFUL_PREVIEW_ACCESS_TOKEN
    : process.env.CONTENTFUL_DELIVERY_ACCESS_TOKEN;
  const environment = process.env.CONTENTFUL_ENVIRONMENT || "master";

  if (!space || !accessToken) {
    throw new Error(
      preview
        ? "Missing CONTENTFUL_SPACE_ID or CONTENTFUL_PREVIEW_ACCESS_TOKEN"
        : "Missing CONTENTFUL_SPACE_ID or CONTENTFUL_DELIVERY_ACCESS_TOKEN",
    );
  }

  return createClient({
    space,
    accessToken,
    environment,
    host: preview ? "preview.contentful.com" : "cdn.contentful.com",
  });
}

export async function getPageBySlug(slug: string): Promise<PageContent | null> {
  "use cache";
  cacheLife("max");
  cacheTag(pagesCacheTag);
  cacheTag(pageCacheTag(slug));

  const client = createContentfulClient(false);
  const pages = await client.getEntries({
    content_type: "page",
    "fields.slug": slug,
    include: 3,
    limit: 1,
  });

  return readPage(pages.items[0]);
}

/**
 * Draft page for Live Preview. Left uncached so the preview route always
 * reads the current Contentful draft.
 */
export async function getPreviewPageEntry(slug: string) {
  const client = createContentfulClient(true);
  const pages = await client.getEntries({
    content_type: "page",
    "fields.slug": slug,
    include: 3,
    limit: 1,
  });

  return pages.items[0] ?? null;
}
