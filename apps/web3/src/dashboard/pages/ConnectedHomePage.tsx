import { Component } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { ClerkProvider, OrganizationSwitcher, SignInButton, useAuth, useUser } from '@clerk/clerk-react';
import { ConvexProvider, ConvexReactClient, useConvexAuth, useQuery } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { api } from '@wabrix/backend/convex/_generated/api';
import { HomePage } from './HomePage';

type HomeProps = ComponentProps<typeof HomePage>;

const convexUrl = import.meta.env.VITE_CONVEX_URL?.trim();
const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim();
const previewUrl = import.meta.env.DEV ? import.meta.env.VITE_OVERVIEW_PREVIEW_URL?.trim() : undefined;
const liveClient = convexUrl && clerkKey ? new ConvexReactClient(convexUrl) : undefined;
const previewClient = previewUrl && /^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/?$/.test(previewUrl)
  ? new ConvexReactClient(previewUrl)
  : undefined;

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

function SeededHomePage(props: HomeProps) {
  const inbound = useQuery(api.dashboard.getOverviewInboundPreview, {});
  return <HomePage {...props} inbound={inbound ?? undefined} seededPreview />;
}

function LiveInboundHomePage({ orgId, ...props }: HomeProps & { orgId: string }) {
  const { isAuthenticated } = useConvexAuth();
  const inbound = useQuery(api.dashboard.getOverviewInboundState, isAuthenticated ? {} : 'skip');

  return <HomePage {...props} inbound={inbound?.clerkOrgId === orgId ? inbound : undefined} />;
}

function LiveHomePage(props: HomeProps) {
  const { isLoaded, isSignedIn, orgId } = useAuth();
  const { user } = useUser();
  const controls = isLoaded && (
    isSignedIn ? (
      <OrganizationSwitcher hidePersonal afterSelectOrganizationUrl={window.location.href} />
    ) : (
      <SignInButton mode="modal">
        <button type="button" className="rounded-md border border-[var(--edge-control)] px-2 py-1 text-xs">
          Sign in to workspace
        </button>
      </SignInButton>
    )
  );
  const homeProps = { ...props, overviewControls: controls, greetingName: user?.firstName ?? undefined };
  const fallback = <HomePage {...homeProps} />;
  if (!isSignedIn || !orgId) return fallback;

  return (
    <OverviewQueryBoundary key={orgId} fallback={fallback}>
      <LiveInboundHomePage {...homeProps} orgId={orgId} />
    </OverviewQueryBoundary>
  );
}

export function ConnectedHomePage(props: HomeProps) {
  const preview = new URLSearchParams(window.location.search).get('preview');
  if (preview === 'seeded' && previewClient) {
    return (
      <ConvexProvider client={previewClient}>
        <OverviewQueryBoundary fallback={<HomePage {...props} />}>
          <SeededHomePage {...props} />
        </OverviewQueryBoundary>
      </ConvexProvider>
    );
  }

  if (preview !== 'demo' && preview !== 'seeded' && liveClient && clerkKey) {
    return (
      <ClerkProvider publishableKey={clerkKey}>
        <ConvexProviderWithClerk client={liveClient} useAuth={useAuth}>
          <LiveHomePage {...props} />
        </ConvexProviderWithClerk>
      </ClerkProvider>
    );
  }

  return <HomePage {...props} />;
}
