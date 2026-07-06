import { useMemo, useState } from 'react';
import { useAction, useMutation, useQuery } from 'convex/react';
import type { GenericId } from 'convex/values';
import { api } from '@wabrix/backend/convex/_generated/api';
import type { DashboardWorkspace } from '../DashboardRoot';
import { KnowledgePage, type KnowledgePageProps } from './KnowledgePage';
import type { KnowledgeChunkItem, KnowledgeDoc, KnowledgeLiveBridge } from './knowledgeTypes';

function formatTimestamp(ms: number): string {
  const d = new Date(ms);
  return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;
}

function mapDocType(
  sourceType: 'inline' | 'website' | 'pdf' | 'document',
  originalFormat: string,
): { type: KnowledgeDoc['type']; formatLabel: string } {
  if (sourceType === 'website') return { type: 'url', formatLabel: 'URL' };
  if (sourceType === 'pdf' || originalFormat === 'pdf') {
    return { type: 'pdf', formatLabel: 'PDF' };
  }
  return {
    type: 'markdown',
    formatLabel: originalFormat === 'plain_text' ? 'TXT' : originalFormat.toUpperCase(),
  };
}

function LiveKnowledgePage(props: KnowledgePageProps) {
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const state = useQuery(api.knowledge.getKnowledgeBaseState, {});
  const rawChunks = useQuery(
    api.knowledge.getKnowledgeSourceChunks,
    selectedSourceId ? { sourceId: selectedSourceId as GenericId<'knowledgeSources'> } : 'skip',
  );

  const generateUploadUrl = useMutation(api.knowledge.generateKnowledgeUploadUrl);
  const deleteSource = useMutation(api.knowledge.deleteKnowledgeSource);
  const ingestSource = useAction(api.knowledgeActions.ingestKnowledgeSource);

  const docs = useMemo<KnowledgeDoc[]>(() => {
    if (!state) return [];
    return state.sources.map((src) => {
      const { type, formatLabel } = mapDocType(src.sourceType, src.originalFormat);
      const estimatedTokens = Math.max(1, Math.round(src.markdownContent.length / 4));
      return {
        id: src.id,
        title: src.title,
        type,
        formatLabel,
        status: src.status,
        chunkCount: src.chunkCount,
        totalTokens: estimatedTokens,
        avgSim: 0.9,
        size: src.sourceUrl ? 'Web Crawl' : `${Math.max(1, Math.round(src.markdownContent.length / 1024))} KB`,
        updatedAt: formatTimestamp(src.createdAt),
        chunks: [
          {
            id: `${src.id}-preview`,
            section: src.status === 'ready' ? 'Indexed Preview' : src.status.toUpperCase(),
            tokens: estimatedTokens,
            similarity: 0.9,
            content: src.previewMarkdown || '(No preview content)',
          },
        ],
      };
    });
  }, [state]);

  const selectedChunks = useMemo<KnowledgeChunkItem[] | undefined>(() => {
    if (!rawChunks) return undefined;
    return rawChunks.map((chunk) => ({
      id: chunk.id,
      section: `Chunk #${chunk.chunkIndex + 1}`,
      tokens: chunk.tokenEstimate,
      similarity: 0.9,
      content: chunk.content,
    }));
  }, [rawChunks]);

  const runTask = async (fn: () => Promise<unknown>) => {
    setError(null);
    setSubmitting(true);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Knowledge operation failed.');
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const liveBridge: KnowledgeLiveBridge = {
    loading: state === undefined,
    docs,
    selectedChunks,
    chunksLoading: Boolean(selectedSourceId) && rawChunks === undefined,
    canManage: state?.canManage ?? false,
    submitting,
    error,
    onSelectDoc: (id) => setSelectedSourceId(id),
    onIngestFile: async (file) => {
      await runTask(async () => {
        const uploadUrl = await generateUploadUrl({});
        const res = await fetch(uploadUrl, {
          method: 'POST',
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          body: file,
        });
        if (!res.ok) throw new Error('File upload failed.');
        const { storageId } = (await res.json()) as { storageId: GenericId<'_storage'> };
        const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
        await ingestSource({
          sourceType: isPdf ? 'pdf' : 'document',
          title: file.name,
          fileName: file.name,
          mimeType: file.type || undefined,
          storageId,
        });
      });
    },
    onIngestUrl: async (url, title) => {
      await runTask(() =>
        ingestSource({
          sourceType: 'website',
          url,
          title: title?.trim() || undefined,
        }),
      );
    },
    onIngestText: async (title, content) => {
      await runTask(() =>
        ingestSource({
          sourceType: 'inline',
          title: title.trim() || 'Inline SOP',
          content,
        }),
      );
    },
    onDeleteSource: async (id) => {
      await runTask(async () => {
        await deleteSource({ sourceId: id as GenericId<'knowledgeSources'> });
        if (selectedSourceId === id) setSelectedSourceId(null);
      });
    },
  };

  return <KnowledgePage {...props} liveBridge={liveBridge} />;
}

export function ConnectedKnowledgePage({
  workspace,
  ...props
}: KnowledgePageProps & { workspace: DashboardWorkspace }) {
  const previewParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('preview')
      : null;
  if (previewParam !== 'demo' && previewParam !== 'seeded' && !workspace.seeded && workspace.orgId) {
    return <LiveKnowledgePage {...props} />;
  }
  return <KnowledgePage {...props} />;
}
