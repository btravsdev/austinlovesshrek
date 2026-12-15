"use client";

import {
  ContentfulLivePreviewProvider,
  useContentfulInspectorMode,
  useContentfulLiveUpdates,
} from "@contentful/live-preview/react";
import { PageView, type FieldTag } from "@/components/page-view";
import { readPage } from "@/lib/map-page";

type LivePreviewProps = {
  entry: Record<string, unknown>;
  space: string;
  environment: string;
};

export function LivePreview({ entry, space, environment }: LivePreviewProps) {
  return (
    <ContentfulLivePreviewProvider
      locale="en-US"
      space={space}
      environment={environment}
      enableInspectorMode
      enableLiveUpdates
    >
      <LivePreviewPage entry={entry} />
    </ContentfulLivePreviewProvider>
  );
}

function LivePreviewPage({ entry }: { entry: Record<string, unknown> }) {
  const inspectorProps = useContentfulInspectorMode();
  const updatedEntry = useContentfulLiveUpdates(entry);
  const page = readPage(updatedEntry);

  if (!page) {
    return null;
  }

  const tag: FieldTag = (entryId, fieldId) => inspectorProps({ entryId, fieldId }) ?? {};

  return <PageView page={page} tag={tag} />;
}
