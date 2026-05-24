import { Component, useState, type ReactNode } from 'react';
import { ClerkProvider, OrganizationSwitcher, SignInButton, useAuth, useUser } from '@clerk/clerk-react';
import { ConvexReactClient } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import type { Period } from '../overview/metrics';
import { HomePage, type HomePageProps } from './HomePage';

type HomeProps = Omit<HomePageProps, 'days' | 'onPeriodChange'>;

const convexUrl = import.meta.env.VITE_CONVEX_URL?.trim();
const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim();
const liveClient = convexUrl && clerkKey ? new ConvexReactClient(convexUrl) : undefined;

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
  return <HomePage key={orgId ?? 'guest'} {...homeProps} />;
}

export function ConnectedHomePage(props: HomeProps) {
  const [days, setDays] = useState<Period>(30);
  const homeProps = { ...props, days, onPeriodChange: setDays };
  const preview = new URLSearchParams(window.location.search).get('preview');
  if (preview === 'demo') return <HomePage {...homeProps} dataMode="demo" />;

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
