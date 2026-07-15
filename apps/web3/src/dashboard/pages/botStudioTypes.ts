export interface BotStudioSavedConfig {
  name: string;
  defaultLanguage: 'auto' | 'en' | 'id';
  systemPrompt: string;
  localizedPromptTemplates: {
    en?: string;
    id?: string;
  };
  providerType: 'google' | 'digitalocean_reference';
  modelId: string;
  endpointUrl: string;
  temperature: number;
  maxTokens: number;
  hasApiKey: boolean;
  escalationEnabled: boolean;
  escalationMessage: string;
}

export interface BotPreviewResult {
  reply: string;
  reasoning: string;
  sources: string[];
  policies: string[];
}

export interface BotStudioLiveBridge {
  loading: boolean;
  canManage: boolean;
  saving: boolean;
  previewing: boolean;
  error: string | null;
  savedConfig: BotStudioSavedConfig | null;
  onSave: (
    next: Omit<BotStudioSavedConfig, 'hasApiKey'> & { apiKey?: string },
  ) => Promise<void>;
  onPreviewReply: (
    latestUserMessage: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }>,
  ) => Promise<BotPreviewResult>;
}
