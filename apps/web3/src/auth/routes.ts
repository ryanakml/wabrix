export const LANDING = '/landing';
export const SIGN_IN = '/auth/sign-in';
export const SIGN_UP = '/auth/sign-up';
export const OVERVIEW = '/dashboard#dashboard/overview';

const dashboardSections = new Set([
  'overview', 'home', 'inbox', 'inbox-reference', 'live-inbox-ref', 'reference',
  'steep-ai', 'knowledge', 'contacts', 'gateway', 'metrics', 'all-teams',
]);

export function dashboardDestination(value: string | null, origin: string): string {
  if (!value) return OVERVIEW;
  try {
    const url = new URL(value, origin);
    if (url.origin === origin && (url.pathname === '/' || url.pathname === '/dashboard')) {
      const section = url.hash.slice('#dashboard/'.length);
      if (url.hash.startsWith('#dashboard/') && dashboardSections.has(section)) return `/dashboard${url.hash}`;
    }
  } catch {
    // Invalid return locations fall back to Overview.
  }
  return OVERVIEW;
}

export function authUrl(path: typeof SIGN_IN | typeof SIGN_UP, destination: string) {
  return destination === OVERVIEW ? path : `${path}?${new URLSearchParams({ return_to: destination })}`;
}
