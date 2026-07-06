import { Component, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery } from 'convex/react';
import { api } from '@wabrix/backend/convex/_generated/api';
import { X } from 'lucide-react';
import { ResponsiveSheet } from '../components/common/ResponsiveSheet';
import SpinnerBars from '../components/common/SpinnerBars';
import type { DashboardWorkspace } from '../DashboardRoot';
import { HomePage, type HomePageProps, type RecentConversation } from './HomePage';

class OverviewQueryBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function SeededHomePage(props: HomePageProps) {
  const snapshot = useQuery(api.overviewMetrics.getPreview, { days: props.days });
  return <HomePage {...props} snapshot={snapshot ?? undefined} dataMode="seeded" />;
}

const messageTime = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function WorkspaceHomePage({ orgId, ...props }: HomePageProps & { orgId: string }) {
  const [selectedChat, setSelectedChat] = useState<RecentConversation | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const snapshot = useQuery(api.overviewMetrics.get, props.dataMode === 'live' ? { days: props.days } : 'skip');
  const recent = useQuery(api.dashboard.getOverviewRecentMessagesState, {});
  const thread = useQuery(api.inbox.getInboxConversationThread, selectedChat
    ? { conversationId: selectedChat.conversationId } : 'skip');
  const conversation = thread?.clerkOrgId === orgId &&
    thread.conversation?.id === selectedChat?.conversationId ? thread.conversation : null;
  const conversationId = conversation?.id;
  useLayoutEffect(() => {
    const transcript = transcriptRef.current;
    if (conversationId && transcript) transcript.scrollTop = transcript.scrollHeight;
  }, [conversationId]);

  const closeChat = () => setSelectedChat(null);

  return <>
    <HomePage {...props}
      snapshot={snapshot?.clerkOrgId === orgId ? snapshot : undefined}
      recentChats={recent?.clerkOrgId === orgId ? recent.recentMessages : undefined}
      recentChatsLoading={recent === undefined}
      onOpenRecentChat={setSelectedChat}
    />
    <ResponsiveSheet variant="drawer" isOpen={selectedChat !== null} onClose={closeChat}
      ariaLabel={selectedChat?.contactName ?? 'Recent conversation'}>
      <div className="flex items-start justify-between gap-3 border-b border-[var(--edge-control-subtle)] p-5">
        <div>
          <h2 className="font-semibold break-words">{selectedChat?.contactName}</h2>
          <p className="mt-0.5 text-[12px] text-[var(--fg-muted)]">WhatsApp</p>
        </div>
        <button type="button" aria-label="Close conversation" onClick={closeChat}
          className="rounded-md p-2 -m-2 hover:bg-[var(--app-header-hover)]"><X size={18} /></button>
      </div>
      <div ref={transcriptRef} className="flex-1 overflow-y-auto p-5">
        {thread === undefined ? <div className="py-10 flex justify-center"><SpinnerBars /></div>
          : !conversation ? <p className="text-[13px] text-[var(--fg-muted)]">Conversation unavailable</p>
          : conversation.messages.length === 0 ? <p className="text-[13px] text-[var(--fg-muted)]">No messages yet</p>
          : <ul className="flex flex-col gap-3" aria-label="Conversation messages">
            {conversation.messages.map((message) => (
              <li key={message.id} className={`max-w-[90%] rounded-xl px-3 py-2 ${message.role === 'user'
                ? 'self-start bg-[var(--app-card)]' : 'self-end bg-[var(--bento-blue-bg)]'}`}>
                {message.imageUrl && <img src={message.imageUrl} alt={message.mediaFileName ?? 'WhatsApp image'}
                  loading="lazy" className="mb-2 max-h-56 rounded-lg object-contain" />}
                {message.audioUrl && <audio controls preload="none" src={message.audioUrl}
                  aria-label="WhatsApp audio message" className="mb-2 w-full" />}
                <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">{message.content}</p>
                <time dateTime={new Date(message.createdAt).toISOString()} className="block text-[10.5px] text-[var(--fg-muted)] mt-1">
                  {messageTime.format(message.createdAt)}
                </time>
              </li>
            ))}
          </ul>}
      </div>
    </ResponsiveSheet>
  </>;
}

export function ConnectedHomePage({ workspace, ...props }: HomePageProps & { workspace: DashboardWorkspace }) {
  const homeProps = { ...props, dataMode: workspace.environment,
    greetingName: workspace.greetingName, overviewControls: workspace.overviewControls };
  if (workspace.environment === 'seeded' && workspace.seeded) {
    return <OverviewQueryBoundary fallback={<HomePage {...homeProps} />}><SeededHomePage {...homeProps} /></OverviewQueryBoundary>;
  }
  if (workspace.environment !== 'seeded' && workspace.orgId) {
    return <OverviewQueryBoundary key={workspace.orgId} fallback={<HomePage {...homeProps} />}>
      <WorkspaceHomePage {...homeProps} orgId={workspace.orgId} />
    </OverviewQueryBoundary>;
  }
  return <HomePage {...homeProps} />;
}
