import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import type { GenericId } from 'convex/values';
import { api } from '@wabrix/backend/convex/_generated/api';
import type { DashboardWorkspace } from '../DashboardRoot';
import { InboxPage, type InboxPageProps } from './InboxPage';
import type { InboxCopilotTurn, InboxLiveBridge, InboxTemplate, InboxThread, ThreadMessage } from './inboxTypes';

function formatClock(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function getInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
  }
  return (label.slice(0, 2) || 'WA').toUpperCase();
}

function inferCountry(waId: string | null): string {
  if (!waId) return '—';
  const digits = waId.replace(/\D/g, '');
  if (digits.startsWith('62')) return 'ID';
  if (digits.startsWith('65')) return 'SG';
  if (digits.startsWith('60')) return 'MY';
  if (digits.startsWith('61')) return 'AU';
  if (digits.startsWith('44')) return 'UK';
  if (digits.startsWith('1')) return 'US';
  return 'WA';
}

function formatWindowRemaining(expiresAt: number | null | undefined, open: boolean): string {
  if (!open || !expiresAt) return 'Expired';
  const remainingMs = Math.max(0, expiresAt - Date.now());
  const totalMinutes = Math.floor(remainingMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

function mapDelivery(
  state: 'queued' | 'sent' | 'delivered' | 'read' | 'failed' | 'received',
): ThreadMessage['delivery'] {
  switch (state) {
    case 'queued':
      return 'Sending';
    case 'sent':
      return 'Sent';
    case 'delivered':
      return 'Delivered';
    case 'read':
      return 'Read';
    case 'failed':
      return 'Failed';
    case 'received':
      return undefined;
  }
}

function extractDraftBlock(answer: string): string | undefined {
  const match = answer.match(/```draft\s*\n([\s\S]*?)```/i);
  const text = match?.[1]?.trim();
  return text || undefined;
}

type OrgSnapshot = {
  selectedId?: string;
  chat?: any;
  threadCache: Record<string, any>;
  drawerCache: Record<string, any>;
  copilotCache: Record<string, any>;
};

const orgInboxSnapshots = new Map<string, OrgSnapshot>();

function getOrgSnapshot(orgId: string): OrgSnapshot {
  let snap = orgInboxSnapshots.get(orgId);
  if (!snap) {
    snap = { threadCache: {}, drawerCache: {}, copilotCache: {} };
    orgInboxSnapshots.set(orgId, snap);
  }
  return snap;
}

function LiveInboxPage({
  orgId,
  requestedConversationId,
  onConsumeRequestedConversation,
  ...props
}: InboxPageProps & {
  orgId: string;
  requestedConversationId?: string | null;
  onConsumeRequestedConversation?: () => void;
}) {
  const snap = getOrgSnapshot(orgId);
  const [selectedConversationId, setSelectedConversationId] = useState<string | undefined>(
    () => requestedConversationId || snap.selectedId,
  );
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!requestedConversationId) return;
    setSelectedConversationId(requestedConversationId);
    onConsumeRequestedConversation?.();
  }, [requestedConversationId, onConsumeRequestedConversation]);

  // Keep the conversation list & templates on a stable {} query so switching threads never clears the 3-island shell.
  const liveChat = useQuery(api.inbox.getInboxChatWorkspace, {});
  const chat = liveChat ?? (snap.chat as typeof liveChat);

  useEffect(() => {
    if (liveChat) {
      getOrgSnapshot(orgId).chat = liveChat;
    }
  }, [orgId, liveChat]);

  useEffect(() => {
    getOrgSnapshot(orgId).selectedId = selectedConversationId;
  }, [orgId, selectedConversationId]);

  const activeId = useMemo(() => {
    if (!chat?.conversations.length) return '';
    if (selectedConversationId && chat.conversations.some((c: any) => c.id === selectedConversationId)) {
      return selectedConversationId;
    }
    return chat.selectedConversation?.id ?? chat.conversations[0]?.id ?? '';
  }, [chat, selectedConversationId]);

  const activeThreadQuery = useQuery(
    api.inbox.getInboxConversationThread,
    activeId ? { conversationId: activeId as GenericId<'conversations'> } : 'skip',
  );
  const drawerQuery = useQuery(
    api.inbox.getInboxConversationDrawerState,
    activeId ? { selectedConversationId: activeId as GenericId<'conversations'> } : 'skip',
  );
  const copilotQuery = useQuery(
    api.inboxCopilot.thread,
    activeId ? { conversationId: activeId as GenericId<'conversations'> } : 'skip',
  );

  type ThreadPayload = NonNullable<NonNullable<typeof activeThreadQuery>['conversation']>;
  type DrawerPayload = NonNullable<typeof drawerQuery>;
  type CopilotPayload = NonNullable<typeof copilotQuery>;

  const [threadCache, setThreadCache] = useState<Record<string, ThreadPayload>>(
    () => snap.threadCache,
  );
  const [drawerCache, setDrawerCache] = useState<Record<string, DrawerPayload>>(
    () => snap.drawerCache,
  );
  const [copilotCache, setCopilotCache] = useState<Record<string, CopilotPayload>>(
    () => snap.copilotCache,
  );

  useEffect(() => {
    const initial = chat?.selectedConversation;
    if (initial) {
      setThreadCache((prev) => {
        if (prev[initial.id]) return prev;
        const next = { ...prev, [initial.id]: initial };
        getOrgSnapshot(orgId).threadCache = next;
        return next;
      });
    }
  }, [orgId, chat?.selectedConversation]);

  useEffect(() => {
    const conv = activeThreadQuery?.conversation;
    if (conv) {
      setThreadCache((prev) => {
        const next = { ...prev, [conv.id]: conv };
        getOrgSnapshot(orgId).threadCache = next;
        return next;
      });
    }
  }, [orgId, activeThreadQuery?.conversation]);

  useEffect(() => {
    const convId = drawerQuery?.selectedConversation?.id;
    if (drawerQuery && convId) {
      setDrawerCache((prev) => {
        const next = { ...prev, [convId]: drawerQuery };
        getOrgSnapshot(orgId).drawerCache = next;
        return next;
      });
    }
  }, [orgId, drawerQuery]);

  useEffect(() => {
    if (activeId && copilotQuery) {
      setCopilotCache((prev) => {
        const next = { ...prev, [activeId]: copilotQuery };
        getOrgSnapshot(orgId).copilotCache = next;
        return next;
      });
    }
  }, [orgId, activeId, copilotQuery]);

  const setBotPause = useMutation(api.inbox.setConversationBotPause);
  const sendManualReply = useMutation(api.inbox.sendManualReply);
  const addConversationNote = useMutation(api.inbox.addConversationNote);
  const sendTemplateReply = useMutation(api.inbox.sendTemplateReply);
  const setConversationStatus = useMutation(api.inbox.setConversationStatus);
  const setConversationHandoff = useMutation(api.inbox.setConversationHandoff);
  const assignConversation = useMutation(api.inbox.assignConversation);
  const copilotSend = useMutation(api.inboxCopilot.send);
  const copilotCancel = useMutation(api.inboxCopilot.cancel);
  const copilotRetry = useMutation(api.inboxCopilot.retry);
  const copilotClear = useMutation(api.inboxCopilot.clear);

  const activeThreadCore =
    (activeThreadQuery?.conversation?.id === activeId ? activeThreadQuery.conversation : undefined) ??
    (chat?.selectedConversation?.id === activeId ? chat.selectedConversation : undefined) ??
    (activeId ? threadCache[activeId] : undefined);

  const activeDrawer =
    (drawerQuery?.selectedConversation?.id === activeId ? drawerQuery : undefined) ??
    (activeId ? drawerCache[activeId] : undefined);

  const activeCopilot = copilotQuery ?? (activeId ? copilotCache[activeId] : undefined);

  const threads = useMemo<InboxThread[]>(() => {
    if (!chat) return [];

    return chat.conversations.map((summary) => {
      const cachedCore =
        (summary.id === activeId ? activeThreadCore : undefined) ??
        (chat.selectedConversation?.id === summary.id ? chat.selectedConversation : undefined) ??
        threadCache[summary.id];
      const detail =
        (summary.id === activeId ? activeDrawer?.selectedConversation : undefined) ??
        drawerCache[summary.id]?.selectedConversation;
      const name = summary.profileName || summary.waId || 'WhatsApp Contact';

      const mergedMessages: Array<{ sortAt: number; msg: ThreadMessage }> = [];
      if (cachedCore) {
        for (const m of cachedCore.messages) {
          const sender: ThreadMessage['sender'] =
            m.role === 'user' ? 'customer' : m.role === 'assistant' ? 'bot' : 'operator';
          mergedMessages.push({
            sortAt: m.createdAt,
            msg: {
              id: m.id,
              sender,
              text: m.content,
              time: formatClock(m.createdAt),
              delivery: sender !== 'customer' ? mapDelivery(m.deliveryState) : undefined,
              failureMessage: m.failureMessage,
              voiceNote:
                m.contentType === 'audio'
                  ? {
                      duration: 'Voice note',
                      transcript: m.mediaTranscript || m.content,
                      audioUrl: m.audioUrl,
                    }
                  : undefined,
              attachment:
                m.contentType === 'image' || m.contentType === 'document'
                  ? {
                      filename: m.mediaFileName || (m.contentType === 'image' ? 'Image' : 'Document'),
                      summary: m.mediaTranscript || m.content,
                      imageUrl: m.imageUrl,
                    }
                  : undefined,
              ragTrace: m.ragTrace ?? undefined,
            },
          });
        }
      }

      if (detail?.id === summary.id) {
        for (const note of detail.notes) {
          mergedMessages.push({
            sortAt: note.createdAt,
            msg: {
              id: note.id,
              sender: 'note',
              text: `${note.authorDisplayName}: ${note.body}`,
              time: formatClock(note.createdAt),
            },
          });
        }
      }

      mergedMessages.sort((a, b) => a.sortAt - b.sortAt);

      return {
        id: summary.id,
        name,
        initials: getInitials(name),
        waId: summary.waId ?? 'Unknown number',
        country: inferCountry(summary.waId),
        lastTime: formatClock(summary.lastMessageAt),
        preview: summary.lastMessagePreview ?? 'No messages yet',
        windowOpen: cachedCore ? cachedCore.serviceWindowOpen : summary.serviceWindowOpen,
        windowRemaining:
          detail?.id === summary.id
            ? formatWindowRemaining(detail.serviceWindowExpiresAt, detail.serviceWindowOpen)
            : summary.serviceWindowOpen
              ? 'Active (<24h)'
              : 'Expired',
        handler: summary.botPaused ? 'operator' : 'bot',
        status: summary.status,
        handoffRequested: summary.handoffRequested,
        optOut: detail?.id === summary.id ? detail.optOut : false,
        assignedUserId: detail?.id === summary.id ? detail.assignedUserId : null,
        assignedUserName: summary.assignedUserName,
        unread: 0,
        tags: [
          summary.status === 'closed' ? 'Closed' : 'Open',
          ...(summary.handoffRequested ? ['Handoff'] : []),
        ],
        citationDoc: 'Workspace Knowledge',
        messages: mergedMessages.map((entry) => entry.msg),
      };
    });
  }, [chat, activeId, activeThreadCore, activeDrawer, threadCache, drawerCache]);

  const templates = useMemo<InboxTemplate[]>(() => {
    if (!chat) return [];
    return chat.templateSuggestions.map((t) => ({
      id: t.id,
      name: t.title,
      category: t.language.toUpperCase(),
      preview: t.body,
    }));
  }, [chat]);

  const runAction = async (fn: () => Promise<unknown>) => {
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const liveBridge: InboxLiveBridge = {
    loading: chat === undefined,
    threadLoading: Boolean(activeId) && !activeThreadCore,
    threads,
    selectedId: activeId,
    templates,
    teamMembers: activeDrawer?.teamMembers ?? [],
    canManageInbox: chat?.canManageInbox ?? false,
    error: actionError,
    copilot: {
      turns: (activeCopilot?.turns ?? []).map((t: any): InboxCopilotTurn => {
        const draft = t.status === 'complete' ? extractDraftBlock(t.answer) : undefined;
        const cleanAnswer = draft
          ? t.answer.replace(/```draft\s*\n[\s\S]*?```/gi, '').trim()
          : t.answer;
        const sourceDetails: Array<{ title: string; score?: number }> = Array.isArray(t.evidence)
          ? t.evidence.map((e: { tool: string; days?: number }) => ({
              title: e.tool,
              score: typeof e.days === 'number' ? e.days : undefined,
            }))
          : [];
        const sources = sourceDetails.map((s) => s.title);
        return {
          id: t.id,
          q: t.question,
          a: cleanAnswer,
          draft,
          sources,
          sourceDetails,
          status: t.status,
          error: t.error,
        };
      }),
      activeTurnId: activeCopilot?.activeTurnId ?? null,
      onAsk: async (conversationId, question) => {
        await runAction(() =>
          copilotSend({
            conversationId: conversationId as GenericId<'conversations'>,
            question,
            requestId: crypto.randomUUID(),
          }),
        );
      },
      onCancel: async (conversationId, turnId) => {
        await runAction(() =>
          copilotCancel({
            conversationId: conversationId as GenericId<'conversations'>,
            turnId: turnId as GenericId<'assistantTurns'>,
          }),
        );
      },
      onRetry: async (conversationId, turnId) => {
        await runAction(() =>
          copilotRetry({
            conversationId: conversationId as GenericId<'conversations'>,
            turnId: turnId as GenericId<'assistantTurns'>,
          }),
        );
      },
      onClear: async (conversationId) => {
        await runAction(() =>
          copilotClear({
            conversationId: conversationId as GenericId<'conversations'>,
          }),
        );
      },
    },
    onSelectThread: (id) => setSelectedConversationId(id),
    onSetHandler: async (conversationId, mode) => {
      await runAction(() =>
        setBotPause({
          conversationId: conversationId as GenericId<'conversations'>,
          botPaused: mode === 'operator',
        }),
      );
    },
    onSendReply: async (conversationId, body) => {
      const target = threads.find((t) => t.id === conversationId);
      await runAction(async () => {
        if (target?.handler === 'bot') {
          await setBotPause({
            conversationId: conversationId as GenericId<'conversations'>,
            botPaused: true,
          });
        }
        await sendManualReply({
          conversationId: conversationId as GenericId<'conversations'>,
          body,
        });
      });
    },
    onAddNote: async (conversationId, body) => {
      await runAction(() =>
        addConversationNote({
          conversationId: conversationId as GenericId<'conversations'>,
          body,
        }),
      );
    },
    onSendTemplate: async (conversationId, templateId) => {
      await runAction(() =>
        sendTemplateReply({
          conversationId: conversationId as GenericId<'conversations'>,
          templateId: templateId as GenericId<'whatsappTemplates'>,
        }),
      );
    },
    onSetStatus: async (conversationId, status) => {
      await runAction(() =>
        setConversationStatus({
          conversationId: conversationId as GenericId<'conversations'>,
          status,
        }),
      );
    },
    onSetHandoff: async (conversationId, handoffRequested) => {
      await runAction(() =>
        setConversationHandoff({
          conversationId: conversationId as GenericId<'conversations'>,
          handoffRequested,
        }),
      );
    },
    onAssign: async (conversationId, assignedUserId) => {
      await runAction(() =>
        assignConversation({
          conversationId: conversationId as GenericId<'conversations'>,
          assignedUserId: assignedUserId
            ? (assignedUserId as GenericId<'users'>)
            : undefined,
        }),
      );
    },
  };

  return <InboxPage {...props} liveBridge={liveBridge} />;
}

export function ConnectedInboxPage({
  workspace,
  requestedConversationId,
  onConsumeRequestedConversation,
  ...props
}: InboxPageProps & {
  workspace: DashboardWorkspace;
  requestedConversationId?: string | null;
  onConsumeRequestedConversation?: () => void;
}) {
  const previewParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('preview')
      : null;
  if (previewParam !== 'demo' && previewParam !== 'seeded' && !workspace.seeded && workspace.orgId) {
    return (
      <LiveInboxPage
        {...props}
        orgId={workspace.orgId}
        requestedConversationId={requestedConversationId}
        onConsumeRequestedConversation={onConsumeRequestedConversation}
      />
    );
  }
  return <InboxPage {...props} />;
}
