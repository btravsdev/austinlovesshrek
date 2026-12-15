import { verifyRequest } from "@contentful/node-apps-toolkit";
import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { cacheTagsForWebhook, webhookEnvironmentId, webhookSpaceId } from "@/lib/contentful-webhook";

function headerRecord(headers: Headers) {
  const record: Record<string, string> = {};

  headers.forEach((value, key) => {
    record[key] = value;
  });

  return record;
}

export async function POST(request: NextRequest) {
  const secret = process.env.CONTENTFUL_WEBHOOK_SECRET;

  if (!secret || !/^[0-9a-zA-Z+/=_-]{64}$/.test(secret)) {
    console.error("CONTENTFUL_WEBHOOK_SECRET must be the 64-character Contentful signing secret");
    return Response.json({ message: "Webhook secret is not configured" }, { status: 500 });
  }

  const body = await request.text();
  const path = `${request.nextUrl.pathname}${request.nextUrl.search}`;

  try {
    const verified = verifyRequest(
      secret,
      {
        method: "POST",
        path,
        headers: headerRecord(request.headers),
        body,
      },
      // Contentful retries the original signed request. A short TTL would reject those retries.
      0,
    );

    if (!verified) {
      return Response.json({ message: "Invalid webhook signature" }, { status: 401 });
    }
  } catch (error) {
    console.error("Contentful webhook verification failed", error instanceof Error ? error.name : "Error");
    return Response.json({ message: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: unknown;

  try {
    payload = JSON.parse(body) as unknown;
  } catch {
    return Response.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const spaceId = webhookSpaceId(payload);
  if (spaceId && process.env.CONTENTFUL_SPACE_ID && spaceId !== process.env.CONTENTFUL_SPACE_ID) {
    return Response.json({ message: "Unexpected Contentful space" }, { status: 401 });
  }

  const environment = process.env.CONTENTFUL_ENVIRONMENT || "master";
  const payloadEnvironment = webhookEnvironmentId(payload);
  if (payloadEnvironment && payloadEnvironment !== environment) {
    return Response.json({ revalidated: false });
  }

  const topic = request.headers.get("x-contentful-topic") ?? "";
  const tags = cacheTagsForWebhook(topic, payload);

  if (tags.length === 0) {
    return Response.json({ revalidated: false });
  }

  tags.forEach((tag) => {
    revalidateTag(tag, { expire: 0 });
  });

  return Response.json({ revalidated: true, tags });
}
