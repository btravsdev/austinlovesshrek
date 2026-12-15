import type { Document } from "@contentful/rich-text-types";

export type ContentImage = {
  url: string;
  alt: string;
  width: number;
  height: number;
};

export type TextAndImageBlock = {
  id: string;
  title: string;
  body: Document | null;
  image: ContentImage | null;
};

export type Post = {
  id: string;
  title: string;
  slug: string;
  blocks: TextAndImageBlock[];
};

export type PageContent = {
  id: string;
  title: string;
  slug: string;
  hero: ContentImage | null;
  posts: Post[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function readImage(value: unknown): ContentImage | null {
  if (!isRecord(value) || !isRecord(value.fields) || !isRecord(value.fields.file)) {
    return null;
  }

  const file = value.fields.file;
  const url = readString(file.url);
  const details = isRecord(file.details) ? file.details : null;
  const image = details && isRecord(details.image) ? details.image : null;
  const width = typeof image?.width === "number" ? image.width : 0;
  const height = typeof image?.height === "number" ? image.height : 0;

  if (!url || !width || !height) {
    return null;
  }

  return {
    url: url.startsWith("//") ? `https:${url}` : url,
    alt: readString(value.fields.description) || readString(value.fields.title),
    width,
    height,
  };
}

function readRichText(value: unknown): Document | null {
  if (!isRecord(value) || value.nodeType !== "document" || !Array.isArray(value.content)) {
    return null;
  }

  return value as unknown as Document;
}

function readBlocks(value: unknown): TextAndImageBlock[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (!isRecord(item) || !isRecord(item.sys) || !isRecord(item.fields)) {
      return [];
    }

    const id = readString(item.sys.id);
    if (!id) {
      return [];
    }

    return [
      {
        id,
        title: readString(item.fields.title),
        body: readRichText(item.fields.body),
        image: readImage(item.fields.img),
      },
    ];
  });
}

function readPosts(value: unknown): Post[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (!isRecord(item) || !isRecord(item.sys) || item.sys.type !== "Entry" || !isRecord(item.fields)) {
      return [];
    }

    const id = readString(item.sys.id);
    if (!id) {
      return [];
    }

    return [
      {
        id,
        title: readString(item.fields.title),
        slug: readString(item.fields.slug),
        blocks: readBlocks(item.fields.content),
      },
    ];
  });
}

export function readPage(value: unknown): PageContent | null {
  if (!isRecord(value) || !isRecord(value.sys) || !isRecord(value.fields)) {
    return null;
  }

  return {
    id: readString(value.sys.id),
    title: readString(value.fields.title),
    slug: readString(value.fields.slug),
    hero: readImage(value.fields.hero),
    posts: readPosts(value.fields.content),
  };
}
