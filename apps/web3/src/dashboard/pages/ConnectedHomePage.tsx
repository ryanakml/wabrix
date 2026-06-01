import { Component, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ClerkProvider, OrganizationSwitcher, SignInButton, useAuth, useUser } from '@clerk/clerk-react';
import { ConvexProvider, ConvexReactClient, useAction, useConvexAuth, useQuery } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { api } from '@wabrix/backend/convex/_generated/api';
import { X } from 'lucide-react';
import { ResponsiveSheet } from '../components/common/ResponsiveSheet';
import type { Period } from '../overview/metrics';
import { HomePage, type HomePageProps, type RecentConversation } from './HomePage';

type HomeProps = Omit<HomePageProps, 'days' | 'onPeriodChange'>;

const convexUrl = import.meta.env.VITE_CONVEX_URL?.trim();
const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim();
const liveClient = convexUrl && clerkKey ? new ConvexReactClient(convexUrl) : undefined;
const previewUrl = import.meta.env.DEV ? import.meta.env.VITE_OVERVIEW_PREVIEW_URL?.trim() : undefined;
const previewClient = previewUrl && /^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/?$/.test(previewUrl)
  ? new ConvexReactClient(previewUrl) : undefined;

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
  const { isAuthenticated } = useConvexAuth();
  const authArgs = isAuthenticated ? {} : 'skip';
  const snapshot = useQuery(api.overviewMetrics.get, isAuthenticated ? { days: props.days } : 'skip');
  const recent = useQuery(api.dashboard.getOverviewRecentMessagesState, authArgs);
  const history = useQuery(api.overviewMetrics.getRecentAnalysis, authArgs);
  const thread = useQuery(api.inbox.getInboxConversationThread, isAuthenticated && selectedChat
    ? { conversationId: selectedChat.conversationId } : 'skip');
  const analyze = useAction(api.overviewAnalysis.analyze);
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
      recentChats={isAuthenticated && recent?.clerkOrgId === orgId ? recent.recentMessages : undefined}
      recentChatsLoading={isAuthenticated && recent === undefined}
      onOpenRecentChat={setSelectedChat}
      analysisHistory={isAuthenticated && history?.clerkOrgId === orgId ? history.chats : undefined}
      analyze={isAuthenticated ? (question, keys) => analyze({ question, keys, days: props.days }) : undefined}
    />
    {isAuthenticated && <ResponsiveSheet variant="drawer" isOpen={selectedChat !== null} onClose={closeChat}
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
        {thread === undefined ? <p role="status" className="text-[13px] text-[var(--fg-muted)]">Loading conversation…</p>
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
    </ResponsiveSheet>}
  </>;
}

function LiveHomePage(props: HomePageProps) {
  const { isLoaded, isSignedIn, orgId } = useAuth();
  const { user } = useUser();
  const controls = isLoaded && (
    isSignedIn ? (
      <OrganizationSwitcher hidePersonal afterSelectOrganizationUrl={window.location.href} />
    ) : (
      <SignInButton mode="modal">
        <button type="button" className="rounded-md border border-[var(--edge-control)] px-2 py-1 text-xs">
          Sign in
        </button>
      </SignInButton>
    )
  );
  const homeProps = { ...props, overviewControls: controls, greetingName: user?.firstName ?? undefined };
  if (!isSignedIn || !orgId) return <HomePage {...homeProps} />;
  return (
    <OverviewQueryBoundary key={orgId} fallback={<HomePage {...homeProps} />}>
      <WorkspaceHomePage {...homeProps} orgId={orgId} />
    </OverviewQueryBoundary>
  );
}

export function ConnectedHomePage(props: HomeProps) {
  const [days, setDays] = useState<Period>(30);
  const homeProps = { ...props, days, onPeriodChange: setDays };
  const preview = new URLSearchParams(window.location.search).get('preview');
  if (preview === 'demo') return <HomePage {...homeProps} dataMode="demo" />;

  if (preview === 'seeded' && previewClient) {
    return (
      <ConvexProvider client={previewClient}>
        <OverviewQueryBoundary fallback={<HomePage {...homeProps} dataMode="seeded" />}>
          <SeededHomePage {...homeProps} />
        </OverviewQueryBoundary>
      </ConvexProvider>
    );
  }

  if (preview !== 'seeded' && liveClient && clerkKey) {
    return (
      <OverviewQueryBoundary fallback={<HomePage {...homeProps} />}>
        <ClerkProvider publishableKey={clerkKey}>
          <ConvexProviderWithClerk client={liveClient} useAuth={useAuth}>
            <LiveHomePage {...homeProps} />
          </ConvexProviderWithClerk>
        </ClerkProvider>
      </OverviewQueryBoundary>
    );
  }

  return <HomePage {...homeProps} />;
}
