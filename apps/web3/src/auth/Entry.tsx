import { useEffect, type ReactNode } from 'react';
import { OrganizationList, SignIn, SignUp, useAuth, useClerk } from '@clerk/clerk-react';
import { authUrl, LANDING, SIGN_IN, SIGN_UP } from './routes';
import SpinnerBars from '../dashboard/components/common/SpinnerBars';

export function EntryLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-dvh grid place-items-center bg-[var(--app-canvas)] p-5 text-[var(--fg-primary)]">
      <div className="w-full max-w-md flex flex-col items-center gap-4">{children}</div>
    </main>
  );
}

export function EntryStatus({ children }: { children: ReactNode }) {
  return (
    <EntryLayout>
      <div className="flex flex-col items-center gap-3 text-[var(--fg-secondary)]">
        <SpinnerBars />
        <p role="status" className="text-sm text-[var(--fg-secondary)]">{children}</p>
      </div>
    </EntryLayout>
  );
}

export function Redirect({ to }: { to: string }) {
  useEffect(() => window.location.replace(to), [to]);
  return <EntryStatus>Opening Wabrix…</EntryStatus>;
}

export function AuthEntry({ signUp, destination }: { signUp: boolean; destination: string }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <EntryStatus>Loading sign-in…</EntryStatus>;
  if (isSignedIn) return <Redirect to={destination} />;

  return (
    <EntryLayout>
      <a href={LANDING} className="text-sm text-[var(--fg-secondary)] hover:underline">Back to landing</a>
      {signUp ? (
        <SignUp routing="hash" signInUrl={authUrl(SIGN_IN, destination)}
          forceRedirectUrl={destination} signInForceRedirectUrl={destination} />
      ) : (
        <SignIn routing="hash" signUpUrl={authUrl(SIGN_UP, destination)}
          forceRedirectUrl={destination} signUpForceRedirectUrl={destination} />
      )}
    </EntryLayout>
  );
}

export function WorkspaceEntry({ destination, pendingMembership }: { destination: string; pendingMembership?: boolean }) {
  const { signOut } = useClerk();
  return (
    <EntryLayout>
      <h1 className="text-lg font-semibold">Choose a workspace</h1>
      {pendingMembership && (
        <p role="status" className="text-center text-sm text-[var(--fg-secondary)]">
          Dashboard access is pending for the selected workspace. Your access will update when your membership syncs.
        </p>
      )}
      <OrganizationList hidePersonal afterSelectOrganizationUrl={destination} afterCreateOrganizationUrl={destination} />
      <button type="button" onClick={() => void signOut({ redirectUrl: authUrl(SIGN_IN, destination) })}
        className="text-sm text-[var(--fg-secondary)] hover:underline">Sign out</button>
    </EntryLayout>
  );
}
