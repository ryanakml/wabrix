export type NavItem =
  | 'home'
  | 'inbox'
  | 'inbox-reference'
  | 'steep-ai'
  | 'knowledge'
  | 'contacts'
  | 'gateway'
  | 'metrics'
  | 'all-teams';

export type SettingsTab =
  | 'general'
  | 'members'
  | 'upgrade'
  | 'steep-ai'
  | 'themes'
  | 'data-source'
  | 'integrations'
  | 'api'
  | 'oauth-clients';

export interface UserProfile {
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface Workspace {
  id: string;
  name: string;
  initial: string;
  active: boolean;
}

export interface Citation {
  id?: string;
  sourceTitle: string;
  chunkText?: string;
  similarityScore: number;
}

export interface RAGCitation {
  docTitle: string;
  chunkSnippet?: string;
  relevanceScore: string;
}

export interface Message {
  id: string;
  convoId?: string;
  conversationId?: string;
  sender: 'user' | 'agent' | 'bot' | 'customer';
  senderName: string;
  text: string;
  timestamp: string;
  status?: 'sent' | 'delivered' | 'read';
  templateName?: string;
  type?: 'text' | 'template' | 'interactive' | 'media';
  ragCitations?: RAGCitation[];
  citations?: Citation[];
}

export interface Conversation {
  id: string;
  contactName: string;
  phone: string;
  initials?: string;
  avatarUrl?: string;
  company?: string;
  lastMessage: string;
  lastActivity?: string;
  lastMessageAt?: string;
  unreadCount: number;
  handledBy: 'bot' | 'agent';
  windowStatus: 'open' | 'closed';
  windowExpiresIn?: string;
  statusBadges: string[];
  tags: string[];
  notes?: string;
}

export interface WhatsAppTemplate {
  id: string;
  name: string;
  category: string;
  language: string;
  status: string;
  body: string;
}
