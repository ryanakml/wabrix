import { useMemo, useState } from 'react';
import { useAction, useMutation, useQuery } from 'convex/react';
import type { GenericId } from 'convex/values';
import { api } from '@wabrix/backend/convex/_generated/api';
import type { DashboardWorkspace } from '../DashboardRoot';
import { GatewayPage, type GatewayPageProps } from './GatewayPage';
import type {
  GatewayIntegrationSummary,
  GatewayLiveBridge,
  GatewayTemplateItem,
} from './gatewayTypes';

function formatError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : '';
  if (!raw) return fallback;
  const cleaned = raw
    .replace(/\[CONVEX[^\]]*\]\s*/g, '')
    .replace(/\[Request ID:[^\]]*\]\s*/g, '')
    .replace(/Server Error\s*/g, '')
    .replace(/Uncaught Error:\s*/g, '')
    .replace(/\s*at handler\s*\([^)]*\)\s*/g, '')
    .replace(/\s*Called by client\s*/g, '')
    .replace(/^Validation Error:\s*/i, '')
    .trim();
  return cleaned || fallback;
}

function deriveCallbackUrl(): string {
  const ingress = import.meta.env.VITE_INGRESS_URL?.trim();
  if (ingress) return ingress;
  const convexUrl = import.meta.env.VITE_CONVEX_URL?.trim() ?? '';
  if (convexUrl.includes('.convex.cloud')) {
    return `${convexUrl.replace('.convex.cloud', '.convex.site')}/whatsapp`;
  }
  return 'https://your-ingress-worker.workers.dev/webhooks/whatsapp';
}

function extractBodyText(components: unknown): string {
  if (!Array.isArray(components)) return '';
  const body = components.find(
    (c): c is { type?: string; text?: string } =>
      Boolean(c) && typeof c === 'object' && (c as { type?: string }).type === 'BODY',
  );
  return body?.text ?? '';
}

function LiveGatewayPage(props: GatewayPageProps) {
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const gw = useQuery(api.whatsapp.getWhatsAppIntegrationState, {});
  const saveIntegration = useMutation(api.whatsapp.saveWhatsAppIntegration);
  const disconnectIntegration = useMutation(api.whatsapp.disconnectWhatsAppIntegration);
  const archiveTemplate = useMutation(api.whatsapp.archiveWhatsAppTemplate);
  const syncTemplates = useAction(api.whatsappAction.syncWhatsAppTemplates);
  const refreshLifecycle = useAction(api.whatsappAction.refreshWhatsAppLifecycle);

  const callbackUrl = useMemo(() => deriveCallbackUrl(), []);

  const integration = useMemo<GatewayIntegrationSummary | null>(() => {
    if (!gw) return null;
    const s = gw.state;
    return {
      enabled: s.enabled,
      connectionStatus: s.connectionStatus,
      webhookStatus: s.webhookStatus,
      approvalStatus: s.approvalStatus,
      phoneVerificationStatus: s.phoneVerificationStatus,
      phoneNumberId: s.phoneNumberId ?? '',
      businessAccountId: s.businessAccountId ?? '',
      hasAccessToken: s.hasAccessToken,
      hasAppSecret: s.hasAppSecret,
      hasVerifyToken: s.hasVerifyToken,
      lastWebhookEventAt: s.lastWebhookEventAt,
      lastTemplateSyncAt: s.lastTemplateSyncAt,
      lastTemplateSyncError: s.lastTemplateSyncError,
      callbackUrl,
    };
  }, [gw, callbackUrl]);

  const templates = useMemo<GatewayTemplateItem[]>(() => {
    if (!gw) return [];
    return gw.templates
      .filter((t) => !t.archivedAt)
      .map((t) => ({
        id: t.id,
        name: t.name,
        category: t.category.toUpperCase(),
        language: t.languageCode,
        status:
          t.status === 'approved' || t.status === 'pending' || t.status === 'rejected'
            ? t.status
            : 'paused',
        body: extractBodyText(t.components) || `Template: ${t.name}`,
        rejectionReason:
          t.rejectionReason && t.rejectionReason.trim().toUpperCase() !== 'NONE'
            ? t.rejectionReason
            : null,
      }));
  }, [gw]);

  const liveBridge: GatewayLiveBridge = {
    loading: gw === undefined,
    canManage: gw?.canManage ?? false,
    botConfigured: gw?.botConfigured ?? false,
    linkedBotName: gw?.linkedBotName ?? null,
    saving,
    syncing,
    error,
    integration,
    blockers: [...(gw?.blockers ?? [])],
    templates,
    templateSyncLogs: gw?.templateSyncLogs ?? [],
    lifecycleEvents: gw?.lifecycleEvents ?? [],
    onSaveIntegration: async (input) => {
      setError(null);
      setSaving(true);
      try {
        await saveIntegration({
          businessAccountId: input.businessAccountId,
          phoneNumberId: input.phoneNumberId,
          accessToken: input.accessToken || undefined,
          appSecret: input.appSecret || undefined,
          verifyToken: input.verifyToken || undefined,
          enabled: input.enabled,
        });
      } catch (err) {
        const msg = formatError(err, 'Failed to save WABA integration.');
        setError(msg);
        throw new Error(msg);
      } finally {
        setSaving(false);
      }
    },
    onRefreshLifecycle: async () => {
      setError(null);
      setSyncing(true);
      try {
        await refreshLifecycle({});
      } catch (err) {
        setError(formatError(err, 'Failed to refresh WABA status.'));
      } finally {
        setSyncing(false);
      }
    },
    onSyncTemplates: async () => {
      setError(null);
      setSyncing(true);
      try {
        await syncTemplates({});
      } catch (err) {
        setError(formatError(err, 'Failed to sync Meta templates.'));
      } finally {
        setSyncing(false);
      }
    },
    onArchiveTemplate: async (id) => {
      setError(null);
      try {
        await archiveTemplate({ templateId: id as GenericId<'whatsappTemplates'> });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to archive template.');
      }
    },
    onDisconnect: async () => {
      setError(null);
      setSaving(true);
      try {
        await disconnectIntegration({});
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to disconnect WhatsApp.');
      } finally {
        setSaving(false);
      }
    },
  };

  return <GatewayPage {...props} liveBridge={liveBridge} />;
}

export function ConnectedGatewayPage({
  workspace,
  ...props
}: GatewayPageProps & { workspace: DashboardWorkspace }) {
  const previewParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('preview')
      : null;
  if (previewParam !== 'demo' && previewParam !== 'seeded' && !workspace.seeded && workspace.orgId) {
    return <LiveGatewayPage {...props} />;
  }
  return <GatewayPage {...props} />;
}
