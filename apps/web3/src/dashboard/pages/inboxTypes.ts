export interface ThreadMessage {
  id: string;
  sender: 'customer' | 'bot' | 'operator' | 'note';
  text: string;
  time: string;
  delivery?: 'Sending' | 'Sent' | 'Delivered' | 'Read' | 'Failed';
  failureMessage?: string | null;
  voiceNote?: {
    duration: string;
    transcript: string;
    audioUrl?: string | null;
  };
  attachment?: {
    filename: string;
    summary: string;
    imageUrl?: string | null;
  };
  ragTrace?: {
    source: string;
    similarity: number;
    reasoning: string;
    snippet: string;
  };
}

export interface InboxThread {
  id: string;
  name: string;
  initials: string;
  waId: string;
  country: string;
  lastTime: string;
  preview: string;
  isVoicePreview?: boolean;
  windowOpen: boolean;
  windowRemaining: string;
  handler: 'bot' | 'operator';
  status?: 'open' | 'closed';
  handoffRequested?: boolean;
  optOut?: boolean;
  assignedUserId?: string | null;
  assignedUserName?: string | null;
  unread: number;
  tags: string[];
  citationDoc: string;
  copilotSummary?: string;
  copilotBadge?: { label: string; detail: string };
  copilotDraft?: string;
  copilotSources?: number;
  messages: ThreadMessage[];
}

export interface InboxTemplate {
  id: string;
  name: string;
  category: string;
  preview: string;
}

export interface InboxTeamMember {
  userId: string;
  role: string;
  displayName: string;
}

export interface InboxCopilotTurn {
  id: string;
  q: string;
  a: string;
  draft?: string;
  sources?: string[];
  sourceDetails?: Array<{ title: string; score?: number }>;
  status?: 'queued' | 'streaming' | 'complete' | 'failed' | 'cancelled';
  error?: string | null;
}

export interface InboxCopilotBridge {
  turns: InboxCopilotTurn[];
  activeTurnId: string | null;
  onAsk: (conversationId: string, question: string) => Promise<void>;
  onCancel: (conversationId: string, turnId: string) => Promise<void>;
  onRetry: (conversationId: string, turnId: string) => Promise<void>;
  onClear: (conversationId: string) => Promise<void>;
}

export interface InboxLiveBridge {
  loading: boolean;
  threadLoading?: boolean;
  threads: InboxThread[];
  selectedId: string;
  templates: InboxTemplate[];
  teamMembers: InboxTeamMember[];
  canManageInbox: boolean;
  error: string | null;
  copilot?: InboxCopilotBridge;
  onSelectThread: (id: string) => void;
  onSetHandler: (conversationId: string, mode: 'bot' | 'operator') => Promise<void>;
  onSendReply: (conversationId: string, body: string) => Promise<void>;
  onAddNote: (conversationId: string, body: string) => Promise<void>;
  onSendTemplate: (conversationId: string, templateId: string) => Promise<void>;
  onSetStatus?: (conversationId: string, status: 'open' | 'closed') => Promise<void>;
  onSetHandoff?: (conversationId: string, handoffRequested: boolean) => Promise<void>;
  onAssign?: (conversationId: string, assignedUserId: string | null) => Promise<void>;
}
