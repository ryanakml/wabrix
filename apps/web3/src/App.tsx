import { lazy, Suspense, useMemo, useState } from 'react';
import { ClerkProvider, SignInButton, useAuth, useClerk, useOrganizationList, useUser } from '@clerk/clerk-react';
import { ConvexProvider, ConvexReactClient, useConvexAuth, useQuery } from 'convex/react';
import { api } from '@wabrix/backend/convex/_generated/api';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { DashboardRoot, type DashboardWorkspace } from './dashboard/DashboardRoot';
import { WorkspaceAssistantShell, type Environment } from './dashboard/assistant/WorkspaceAssistant';
import { AuthEntry, EntryStatus, Redirect, WorkspaceEntry } from './auth/Entry';
import { authUrl, dashboardDestination, LANDING, SIGN_IN, SIGN_UP } from './auth/routes';
import type { Period } from './dashboard/overview/metrics';

const convexUrl = import.meta.env.VITE_CONVEX_URL?.trim();
const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim();
const liveClient = convexUrl && clerkKey ? new ConvexReactClient(convexUrl) : undefined;
const previewUrl = import.meta.env.DEV ? import.meta.env.VITE_OVERVIEW_PREVIEW_URL?.trim() : undefined;
const seededClient = previewUrl && /^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/?$/.test(previewUrl)
  ? new ConvexReactClient(previewUrl) : undefined;
const Landing = lazy(() => import('./landing/Landing'));
const url = new URL(window.location.href);
const isLanding = url.pathname === LANDING || url.pathname === LANDING + '/';
if (isLanding) document.documentElement.dataset.view = 'landing';
const authPath = [SIGN_IN, SIGN_UP].find((path) => url.pathname === path || url.pathname.startsWith(path + '/'));
const preview = url.searchParams.get('preview');
const initialEnvironment: Environment = preview === 'demo' ? 'demo' : preview === 'seeded' && seededClient ? 'seeded' : 'live';

function Shell({ workspace, unavailable, demoByDefault = false }: {
  workspace: DashboardWorkspace;
  unavailable?: string;
  demoByDefault?: boolean;
}) {
  const [days, setDays] = useState<Period>(30);
  const [demo, setDemo] = useState<boolean>();
  const [overviewEmpty, setOverviewEmpty] = useState(false);
  const environment = (demo ?? demoByDefault) ? 'demo' : workspace.environment;
  const connected = !!workspace.assistantIdentity;
  const storageKey = connected ? `wabrix:workspace-assistant:${workspace.assistantIdentity?.clerkOrgId}:${workspace.assistantIdentity?.clerkUserId}:${environment}` : undefined;
  return (
    <WorkspaceAssistantShell
      key={storageKey || environment} connected={connected} environment={environment} storageKey={storageKey}
      unavailable={unavailable} expectedWorkspace={workspace.assistantIdentity} days={days} setDays={setDays}
    >
      <DashboardRoot workspace={{ ...workspace, environment }} overviewEmpty={overviewEmpty} setDemo={(enabled) => {
        setDemo(enabled);
        setOverviewEmpty(!enabled);
      }} />
    </WorkspaceAssistantShell>
  );
}

function AuthenticatedShell({ environment }: { environment: Environment }) {
  const { signOut } = useClerk();
  const { isLoaded, isSignedIn, orgId, userId } = useAuth();
  const { user } = useUser();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const expectedWorkspace = useMemo(() => orgId && userId ? { clerkOrgId: orgId, clerkUserId: userId } : undefined, [orgId, userId]);
  const access = useQuery(api.workspaceAssistant.hasAccess, isAuthenticated && expectedWorkspace
    ? { environment, expectedWorkspace } : 'skip');
  const demoByDefault = useQuery(api.overviewMetrics.getDemoPreference, environment === 'live' && access && expectedWorkspace
    ? expectedWorkspace : 'skip');
  const { userMemberships, setActive } = useOrganizationList({ userMemberships: true });
  const workspaces = userMemberships.data?.map(({ organization }) => ({
    id: organization.id, name: organization.name, initial: organization.name[0]?.toUpperCase() || 'W',
    active: organization.id === orgId,
  }));
  if (environment === 'live') {
    const destination = dashboardDestination(window.location.href, window.location.origin);
    if (!isLoaded) return <EntryStatus>Loading sign-in…</EntryStatus>;
    if (!isSignedIn) return <Redirect to={authUrl(SIGN_IN, destination)} />;
    if (!expectedWorkspace) return <WorkspaceEntry destination={destination} />;
    if (isLoading || (isAuthenticated && access === undefined)) return <EntryStatus>Connecting to the workspace…</EntryStatus>;
    if (!isAuthenticated || !access) return <WorkspaceEntry destination={destination} pendingMembership />;
    if (demoByDefault === undefined) return <EntryStatus>Loading workspace preferences…</EntryStatus>;
  }
  const controls = isLoaded && !isSignedIn && (
    <SignInButton mode="modal">
      <button type="button" className="rounded-md border border-[var(--edge-control)] px-2 py-1 text-xs">Sign in</button>
    </SignInButton>
  );
  return <Shell key={expectedWorkspace ? `${expectedWorkspace.clerkUserId}:${expectedWorkspace.clerkOrgId}` : environment}
    demoByDefault={demoByDefault} workspace={{
    environment, overviewControls: controls, greetingName: user?.firstName ?? undefined,
    orgId: access ? orgId ?? undefined : undefined, seeded: environment === 'seeded',
    assistantIdentity: access ? expectedWorkspace : undefined,
    onLogout: isSignedIn ? () => void signOut({ redirectUrl: SIGN_IN }) : undefined,
    workspaces: isSignedIn ? workspaces : undefined,
    onSelectWorkspace: setActive ? (id) => { void setActive({ organization: id }); } : undefined,
  }} unavailable={isLoading || (isAuthenticated && orgId && access === undefined) ? 'Connecting to the workspace.'
    : 'Sign in and select a workspace you belong to.'} />;
}

export default function App() {
  if (isLanding) return <Suspense fallback={null}><Landing /></Suspense>;
  if (url.pathname === '/' && url.hash === '#landing') return <Redirect to={LANDING} />;

  if (authPath) {
    if (!clerkKey || !liveClient) return <EntryStatus>Wabrix sign-in is unavailable.</EntryStatus>;
    const destination = dashboardDestination(url.searchParams.get('return_to'), url.origin);
    return <ClerkProvider publishableKey={clerkKey} signInUrl={SIGN_IN} signUpUrl={SIGN_UP}
      afterSignOutUrl={SIGN_IN}>
      <AuthEntry signUp={authPath === SIGN_UP} destination={destination} />
    </ClerkProvider>;
  }

  const client = initialEnvironment === 'seeded' ? seededClient : liveClient;
  if (client && clerkKey) {
    return <ClerkProvider publishableKey={clerkKey} signInUrl={SIGN_IN} signUpUrl={SIGN_UP} afterSignOutUrl={SIGN_IN}>
      <ConvexProviderWithClerk client={client} useAuth={useAuth}>
        <AuthenticatedShell environment={initialEnvironment} />
      </ConvexProviderWithClerk>
    </ClerkProvider>;
  }
  if (initialEnvironment === 'live') return <EntryStatus>Wabrix sign-in is unavailable.</EntryStatus>;

  const shell = <Shell workspace={{ environment: initialEnvironment, seeded: !!seededClient && initialEnvironment === 'seeded' }}
    unavailable="Connect and sign in to a workspace to use the assistant." />;
  return client ? <ConvexProvider client={client}>{shell}</ConvexProvider> : shell;
}
