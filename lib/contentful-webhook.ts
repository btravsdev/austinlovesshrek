import { pageCacheTag, pagesCacheTag } from "@/lib/contentful";

const revalidateTopics = new Set([
  "ContentManagement.Entry.publish",
  "ContentManagement.Entry.unpublish",
  "ContentManagement.Entry.delete",
  "ContentManagement.Entry.archive",
  "ContentManagement.Asset.publish",
  "ContentManagement.Asset.unpublish",
  "ContentManagement.Asset.delete",
  "ContentManagement.Asset.archive",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readLinkedId(value: unknown) {
  if (!isRecord(value) || !isRecord(value.sys) || typeof value.sys.id !== "string") {
    return null;
  }

  return value.sys.id;
}

function readSlug(fields: Record<string, unknown>) {
  const slug = fields.slug;

  if (typeof slug === "string" && slug.length > 0) {
    return slug;
  }

  if (!isRecord(slug)) {
    return null;
  }

  const localized = Object.values(slug).find((value) => typeof value === "string" && value.length > 0);
  return typeof localized === "string" ? localized : null;
}

export function cacheTagsForWebhook(topic: string, body: unknown) {
  if (!revalidateTopics.has(topic) || !isRecord(body) || !isRecord(body.sys)) {
    return [];
  }

  const tags = [pagesCacheTag];
  const contentTypeId = readLinkedId(body.sys.contentType);

  if (contentTypeId === "page") {
    const slug = isRecord(body.fields) ? readSlug(body.fields) : null;
    if (slug) {
      tags.push(pageCacheTag(slug));
    }
  }

  return tags;
}

export function webhookEnvironmentId(body: unknown) {
  if (!isRecord(body) || !isRecord(body.sys)) {
    return null;
  }

  return readLinkedId(body.sys.environment);
}

export function webhookSpaceId(body: unknown) {
  if (!isRecord(body) || !isRecord(body.sys)) {
    return null;
  }

  return readLinkedId(body.sys.space);
}
