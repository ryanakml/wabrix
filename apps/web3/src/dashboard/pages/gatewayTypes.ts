export interface GatewayTemplateItem {
  id: string;
  name: string;
  category: string;
  language: string;
  status: 'approved' | 'pending' | 'rejected' | 'paused';
  body: string;
  rejectionReason?: string | null;
}

export interface GatewayTemplateSyncLogItem {
  id: string;
  status: string;
  action: string;
  lastError: string | null;
  createdAt: number;
}

export interface GatewayLifecycleEventItem {
  id: string;
  eventType: string;
  status: string;
  details: string | null;
  createdAt: number;
}

export interface GatewayIntegrationSummary {
  enabled: boolean;
  connectionStatus: 'not_connected' | 'configured' | 'disabled';
  webhookStatus: 'pending' | 'verified' | 'receiving';
  approvalStatus: 'pending' | 'approved' | 'rejected' | 'action_required';
  phoneVerificationStatus: 'missing' | 'pending' | 'verified' | 'failed';
  phoneNumberId: string;
  businessAccountId: string;
  hasAccessToken: boolean;
  hasAppSecret: boolean;
  hasVerifyToken: boolean;
  lastWebhookEventAt: number | null;
  lastTemplateSyncAt: number | null;
  lastTemplateSyncError: string | null;
  callbackUrl: string;
}

export interface GatewayLiveBridge {
  loading: boolean;
  canManage: boolean;
  botConfigured: boolean;
  linkedBotName: string | null;
  saving: boolean;
  syncing: boolean;
  error: string | null;
  integration: GatewayIntegrationSummary | null;
  blockers: string[];
  templates: GatewayTemplateItem[];
  templateSyncLogs: GatewayTemplateSyncLogItem[];
  lifecycleEvents: GatewayLifecycleEventItem[];
  onSaveIntegration: (input: {
    businessAccountId: string;
    phoneNumberId: string;
    accessToken?: string;
    appSecret?: string;
    verifyToken?: string;
    enabled: boolean;
  }) => Promise<void>;
  onRefreshLifecycle: () => Promise<void>;
  onSyncTemplates: () => Promise<void>;
  onArchiveTemplate: (id: string) => Promise<void>;
  onDisconnect: () => Promise<void>;
}
