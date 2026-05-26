import { Component, useState, type ReactNode } from 'react';
import { ClerkProvider, OrganizationSwitcher, SignInButton, useAuth, useUser } from '@clerk/clerk-react';
import { ConvexProvider, ConvexReactClient, useAction, useConvexAuth, useQuery } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { api } from '@wabrix/backend/convex/_generated/api';
import type { Period } from '../overview/metrics';
import { HomePage, type HomePageProps } from './HomePage';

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

function WorkspaceHomePage({ orgId, ...props }: HomePageProps & { orgId: string }) {
  const { isAuthenticated } = useConvexAuth();
  const snapshot = useQuery(api.overviewMetrics.get, isAuthenticated ? { days: props.days } : 'skip');
  const recent = useQuery(api.overviewMetrics.getRecentAnalysis, isAuthenticated ? {} : 'skip');
  const analyze = useAction(api.overviewAnalysis.analyze);
  return <HomePage {...props}
    snapshot={snapshot?.clerkOrgId === orgId ? snapshot : undefined}
    recentChats={recent?.clerkOrgId === orgId ? recent.chats : undefined}
    analyze={isAuthenticated ? (question, keys) => analyze({ question, keys, days: props.days }) : undefined}
  />;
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
