export interface LiveContactItem {
  id: string;
  waId: string;
  name: string;
  country: string;
  lastInbound: string;
  windowLabel: string;
  windowOpen: boolean;
  handler: 'AI Bot' | 'Operator' | 'Opted out';
  conversationId: string | null;
}

export interface ContactsLiveBridge {
  loading: boolean;
  contacts: LiveContactItem[];
}
