export interface HeadlineToken {
  text: string;
  italic?: boolean;
  lineBreakAfter?: boolean;
}

export interface RegionRow {
  name: string;
  value: string;
}

export interface ConceptCardItem {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  metricBadge: string;
  activeBg: string;
  activeText: string;
  illustration: 'metrics' | 'ai' | 'engagement';
}

export interface ProductDemoTab {
  id: string;
  label: string;
  badge: string;
  description: string;
  promptTitle: string;
  suggestions: {
    title: string;
    subtitle: string;
  }[];
  typedQuestion: string;
}

export interface CustomerStoryItem {
  id: string;
  brandName: string;
  eyebrow: string;
  quoteWords: HeadlineToken[];
  subtitle: string;
  metricLabel: string;
  metricValue: string;
  primaryCta: string;
  secondaryCta: string;
  imageAlt: string;
}

export interface SemanticFeatureTab {
  id: string;
  label: string;
  badge: string;
  description: string;
  telemetryCode: string;
  activeNodes: ('ingress' | 'rag' | 'orchestrator' | 'outbound' | 'compliance')[];
}

export interface CapabilityItem {
  id: string;
  icon: 'permissions' | 'caching' | 'dbt' | 'bi';
  title: string;
  description: string;
}

export interface FloatingQuestionBubble {
  id: string;
  name: string;
  role: string;
  question: string;
  position: 'left-top' | 'right-middle' | 'left-bottom';
  avatarBg: string;
  initials: string;
  chunkId: string;
  chunkTitle: string;
  similarity: string;
  tokens: string;
  chunkExcerpt: string;
  aiReply: string;
  replyTime: string;
}

export interface DeepBenefitCard {
  id: string;
  title: string;
  description: string;
  previewType: 'trust' | 'reports' | 'support';
}

export interface PricingPlanItem {
  id: string;
  name: string;
  audience: string;
  priceUsd: string;
  priceIdr: string;
  period: string;
  ctaLabel: string;
  quotaHighlight: string;
  features: string[];
}

export interface FooterColumn {
  heading: string;
  links: {
    label: string;
    href: string;
    external?: boolean;
  }[];
}

