import { useMemo } from 'react';
import { useQuery } from 'convex/react';
import { api } from '@wabrix/backend/convex/_generated/api';
import type { DashboardWorkspace } from '../DashboardRoot';
import { ContactsPage, type ContactsPageProps } from './ContactsPage';
import type { ContactsLiveBridge, LiveContactItem } from './contactsTypes';

function formatTimestamp(ts: number): string {
  if (!ts) return '—';
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatWindow(expiresAt: number, status: string | null): { open: boolean; label: string } {
  const now = Date.now();
  const remainingMs = expiresAt - now;
  const open = status === 'Open window' || remainingMs > 0;
  if (!open || remainingMs <= 0) {
    return { open: false, label: 'Template only' };
  }
  const totalMins = Math.floor(remainingMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return {
    open: true,
    label: `Open (${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m)`,
  };
}

function LiveContactsPage(props: ContactsPageProps) {
  const data = useQuery(api.inbox.getInboxContactsState, {});

  const contacts = useMemo<LiveContactItem[]>(() => {
    if (!data?.contacts) return [];
    return data.contacts.map((c) => {
      const win = formatWindow(c.serviceWindowExpiresAt, c.status);
      return {
        id: c.id,
        waId: c.phone,
        name: c.name,
        country: c.countryCode || '—',
        lastInbound: formatTimestamp(c.lastInboundAt),
        windowLabel: win.label,
        windowOpen: win.open,
        handler: c.optOut ? 'Opted out' : c.botPaused ? 'Operator' : 'AI Bot',
        conversationId: c.conversationId,
      };
    });
  }, [data]);

  const liveBridge: ContactsLiveBridge = {
    loading: data === undefined,
    contacts,
  };

  return <ContactsPage {...props} liveBridge={liveBridge} />;
}

export function ConnectedContactsPage({
  workspace,
  ...props
}: ContactsPageProps & { workspace: DashboardWorkspace }) {
  const previewParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('preview')
      : null;
  if (previewParam !== 'demo' && previewParam !== 'seeded' && !workspace.seeded && workspace.orgId) {
    return <LiveContactsPage {...props} />;
  }
  return <ContactsPage {...props} />;
}
