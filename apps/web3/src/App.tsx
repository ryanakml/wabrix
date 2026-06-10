import { useMemo, useState } from 'react';
import { ClerkProvider, OrganizationSwitcher, SignInButton, useAuth, useOrganizationList, useUser } from '@clerk/clerk-react';
import { ConvexProvider, ConvexReactClient, useConvexAuth, useQuery } from 'convex/react';
import { api } from '@wabrix/backend/convex/_generated/api';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { DashboardRoot, type DashboardWorkspace } from './dashboard/DashboardRoot';
import { WorkspaceAssistantShell, type Environment } from './dashboard/assistant/WorkspaceAssistant';
import type { Period } from './dashboard/overview/metrics';

const convexUrl = import.meta.env.VITE_CONVEX_URL?.trim();
const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim();
const liveClient = convexUrl && clerkKey ? new ConvexReactClient(convexUrl) : undefined;
const previewUrl = import.meta.env.DEV ? import.meta.env.VITE_OVERVIEW_PREVIEW_URL?.trim() : undefined;
const seededClient = previewUrl && /^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/?$/.test(previewUrl)
  ? new ConvexReactClient(previewUrl) : undefined;
const preview = new URLSearchParams(window.location.search).get('preview');
const initialEnvironment: Environment = preview === 'demo' ? 'demo' : preview === 'seeded' ? 'seeded' : 'live';

function Shell({ workspace, unavailable }: { workspace: DashboardWorkspace; unavailable?: string }) {
  const [days, setDays] = useState<Period>(30);
  const [demo, setDemo] = useState(false);
  const [overviewEmpty, setOverviewEmpty] = useState(false);
  const environment = demo ? 'demo' : workspace.environment;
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
  const { isLoaded, isSignedIn, orgId, userId } = useAuth();
  const { user } = useUser();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const expectedWorkspace = useMemo(() => orgId && userId ? { clerkOrgId: orgId, clerkUserId: userId } : undefined, [orgId, userId]);
  const access = useQuery(api.workspaceAssistant.hasAccess, isAuthenticated && expectedWorkspace
    ? { environment, expectedWorkspace } : 'skip');
  const { userMemberships, setActive } = useOrganizationList({ userMemberships: true });
  const workspaces = userMemberships.data?.map(({ organization }) => ({
    id: organization.id, name: organization.name, initial: organization.name[0]?.toUpperCase() || 'W',
    active: organization.id === orgId,
  }));
  const controls = isLoaded && (isSignedIn ? (
    <OrganizationSwitcher hidePersonal afterSelectOrganizationUrl={window.location.href} />
  ) : (
    <SignInButton mode="modal">
      <button type="button" className="rounded-md border border-[var(--edge-control)] px-2 py-1 text-xs">Sign in</button>
    </SignInButton>
  ));
  return <Shell workspace={{
    environment, overviewControls: controls, greetingName: user?.firstName ?? undefined,
    orgId: isAuthenticated ? orgId ?? undefined : undefined, seeded: environment === 'seeded',
    assistantIdentity: access ? expectedWorkspace : undefined,
    workspaces: isSignedIn ? workspaces : undefined,
    onSelectWorkspace: setActive ? (id) => { void setActive({ organization: id }); } : undefined,
  }} unavailable={isLoading || (isAuthenticated && orgId && access === undefined) ? 'Connecting to the workspace.'
    : 'Sign in and select a workspace you belong to.'} />;
}

export default function App() {
  const client = initialEnvironment === 'seeded' ? seededClient : liveClient;
  if (client && clerkKey) {
    return <ClerkProvider publishableKey={clerkKey}>
      <ConvexProviderWithClerk client={client} useAuth={useAuth}>
        <AuthenticatedShell environment={initialEnvironment} />
      </ConvexProviderWithClerk>
    </ClerkProvider>;
  }
  const shell = <Shell workspace={{ environment: initialEnvironment, seeded: !!seededClient && initialEnvironment === 'seeded' }}
    unavailable="Connect and sign in to a workspace to use the assistant." />;
  return client ? <ConvexProvider client={client}>{shell}</ConvexProvider> : shell;
}
