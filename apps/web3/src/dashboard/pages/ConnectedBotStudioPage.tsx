import { useMemo, useState } from 'react';
import { useAction, useMutation, useQuery } from 'convex/react';
import { api } from '@wabrix/backend/convex/_generated/api';
import type { DashboardWorkspace } from '../DashboardRoot';
import { BotStudioPage, type BotStudioPageProps } from './BotStudioPage';
import type {
  BotPreviewResult,
  BotStudioLiveBridge,
  BotStudioSavedConfig,
} from './botStudioTypes';

function LiveBotStudioPage(props: BotStudioPageProps) {
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const botState = useQuery(api.configuration.getBotStudioState, {});
  const saveBotStudioState = useMutation(api.configuration.saveBotStudioState);
  const previewBotReply = useAction(api.ai.previewBotReply);

  const savedConfig = useMemo<BotStudioSavedConfig | null>(() => {
    if (!botState) return null;
    const s = botState.state;
    return {
      name: s.name,
      defaultLanguage: s.defaultLanguage,
      systemPrompt: s.systemPrompt,
      localizedPromptTemplates: s.localizedPromptTemplates,
      providerType: s.providerType,
      modelId: s.modelId,
      endpointUrl: s.endpointUrl ?? '',
      temperature: s.temperature,
      maxTokens: s.maxTokens,
      hasApiKey: s.hasApiKey,
      escalationEnabled: s.escalationEnabled,
      escalationMessage: s.escalationMessage ?? '',
    };
  }, [botState]);

  const liveBridge: BotStudioLiveBridge = {
    loading: botState === undefined,
    canManage: botState?.canManage ?? false,
    saving,
    previewing,
    error,
    savedConfig,
    onSave: async (next) => {
      setError(null);
      setSaving(true);
      try {
        await saveBotStudioState({
          name: next.name,
          defaultLanguage: next.defaultLanguage,
          systemPrompt: next.systemPrompt,
          localizedPromptTemplates: next.localizedPromptTemplates,
          providerType: next.providerType,
          modelId: next.modelId,
          endpointUrl: next.endpointUrl || undefined,
          apiKey: next.apiKey || undefined,
          temperature: next.temperature,
          maxTokens: next.maxTokens,
          escalationEnabled: next.escalationEnabled,
          escalationMessage: next.escalationMessage || undefined,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save Bot Studio configuration.');
        throw err;
      } finally {
        setSaving(false);
      }
    },
    onPreviewReply: async (latestUserMessage, history): Promise<BotPreviewResult> => {
      setError(null);
      setPreviewing(true);
      try {
        const result = await previewBotReply({
          latestUserMessage,
          history,
        });
        const sources = result.knowledgeSourceTitles ?? [];
        const policies: string[] = [result.outputLanguage.toUpperCase()];
        if (result.guardrail?.flagged) policies.push('Guardrail Triggered');
        if (result.ragContextUsed) policies.push(`${result.ragChunkCount} chunks`);
        return {
          reply: result.content,
          reasoning: `Generated via ${result.modelId} (${result.modelProvider})${
            sources.length ? ` · Grounded in ${sources.join(', ')}` : ''
          }.`,
          sources,
          policies,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Preview failed.';
        setError(msg);
        throw err;
      } finally {
        setPreviewing(false);
      }
    },
  };

  return <BotStudioPage {...props} liveBridge={liveBridge} />;
}

export function ConnectedBotStudioPage({
  workspace,
  ...props
}: BotStudioPageProps & { workspace: DashboardWorkspace }) {
  const previewParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('preview')
      : null;
  if (previewParam !== 'demo' && previewParam !== 'seeded' && !workspace.seeded && workspace.orgId) {
    return <LiveBotStudioPage {...props} />;
  }
  return <BotStudioPage {...props} />;
}
