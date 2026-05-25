export type AIChatCategory =
  | 'all'
  | 'inbox_copilot'
  | 'analytics'
  | 'guidance'
  | 'bot_studio';

export interface AIChatTurn {
  id: string;
  question: string;
  reasoning: string;
  answer: string;
  source?: string;
  time?: string;
}

export interface AIChatSession {
  id: string;
  title: string;
  category: 'inbox_copilot' | 'analytics' | 'guidance' | 'bot_studio';
  categoryLabel: string;
  snippet: string;
  updatedAt: string;
  turns: AIChatTurn[];
  contextPage?: string;
}

export const CATEGORY_CONFIG: Record<
  'inbox_copilot' | 'analytics' | 'guidance' | 'bot_studio',
  { label: string; shortLabel: string; badgeColor: string; textColor: string; icon: string }
> = {
  analytics: {
    label: 'Analytics',
    shortLabel: 'Analytics',
    badgeColor: 'bg-[var(--app-card)] border-[var(--edge-reasoning)]',
    textColor: 'text-[var(--fg-secondary)]',
    icon: '',
  },
  inbox_copilot: {
    label: 'Support Copilot',
    shortLabel: 'Support',
    badgeColor: 'bg-[var(--app-card)] border-[var(--edge-reasoning)]',
    textColor: 'text-[var(--fg-secondary)]',
    icon: '',
  },
  guidance: {
    label: 'How-To Guide',
    shortLabel: 'Guide',
    badgeColor: 'bg-[var(--app-card)] border-[var(--edge-reasoning)]',
    textColor: 'text-[var(--fg-secondary)]',
    icon: '',
  },
  bot_studio: {
    label: 'Bot Studio',
    shortLabel: 'Studio',
    badgeColor: 'bg-[var(--app-card)] border-[var(--edge-reasoning)]',
    textColor: 'text-[var(--fg-secondary)]',
    icon: '',
  },
};

export const INITIAL_SESSIONS: AIChatSession[] = [
  {
    id: 'session-analytics-1',
    title: 'Inbound Velocity & Deflection Analysis',
    category: 'analytics',
    categoryLabel: 'Analytics',
    snippet:
      '14.8K WhatsApp volume reached (+18.4% MoM) with 86.4% autonomous AI resolution.',
    updatedAt: '15m ago',
    contextPage: 'Overview & Metrics',
    turns: [
      {
        id: 'turn-a1',
        question: 'Show inbound chat volume by market and resolution rate',
        reasoning:
          'Aggregating 30-day Meta Cloud API webhook ingress events and bot deflection records across ID, SG, and MY.',
        answer:
          'Inbound WhatsApp volume reached 14.8K messages (+18.4% MoM), led by Indonesia (8.4K), Singapore (2.6K), and Malaysia (1.9K) with 86.4% autonomous AI resolution and zero hallucination flags.',
        source: 'foyer_rag_production · Overview',
        time: '15m ago',
      },
      {
        id: 'turn-a2',
        question: 'Are we on track with our 24h SLA response target?',
        reasoning:
          'Comparing 24-hour Meta service window response times and p95 edge latency against November SLA targets.',
        answer:
          'Yes — average bot first-response time is 1.8s (well below the 3.5s SLA target), and p95 edge latency across Cloudflare workers is 24.2ms. Human handoffs decreased by 22% this week.',
        source: 'WABA Operations · SLA Engine',
        time: '12m ago',
      },
    ],
  },
  {
    id: 'session-support-1',
    title: 'Sarah Jenkins · Damaged Fragile Claim #WB-102',
    category: 'inbox_copilot',
    categoryLabel: 'Support Copilot',
    snippet:
      'Verified 7-day return guarantee in store-sop-2026.pdf and authorized free replacement.',
    updatedAt: '1h ago',
    contextPage: 'Live Inbox',
    turns: [
      {
        id: 'turn-s1',
        question:
          'Customer reported cracked bottle in order #WB-102 with photo. What is our policy?',
        reasoning:
          'Inspecting order-wb102-unboxing.jpg metadata, seal integrity, and matching return policy in store-sop-2026.pdf §4.3.',
        answer:
          'Under store-sop-2026.pdf §4.3, cracked glass bottles reported within 7 days qualify for an instant free replacement (#WB-102-R) without requiring the customer to ship back dangerous broken glass. Pre-approval token has been assigned.',
        source: 'store-sop-2026.pdf · §4.3',
        time: '1h ago',
      },
    ],
  },
  {
    id: 'session-guide-1',
    title: 'WABA Webhook HMAC SHA-256 Setup Guide',
    category: 'guidance',
    categoryLabel: 'How-To Guide',
    snippet:
      'Step-by-step guidance on setting up webhook endpoints and signature validation.',
    updatedAt: '3h ago',
    contextPage: 'WABA Gateway',
    turns: [
      {
        id: 'turn-g1',
        question:
          'How do I configure HMAC SHA-256 webhook validation for WhatsApp Cloud API?',
        reasoning:
          'Reading Meta Cloud API v23.0 developer specs and Foyer ingress worker architecture.',
        answer:
          'To configure HMAC verification:\n1. Copy your Webhook Secret from WABA Gateway > Targets.\n2. When Meta delivers payloads, compute SHA-256 HMAC of the raw request body with your secret.\n3. Compare against the X-Hub-Signature-256 header using a constant-time comparison to prevent timing attacks.',
        source: 'WABA Gateway Documentation',
        time: '3h ago',
      },
    ],
  },
  {
    id: 'session-persona-1',
    title: 'Drafting Friendly Indonesian Retail Persona',
    category: 'bot_studio',
    categoryLabel: 'Bot Studio',
    snippet:
      'Created retail greeting with 3.5s burst debounce and prompt injection guardrails.',
    updatedAt: 'Yesterday',
    contextPage: 'Bot Studio',
    turns: [
      {
        id: 'turn-p1',
        question:
          'Draft a system prompt for a warm Indonesian skincare brand assistant',
        reasoning:
          'Applying brand voice principles, tone mirroring, retail WhatsApp etiquette, and injection protection rules.',
        answer:
          'Here is your optimized prompt:\n\nrole: Foyer WhatsApp Concierge\ntone: Ramah, profesional, solutif\nrules:\n  1. Sapa customer dengan "Halo Kak [name]".\n  2. Jelaskan ketersediaan stok reseller dan batas kirim hari ini (14.00 WIB via J&T).\n  3. Eskalasi otomatis ke agen manusia jika ada keluhan barang rusak.',
        source: 'Bot Studio · Guardrails',
        time: 'Yesterday',
      },
    ],
  },
];