export const SITE_CONTENT = {
  navigation: {
    brandName: 'Foyer',
    statusBadge: '',
    links: [
      { label: 'Product', href: '#product' },
      { label: 'Architecture', href: '#semantic' },
      { label: 'Customers', href: '#customers' },
      { label: 'AI Concierge', href: '#ai' },
    ],
    secondaryAction: {
      label: 'Live demo',
      href: '/?preview=demo#dashboard/overview',
    },
    primaryAction: {
      label: 'Open workspace',
      href: '/auth/sign-in',
    },
  },

  hero: {
    announcement: {
      label: 'New in Foyer: Grounded concierge & 1-click handoff',
      href: '#ai',
    },
    headlineWords: [
      { text: 'For' },
      { text: 'companies', lineBreakAfter: true },
      { text: 'that' },
      { text: 'run' },
      { text: 'on' },
      { text: 'trust' },
    ] satisfies HeadlineToken[],
    subheadline:
      'Foyer is an AI concierge & shared workspace that brings grounded answers into everyday conversations, so every team knows what’s happening and can act on it.',
    primaryCta: 'Open workspace',
    secondaryCta: 'Live demo',
    trustNote: 'Interactive portfolio & live sandbox · Built on Cloudflare Workers, Convex, and Gemini 2.5 Flash',

    floatingCards: {
      region: {
        title: 'Region',
        rows: [
          { name: 'Europe', value: '1 373' },
          { name: 'North America', value: '930' },
          { name: 'Africa', value: '745' },
          { name: 'Asia', value: '432' },
          { name: 'Other', value: '23' },
        ] satisfies RegionRow[],
      },
      newUsers: {
        title: 'New users',
        value: '1,420',
        delta: '↑ 14.2%',
        period: 'vs last month',
        bars: [44, 52, 48, 61, 56, 68, 63, 74, 78, 69, 82, 88, 84, 95],
      },
      registrations: {
        title: 'Registrations',
        percentage: '75%',
        targetLabel: 'of target',
        value: '2.4k',
        delta: '↑ 5.5%',
        period: 'vs last week',
      },
      activation: {
        title: 'Activation',
        value: '46.2%',
        delta: '103% of target',
        period: '103% of target',
        badgeInitials: 'JB',
      },
      mau: {
        title: 'Monthly active',
        value: '24.8k',
        delta: '↑ 8.4%',
        period: 'vs last month',
      },
      prompt: {
        placeholder: 'Ask anything...',
        typedPrompt:
          'What are the key drivers for our usage growth this quarter?',
        cursorInitials: 'AF',
      },
    },

    appShell: {
      workspaceName: 'Foyer',
      breadcrumb: 'Shared Messenger · +1 555 019-2834 · Connected',
      editAction: 'Pause Bot (Handoff)',
      greeting: 'Active Threads · Meta Cloud API v23.0',
      recentChatsTitle: 'Live routing queues',
      recentChats: [
        'John Doe · Support (Bot Active)',
        'Sarah Jenkins · #WB-102 (Human Active)',
        'Alex Chen · Wholesale Catalog',
      ],
      sidebarPrimary: [
        { label: 'Overview', active: true },
        { label: 'Shared Inbox', active: false },
        { label: 'Knowledge RAG', active: false },
        { label: 'Bot Studio', active: false },
        { label: 'Templates', active: false },
        { label: 'Outbound Queue', active: false },
        { label: 'WABA Health', active: false },
      ],
      sidebarTeamsHeader: 'Channels',
      sidebarTeams: [
        'CX Support (4)',
        'Inbound Sales (2)',
        'Corporate B2B (2)',
        'All operators',
      ],
      sidebarFavoritesHeader: 'Grounded Sources',
      sidebarFavorites: [
        'store-sop.pdf',
        'support-hours.md',
        'shipping-policy.pdf',
        'return-policy-2026.pdf',
      ],
    },

    aiAnalysisView: {
      reasoningLabel: 'HMAC Validated · RAG Context Injected · Gemini 2.5 Flash',
      chartTitle: 'Knowledge retrieval & delivery telemetry',
      chartSubtitle: 'Top 4 chunks (min score ≥ 0.20) · 3.5s debounce window',
      chartLegendPrimary: 'RAG similarity',
      chartLegendSecondary: 'Outbound queue',
      chartCurrentValue: '0.94 sim',
      chartPreviousValue: '1.2s latency',
      chartAxisLabels: [
        'Webhook',
        'HMAC',
        'Convex',
        'Debounce',
        'Embed',
        'Top-K',
        'Gemini',
        'Delivered',
      ],
      highLevelImpactTitle: 'AI Assistant Grounded Reply (Thread: John Doe · 1:41 PM)',
      highLevelImpactBody:
        '“Hello John. Our support team is available Monday through Friday, 9:00 AM to 5:00 PM EST. For overseas shipments, we offer International Priority (2 to 4 business days) if orders are placed before 2:00 PM EST today. How else can we help?”',
      keyFindingsTitle: 'Grounding citations & orchestration trace',
      keyFindings: [
        {
          lead: 'Matched Chunk #02 & #04:',
          textBeforePill: 'retrieved via gemini-embedding-001 from',
          pillText: 'support-hours.md',
          textAfterPill:
            'and shipping-policy.pdf (cosine similarity 0.94, 142 tokens injected into prompt).',
        },
        {
          lead: 'Concurrency & guardrail check:',
          textBeforePill: 'batched across a',
          pillText: '3.5s Debounce',
          textAfterPill:
            'window, verified claimedLastInboundAt token, and passed bilingual prompt-injection filters (0.92 confidence).',
        },
        {
          lead: 'Idempotent outbound delivery:',
          textBeforePill: 'enqueued with key',
          pillText: 'whatsapp:msg_9914f',
          textAfterPill:
            'and reconciled via Meta status webhook from queued → sent → delivered → read (✓✓).',
        },
      ],
      followUpPrompt:
        'Reply manually as operator or press Pause Bot to take over thread...',
    },
  },

  trustedBy: {
    label: 'Engineered on verified edge, real-time state, and multimodal AI infrastructure',
    logos: [
      { id: 'monta', name: 'Meta Cloud API v23.0' },
      { id: 'bounce', name: 'Cloudflare Workers' },
      { id: 'hairburst', name: 'CONVEX' },
      { id: 'alloy', name: 'Gemini 2.5 Flash' },
      { id: 'voyado', name: 'Clerk RBAC' },
      { id: 'juni', name: 'MIDTRANS' },
      { id: 'instabox', name: 'Polar.sh' },
    ],
  },

  conceptSection: {
    eyebrow: 'Operational design',
    headlineWords: [
      { text: 'Built' },
      { text: 'for' },
      { text: 'real', lineBreakAfter: true },
      { text: 'WhatsApp' },
      { text: 'operations' },
    ] satisfies HeadlineToken[],
    subheadline:
      'Most WhatsApp bots fail when customers ask nuanced policy questions, send voice notes, or need a human agent immediately. Foyer solves all three in one workspace.',
    cards: [
      {
        id: 'built-on-metrics',
        eyebrow: '01 · RAG Knowledge Base',
        title: 'Grounded in your docs',
        description:
          'Foyer splits your PDFs, DOCX files, spreadsheets, and websites into 900-character vector chunks and cites the exact document section used in every reply.',
        metricBadge: 'Top-4 chunks · Sim ≥ 0.20',
        activeBg: '#fbe1d1',
        activeText: '#5d2a1a',
        illustration: 'metrics',
      },
      {
        id: 'powered-by-ai',
        eyebrow: '02 · Human-in-the-Loop',
        title: 'One-click human handoff',
        description:
          'Operators watch live threads, pause the bot in one click, leave internal team notes, and reply manually without racing against automated AI responses.',
        metricBadge: 'Instant botState: blocked',
        activeBg: '#d3e3fc',
        activeText: '#1b365d',
        illustration: 'ai',
      },
      {
        id: 'designed-for-engagement',
        eyebrow: '03 · Zero-Drop Durability',
        title: 'Durable from edge to inbox',
        description:
          'Cloudflare Workers verify HMAC SHA-256 signatures and store every webhook in Convex before returning HTTP 200, paired with a 5-retry outbound queue.',
        metricBadge: 'HMAC verified · 5x backoff',
        activeBg: '#d4f0dc',
        activeText: '#1b4332',
        illustration: 'engagement',
      },
    ] satisfies ConceptCardItem[],
  },

  productDemoSection: {
    eyebrow: 'Unified Workspace',
    headlineWords: [
      { text: 'Run' },
      { text: 'support' },
      { text: 'without' },
      { text: 'chaos' },
    ] satisfies HeadlineToken[],
    subheadline:
      'Every daily WhatsApp workflow lives in one shared screen, from cited AI replies and voice note transcripts to 24-hour service window enforcement.',
    ctaLabel: 'Open live demo workspace',
    tabs: [
      {
        id: 'ai',
        label: 'Shared Inbox',
        badge: 'RAG + Handoff',
        description:
          'Answer routine questions automatically with Gemini 2.5 Flash grounded in your uploaded documents, complete with source chips and one-click operator takeover.',
        promptTitle: 'Foyer Shared Messenger',
        suggestions: [
          {
            title: 'John Doe · Bot Active',
            subtitle: '📄 support-hours.md · shipping-policy.pdf',
          },
          {
            title: 'Sarah Jenkins · #WB-102',
            subtitle: 'Operator Takeover Active · Support',
          },
          {
            title: 'Alex Chen · Resolved',
            subtitle: '📄 Wholesale_Catalog_2026.pdf',
          },
        ],
        typedQuestion:
          'When is your support team available? If I order on Saturday evening, when will it ship?',
      },
      {
        id: 'explore',
        label: 'Knowledge RAG',
        badge: 'gemini-embedding-001',
        description:
          'Ingest PDFs, DOCX, XLSX, CSV, or public URLs with SSRF protection. Inspect 900-character chunks with 140-character overlap and test prompts in the Bot Emulator.',
        promptTitle: 'store-sop.pdf · Chunk #02 (Sim: 0.94)',
        suggestions: [
          {
            title: 'Chunk #02 · 142 tokens',
            subtitle: 'Section 2.1: Operating Hours (09:00 to 17:00 WIB)',
          },
          {
            title: 'Chunk #05 · 118 tokens',
            subtitle: 'Section 4.3: Return Requests & Damaged Items',
          },
          {
            title: 'gemini-embedding-001',
            subtitle: 'Top 4 chunks · min score ≥ 0.20',
          },
        ],
        typedQuestion:
          'Customers can initiate return claims within 7 days of delivery with unboxing video',
      },
      {
        id: 'reports',
        label: 'Human Handoff',
        badge: '1-Click Takeover',
        description:
          'Pause the bot or request handoff in one click. Bot status immediately switches to blocked so human operators never collide with automated replies.',
        promptTitle: 'Thread #WB-102 · Sarah Jenkins',
        suggestions: [
          {
            title: 'Operator Takeover Active',
            subtitle: 'Bot paused by operator. Replies are manual.',
          },
          {
            title: 'Damaged item escalation',
            subtitle: 'Priority replacement approved & tracking sent',
          },
          {
            title: 'Resume Bot Automation',
            subtitle: '1-click handback to AI orchestrator',
          },
        ],
        typedQuestion:
          'Hi Sarah, Support Team here. We have initiated a priority replacement for order #WB-102.',
      },
      {
        id: 'drill-down',
        label: 'Voice & Media AI',
        badge: 'Audio · Image · PDF',
        description:
          'Download Meta Graph API v23.0 media within a 4-minute deadline, archive binaries to S3, transcribe voice notes in their native language, and summarize receipts.',
        promptTitle: 'Multimodal Media Processor (≤ 5 MB)',
        suggestions: [
          {
            title: '[Voice note transcript]',
            subtitle: 'audio/ogg; codecs=opus · Transcribed in native language',
          },
          {
            title: '[Image summary]',
            subtitle: 'Product photo, receipt, or damaged box inspection',
          },
          {
            title: '[Document summary]',
            subtitle: 'Extracted SKU, invoice total, and order dates',
          },
        ],
        typedQuestion:
          '[Voice note transcript]: Halo, apakah paket pesanan #WB-102 bisa dikirim hari ini?',
      },
      {
        id: 'targets',
        label: '24h Service Window',
        badge: 'Meta Policy Guard',
        description:
          'Track the 24-hour Meta service window per customer with 30-minute expiry alerts. Automatically lock freeform text when the window closes and require an approved template.',
        promptTitle: 'Conversation Details & WABA Lifecycle',
        suggestions: [
          {
            title: 'Service Window: Open',
            subtitle: 'Freeform replies allowed · Expires Nov 24, 1:40 PM',
          },
          {
            title: 'Template-only enforcement',
            subtitle: 'Auto-locks composer to approved Meta templates',
          },
          {
            title: 'WABA Health Verified',
            subtitle: 'Webhook receiving · Approval & OTP verified',
          },
        ],
        typedQuestion:
          'The 24-hour service window is closed. Send an approved WhatsApp template instead.',
      },
      {
        id: 'maps',
        label: 'Routing & Audit',
        badge: 'Full Trace Logs',
        description:
          'Assign threads across CX Support, Inbound Sales, and Corporate B2B queues with full latency metrics and chunk-level citation logs.',
        promptTitle: 'Multi-Channel Routing & Audit Trace',
        suggestions: [
          {
            title: 'wa_9921a · 1.4s',
            subtitle: 'Looked up order status #WB-8821 in database',
          },
          {
            title: 'wa_9918c · 0.9s',
            subtitle: 'Escalated damaged packaging inquiry to operator queue',
          },
          {
            title: 'wa_9914f · 1.2s',
            subtitle: 'Answered regional shipping timeline (support-hours.md)',
          },
        ],
        typedQuestion:
          'Intent: Order / Return → Store Policies + Order Status (CX Operations · 4 Agents)',
      },
    ] satisfies ProductDemoTab[],
  },

  socialProofSection: {
    stories: [
      {
        id: 'voi',
        brandName: 'Handoff #WB-102',
        eyebrow: 'Operational workflow · Human-in-the-loop takeover',
        quoteWords: [
          { text: '“Pause' },
          { text: 'the' },
          { text: 'bot' },
          { text: 'in' },
          { text: 'one' },
          { text: 'click', lineBreakAfter: true },
          { text: 'and' },
          { text: 'take' },
          { text: 'over' },
          { text: 'live' },
          { text: 'threads.”' },
        ],
        subtitle:
          'Pressing Pause Bot sets the conversation state to blocked immediately, preventing AI collisions while your operator resolves damaged order #WB-102.',
        metricLabel: 'Bot state transition',
        metricValue: 'Instant lock (0 race conditions)',
        primaryCta: 'Try handoff in live demo',
        secondaryCta: 'View inbox architecture',
        imageAlt: 'Foyer operator takeover workflow for thread #FY-102',
      },
      {
        id: 'juni',
        brandName: 'RAG Grounding',
        eyebrow: 'Operational workflow · Document-grounded answers',
        quoteWords: [
          { text: '“Every' },
          { text: 'AI' },
          { text: 'answer' },
          { text: 'cites' },
          { text: 'the' },
          { text: 'exact', lineBreakAfter: true },
          { text: 'document' },
          { text: 'chunk' },
          { text: 'used.”' },
        ],
        subtitle:
          'Documents are split into 900-character Markdown chunks with 140-character overlap and retrieved via gemini-embedding-001 (topK: 4, minimumScore: 0.20).',
        metricLabel: 'Retrieval precision',
        metricValue: 'Top 4 chunks · Cosine sim ≥ 0.20',
        primaryCta: 'Open Bot Emulator',
        secondaryCta: 'Inspect RAG pipeline',
        imageAlt: 'Foyer Knowledge Base Grounding Studio and Chunk Inspector',
      },
      {
        id: 'bounce',
        brandName: 'Edge Ingress',
        eyebrow: 'Operational workflow · Zero-drop webhook durability',
        quoteWords: [
          { text: '“Persist' },
          { text: 'every' },
          { text: 'Meta' },
          { text: 'webhook' },
          { text: 'before', lineBreakAfter: true },
          { text: 'returning' },
          { text: 'HTTP' },
          { text: '200.”' },
        ],
        subtitle:
          'Cloudflare Workers and Hono verify HMAC SHA-256 signatures and write raw events to Convex before acknowledging Meta. If persistence fails, HTTP 502 triggers an automatic Meta retry.',
        metricLabel: 'Outbound retry policy',
        metricValue: '5 attempts · 15s exponential backoff',
        primaryCta: 'Inspect ingress flow',
        secondaryCta: 'Read architecture',
        imageAlt: 'Foyer Cloudflare Workers durable webhook ingress pipeline',
      },
      {
        id: 'once-upon',
        brandName: 'Voice & Media',
        eyebrow: 'Operational workflow · Multimodal WhatsApp messages',
        quoteWords: [
          { text: '“Voice' },
          { text: 'notes,' },
          { text: 'receipts,' },
          { text: 'and' },
          { text: 'PDFs', lineBreakAfter: true },
          { text: 'transcribed' },
          { text: 'in' },
          { text: 'seconds.”' },
        ],
        subtitle:
          'Binary media up to 5 MB is downloaded from Graph API v23.0 within a 4-minute deadline, archived to S3, and transcribed or summarized by Gemini 2.5 Flash before scheduling the bot.',
        metricLabel: 'Supported inbound media',
        metricValue: 'Audio (OGG) · Image · PDF/CSV/DOCX (≤ 5 MB)',
        primaryCta: 'Test media handling',
        secondaryCta: 'Explore workspace',
        imageAlt: 'Foyer multimodal voice note transcription and image summary in chat',
      },
    ] satisfies CustomerStoryItem[],
  },

  technicalFoundationSection: {
    eyebrow: 'System architecture',
    headlineWords: [
      { text: 'Durable' },
      { text: 'ingress,', lineBreakAfter: true },
      { text: 'governed' },
      { text: 'replies' },
    ] satisfies HeadlineToken[],
    subheadline:
      'Engineered around real WhatsApp Cloud API production rules: signature-verified webhooks, 3.5-second debounce batching, bilingual injection guardrails, and idempotent outbound delivery.',
    ctaLabel: 'Explore live demo',
    tabs: [
      {
        id: 'semantic-platform',
        label: 'Edge webhook ingress',
        badge: 'Cloudflare + Hono',
        description:
          'Validates x-hub-signature-256 (HMAC SHA-256) and persists deduplicated events to Convex before returning HTTP 200. Returns HTTP 502 on storage failure so Meta retries safely.',
        telemetryCode: 'POST /webhooks/whatsapp → HMAC SHA-256 → whatsappWebhookEvents (eventKey) → HTTP 200 OK',
        activeNodes: ['ingress'],
      },
      {
        id: 'steep-api',
        label: 'RAG & multi-source ingestion',
        badge: 'gemini-embedding-001',
        description:
          'Extracts PDFs, DOCX, XLSX/CSV, and SSRF-guarded websites via Jina Reader, Firecrawl, or Cheerio into 900-character embedded chunks with 140-character overlap.',
        telemetryCode: 'chunkMarkdown(900, 140) → gemini-embedding-001 → cosineSimilarity(topK: 4, minScore: 0.20)',
        activeNodes: ['rag', 'orchestrator'],
      },
      {
        id: 'metrics-catalog',
        label: '3.5s debounce & guardrails',
        badge: 'Concurrency Safe',
        description:
          'Batches rapid consecutive customer messages over a 3,500 ms window, cancels stale drafts via replyGenerationToken when a newer message arrives, and filters EN/ID prompt injections.',
        telemetryCode: 'BOT_REPLY_DEBOUNCE_MS = 3500 → claimedLastInboundAt check → filterPromptInjection(0.92)',
        activeNodes: ['orchestrator'],
      },
      {
        id: 'define-in-code',
        label: 'Durable outbound queue',
        badge: '5x Retry Backoff',
        description:
          'Enqueues every AI, operator, and template reply under idempotent whatsapp:<messageId> keys with 5 retry attempts, 15s exponential backoff, and live status reconciliation.',
        telemetryCode: 'outboundQueue (whatsapp:<msgId>) → 15s * 2^(attempt-1) → queued → sent → delivered → read',
        activeNodes: ['outbound'],
      },
      {
        id: 'manage-in-app',
        label: '24h window & opt-out compliance',
        badge: 'Meta Policy Engine',
        description:
          'Tracks the 24-hour service window with 30-minute expiry notifications, locks the composer to approved Meta templates when closed, and enforces STOP / START opt-out keywords.',
        telemetryCode: 'SERVICE_WINDOW_MS (24h) → 30m expiry alert → replyPolicy: "template_only" | contact_opted_out',
        activeNodes: ['compliance', 'outbound'],
      },
    ] satisfies SemanticFeatureTab[],
    diagram: {
      sources: [
        'Meta Webhook v23.0',
        'Voice & Media (5MB)',
        'PDF / DOCX / XLSX',
        'SSRF-Safe Scraper',
        'Approved Templates',
      ],
      coreBrand: 'Foyer',
      coreTitle: 'Convex + Cloudflare Edge',
      coreModelLabel: 'AI Orchestrator & RAG',
      corePillars: ['HMAC & Dedup', '3.5s Debounce', 'Guardrails'],
      outputsBrand: 'Foyer',
      outputs: [
        'Gemini 2.5 Flash',
        'Shared Inbox',
        'Human Handoff',
        'Outbound Queue',
        'Web Push (VAPID)',
        'Midtrans & Polar',
      ],
    },
    capabilities: [
      {
        id: 'permissions',
        icon: 'permissions',
        title: 'Clerk RBAC & multi-tenant orgs',
        description:
          'Separates org:admin workspace configuration and billing from org:member inbox operators, with encrypted API keys and audit logs.',
      },
      {
        id: 'caching',
        icon: 'caching',
        title: '3.5s debounce & cancellation',
        description:
          'Combines rapid consecutive WhatsApp texts and aborts in-flight AI generations if a newer customer message arrives before send.',
      },
      {
        id: 'dbt',
        icon: 'dbt',
        title: 'Bilingual injection guardrails',
        description:
          'Sanitizes English and Indonesian prompt-injection attempts at 0.92 confidence and automatically matches the customer’s language.',
      },
      {
        id: 'bi',
        icon: 'bi',
        title: '5-attempt exponential backoff',
        description:
          'Retries HTTP 429 and 5xx Meta Graph errors starting at 15 seconds and reconciles live sent, delivered, and read receipts.',
      },
    ] satisfies CapabilityItem[],
  },

  deepAnalysisSection: {
    eyebrow: 'Knowledge Studio & Shared Inbox',
    headlineWords: [
      { text: 'Context' },
      { text: 'for' },
      { text: 'every' },
      { text: 'conversation' },
    ] satisfies HeadlineToken[],
    subheadline:
      'When customers send rapid text messages, voice notes, transfer receipts, or return claims, your team sees the transcript, the cited document chunk, and the live 24-hour service window.',
    ctaLabel: 'Test in Bot Emulator',

    mainWindow: {
      threadTitle: 'Knowledge Base Grounding Studio · store-sop.pdf',
      newChatLabel: 'Model: gemini-2.5-flash',
      userQuestion:
        'When is your support team available? If I order or ask a question on Saturday evening, when will it be handled?',
      reasoningLabel: 'Chunk #02 retrieved · 142 tokens · Cosine similarity: 0.94',
      summaryPrefix: 'store-sop.pdf · Chunk #02',
      summaryHighlight:
        'Section 2.1: Customer Service & Operating Hours (09:00 to 17:00 WIB)',
      driverHeading: 'Foyer Concierge Grounded Reply (10:24 AM · ✓✓ Delivered)',
      driverBody:
        '“Our customer support and fulfillment team is available Monday through Friday from 09:00 to 17:00 WIB. Messages and orders placed on Saturday are safely queued and will be processed first thing Monday morning at 09:00 WIB.”',
      chartTitle: '12-month inbound vs outbound WhatsApp volume',
      chartPeriod: 'Live usage counters · 0 webhook drops',
      chartLegendPrimary: 'Outbound replies',
      chartLegendSecondary: 'Inbound messages',
      followUpInput:
        'Click any customer scenario bubble to inspect its retrieved RAG chunk and grounded response...',
    },

    floatingBubbles: [
      {
        id: 'mary',
        name: 'John Doe',
        role: 'Bot Active · 1:40 PM',
        question:
          'What are your customer support hours? And do you offer expedited shipping for overseas orders?',
        position: 'left-top',
        avatarBg: '#17191c',
        initials: 'JD',
        chunkId: 'store-sop.pdf · Chunk #02',
        chunkTitle: 'Section 2.1: Customer Service & Operating Hours (09:00 to 17:00 WIB)',
        similarity: '0.94',
        tokens: '142 tokens',
        chunkExcerpt:
          'Customer support and warehouse operations run Monday through Friday, 09:00 to 17:00 WIB. All customer tickets, inquiries, and orders received outside operating hours are queued by our WhatsApp webhook and processed on the subsequent business day starting at 09:00 WIB.',
        aiReply:
          '“Hello John. Our support and fulfillment team is available Monday through Friday, 09:00 to 17:00 WIB (9:00 AM to 5:00 PM EST). Overseas orders placed before 2:00 PM qualify for International Priority (2 to 4 business days).”',
        replyTime: '1:41 PM · ✓✓ Delivered',
      },
      {
        id: 'josephine',
        name: 'Sarah Jenkins',
        role: 'Thread #WB-102 · Takeover',
        question:
          'Hi, my package arrived with damaged items and I need a replacement right away.',
        position: 'right-middle',
        avatarBg: '#b45309',
        initials: 'SJ',
        chunkId: 'return-policy-2026.pdf · Chunk #05',
        chunkTitle: 'Section 4.3: Return Requests & Damaged Items (7-Day Claim Window)',
        similarity: '0.91',
        tokens: '118 tokens',
        chunkExcerpt:
          'Customers can initiate return claims within 7 days of package delivery with proof of unboxing video. Once approved, prepaid shipping labels are issued within 24 hours, and priority replacements or refunds are processed within 2 business days.',
        aiReply:
          '“[Operator Takeover Active · Bot Paused] Hi Sarah, Support Team here. We have reviewed your damaged item photo and approved an immediate priority replacement for order #WB-102. Your new tracking link has been sent.”',
        replyTime: '1:42 PM · Operator Manual Reply',
      },
      {
        id: 'carl',
        name: 'Voice Note · 0:18',
        role: 'audio/ogg · Gemini 2.5 Flash',
        question:
          '[Voice note transcript]: Halo kak, kalau saya pesan Sabtu malam kapan pesanan saya diproses gudang?',
        position: 'left-bottom',
        avatarBg: '#1e3a8a',
        initials: 'VN',
        chunkId: 'store-sop.pdf · Chunk #02 (Auto-ID)',
        chunkTitle: 'Section 2.1: Weekend Queue & Warehouse Operating Schedule',
        similarity: '0.93',
        tokens: '142 tokens',
        chunkExcerpt:
          'Transcribed native Indonesian OGG voice note via Gemini 2.5 Flash and matched against store-sop.pdf Chunk #02. Auto-language detector selected Bahasa Indonesia for the outbound response.',
        aiReply:
          '“Halo! Tim operasional dan gudang kami beroperasi Senin sampai Jumat pukul 09:00 hingga 17:00 WIB. Pesanan atau chat yang masuk pada Sabtu malam sudah tercatat otomatis di antrean kami dan akan langsung diproses Senin pagi pukul 09:00 WIB.”',
        replyTime: '10:24 AM · ✓✓ Delivered (Auto-ID)',
      },
    ] satisfies FloatingQuestionBubble[],

    benefitCards: [
      {
        id: 'trust',
        title: 'Country-aware USD & IDR billing',
        description:
          'Automatically routes Indonesian workspaces to Midtrans (IDR) and international teams to Polar (USD), enforced by hard monthly token and message guards.',
        previewType: 'trust',
      },
      {
        id: 'reports',
        title: '24-hour window & template guard',
        description:
          'Monitors service window expiry with 30-minute warnings and locks the composer to approved Meta templates the moment the 24-hour window closes.',
        previewType: 'reports',
      },
      {
        id: 'support',
        title: 'Multi-channel routing & Web Push',
        description:
          'Routes threads across CX Support, Inbound Sales, and Corporate B2B queues with real-time browser VAPID push notifications for 6 operational events.',
        previewType: 'support',
      },
    ] satisfies DeepBenefitCard[],

    benefitCardMockups: {
      trust: {
        header: 'Workspace plans · Hard quota guard',
        rows: [
          { label: 'Starter (1 seat)', value: '$19 / Rp 249k', delta: '50k tok' },
          { label: 'Growth (5 seats)', value: '$79 / Rp 999k', delta: '250k tok' },
          { label: 'Scale (25 seats)', value: '$199 / Rp 2.49M', delta: '1M tok' },
        ],
        calloutTitle: 'Midtrans (IDR) & Polar (USD)',
        calloutText:
          'Automatically blocks AI runs & outbound sends when monthly quota is reached',
      },
      reports: {
        badge: 'Service Window & WABA Health',
        title: '24-hour compliance drawer',
        subtitle: 'Webhook: verified · Approval: approved · OTP: verified',
        metricLabel: 'Outbound delivery health',
        metricValue: '98.4%',
        secondaryValue: '5 retries',
      },
    },

    pricingSection: {
      eyebrow: 'Transparent plans',
      headlineWords: [
        { text: 'Predictable' },
        { text: 'quotas' },
        { text: 'in' },
        { text: 'USD' },
        { text: 'and' },
        { text: 'IDR' },
      ] satisfies HeadlineToken[],
      subheadline:
        'Every plan includes full RAG document grounding, multimodal voice note and image handling, 24-hour service window enforcement, and hard usage guards so your bill never surprises you.',
      plans: [
        {
          id: 'starter',
          name: 'Starter',
          audience: 'Best for one team testing a real WhatsApp bot in production.',
          priceUsd: '$19',
          priceIdr: 'Rp 249.000',
          period: 'per month',
          ctaLabel: 'Try Starter in demo',
          quotaHighlight: '50,000 AI tokens · 500 outbound messages · 1 seat',
          features: [
            '50,000 monthly AI tokens (Gemini 2.5 Flash)',
            '500 durable outbound WhatsApp messages',
            '1 operator seat with 1-click bot pause & handoff',
            'PDF, DOCX, XLSX, CSV & SSRF-safe web RAG',
            'Voice note transcription & image summary (≤ 5 MB)',
          ],
        },
        {
          id: 'growth',
          name: 'Growth',
          audience: 'Best for teams that need live support, automation, and reporting.',
          priceUsd: '$79',
          priceIdr: 'Rp 999.000',
          period: 'per month',
          ctaLabel: 'Try Growth in demo',
          quotaHighlight: '250,000 AI tokens · 3,000 outbound messages · 5 seats',
          features: [
            '250,000 monthly AI tokens with hard usage guard',
            '3,000 durable outbound messages (5-retry backoff)',
            '5 operator seats with Clerk RBAC (admin & member)',
            'Internal team notes, agent assignment & Bot Emulator',
            '24-hour window expiry alerts & template-only lock',
          ],
        },
        {
          id: 'scale',
          name: 'Scale',
          audience: 'Best for multi-agent operations with larger monthly traffic.',
          priceUsd: '$199',
          priceIdr: 'Rp 2.499.000',
          period: 'per month',
          ctaLabel: 'Try Scale in demo',
          quotaHighlight: '1,000,000 AI tokens · 12,000 outbound messages · 25 seats',
          features: [
            '1,000,000 monthly AI tokens across multi-channel queues',
            '12,000 durable outbound messages with webhook reconciliation',
            '25 operator seats across CX Support, Sales & B2B queues',
            'Bilingual prompt-injection guardrails & audit logs',
            'Real-time browser Web Push (VAPID) notifications',
          ],
        },
      ] satisfies PricingPlanItem[],
    },
  },

  closingSection: {
    headlineWords: [
      { text: 'Explore' },
      { text: 'Foyer' },
      { text: 'in' },
      { text: 'the' },
      { text: 'live' },
      { text: 'demo' },
    ] satisfies HeadlineToken[],
    subheadline:
      'Step through the shared operator inbox, test document retrieval in the Bot Emulator, or inspect the Cloudflare Workers and Convex pipeline firsthand.',
    primaryCta: 'Open live demo',
    secondaryCta: 'Inspect architecture',
    reassurance:
      'Interactive portfolio & live technical demo at foyer.app · All workflows and metrics reflect verified application code.',
  },

  footer: {
    columns: [
      {
        heading: 'Platform',
        links: [
          { label: 'Overview', href: '#overview' },
          { label: 'Shared Operator Inbox', href: '#product' },
          { label: 'Knowledge Base RAG', href: '#product' },
          { label: 'Bot Studio & Emulator', href: '#deep-analysis' },
          { label: 'Multimodal Media AI', href: '#product' },
          { label: '24h Window & Templates', href: '#product' },
          { label: 'Live Demo (foyer.app)', href: 'https://wabrix.nylo.me', external: true },
        ],
      },
      {
        heading: 'Architecture',
        links: [
          { label: 'Cloudflare Workers Ingress', href: '#semantic' },
          { label: 'HMAC SHA-256 Verification', href: '#semantic' },
          { label: 'Convex Real-time State', href: '#semantic' },
          { label: '3.5s Debounce Orchestrator', href: '#semantic' },
          { label: 'Bilingual Guardrails', href: '#semantic' },
          { label: '5-Retry Outbound Queue', href: '#semantic' },
        ],
      },
      {
        heading: 'Plans & Billing',
        links: [
          { label: 'Starter ($19 / Rp 249k)', href: '#plans' },
          { label: 'Growth ($79 / Rp 999k)', href: '#plans' },
          { label: 'Scale ($199 / Rp 2.499M)', href: '#plans' },
          { label: 'Midtrans (IDR) & Polar (USD)', href: '#plans' },
        ],
      },
      {
        heading: 'Project',
        links: [
          { label: 'foyer.app', href: 'https://wabrix.nylo.me', external: true },
          { label: 'Portfolio & Live Demo', href: 'https://wabrix.nylo.me', external: true },
          { label: 'Meta Cloud API v23.0', href: '#semantic' },
          { label: 'Gemini 2.5 Flash', href: '#deep-analysis' },
        ],
      },
    ] satisfies FooterColumn[],
    copyright: '© Foyer · AI Customer Front Desk & Live Demo',
    location: 'foyer.app',
    cookieSettings: 'All systems operational',
  },
} as const;
