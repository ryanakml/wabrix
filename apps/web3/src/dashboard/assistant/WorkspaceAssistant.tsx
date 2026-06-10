import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useMutation, usePaginatedQuery, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';
import { api } from '@wabrix/backend/convex/_generated/api';
import type { MetricKey, Period } from '../overview/metrics';

const functions = api.workspaceAssistant;
export type AssistantIdentity = NonNullable<FunctionArgs<typeof functions.send>['expectedWorkspace']>;
export type Environment = FunctionArgs<typeof functions.send>['environment'];
type Session = NonNullable<FunctionReturnType<typeof functions.getSession>>;
type Turn = FunctionReturnType<typeof functions.thread>['page'][number];
type SessionId = Session['id'];
type SendArgs = FunctionArgs<typeof functions.send>;

export type AssistantTurn = Omit<Turn, 'id'> & { id: string };
type Transport = {
  sessionId: SessionId | null;
  session?: Session | null;
  turns: Turn[];
  sessions: Session[];
  historyLoading: boolean;
  moreHistory?: () => void;
  moreTurns?: () => void;
  send: (args: SendArgs) => Promise<FunctionReturnType<typeof functions.send>>;
  newChat: (args: FunctionArgs<typeof functions.newChat>) => Promise<SessionId>;
  archive: (args: FunctionArgs<typeof functions.archive>) => Promise<unknown>;
  cancel: (args: FunctionArgs<typeof functions.cancel>) => Promise<unknown>;
  retry: (args: FunctionArgs<typeof functions.retry>) => Promise<unknown>;
};

interface Assistant {
  days: Period;
  setDays: (days: Period) => void;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  activeId: SessionId | null;
  session?: Session | null;
  turns: AssistantTurn[];
  sessions: Session[];
  waiting: boolean;
  historyLoading?: boolean;
  moreHistory?: () => void;
  moreTurns?: () => void;
  error: string;
  input: string;
  setInput: (value: string) => void;
  search: string;
  setSearch: (value: string) => void;
  category: 'all' | 'analytics' | 'guidance' | 'inbox_copilot' | 'bot_studio';
  setCategory: (category: Assistant['category']) => void;
  historyOpen: boolean;
  setHistoryOpen: (open: boolean) => void;
  send: (question: string, options?: { newSession?: boolean; days?: Period; keys?: MetricKey[] }) => Promise<boolean>;
  newChat: () => Promise<void>;
  selectChat: (id: SessionId) => void;
  archive: (id: SessionId) => Promise<void>;
  cancel: (id: string) => Promise<void>;
  retry: (id: string) => Promise<void>;
}

const Context = createContext<Assistant | null>(null);
export function useWorkspaceAssistant() {
  const assistant = useContext(Context);
  if (!assistant) throw new Error('Workspace Assistant must be mounted at the application shell.');
  return assistant;
}

const errors: Record<string, string> = {
  ASSISTANT_INVALID_QUESTION: 'Enter a question between 1 and 2,000 characters.',
  ASSISTANT_SESSION_UNAVAILABLE: 'This conversation is unavailable.',
  ASSISTANT_BUSY: 'Finish or stop the current response first.',
  ASSISTANT_WORKSPACE_CHANGED: 'Your workspace changed. Open the assistant in the active workspace and try again.',
  ASSISTANT_CONCURRENCY: 'Too many assistant responses are already in progress. Wait a moment and retry.',
  ASSISTANT_RATE_LIMIT: 'Too many assistant requests in the last minute. Wait a moment and retry.',
  ASSISTANT_DAILY_LIMIT: 'The assistant has reached its request limit for the last 24 hours. Try again later.',
  ASSISTANT_UNAVAILABLE: 'Workspace Assistant is temporarily unavailable. Try again later.',
};

function readPreference(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function writePreference(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* Conversation storage is server-side. */ }
}

type Scope = { environment: Environment; expectedWorkspace?: AssistantIdentity; storageKey?: string; unavailable?: string; days: Period; setDays: (days: Period) => void };
type Pending = { args: SendArgs; createdAt: number; failed?: boolean };

function Controller({ environment, expectedWorkspace, storageKey, unavailable, days, setDays, render }: Scope & {
  render: (assistant: Assistant, setTransport: (transport: Transport) => void) => ReactNode;
}) {
  const [isOpen, setOpen] = useState(() => !!storageKey && readPreference(storageKey + ':open') === '1');
  const [activeId, setActiveId] = useState<SessionId | null>(() =>
    (storageKey && readPreference(storageKey) || null) as SessionId | null);
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Assistant['category']>('all');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const transportRef = useRef<Transport | null>(null);
  const locked = useRef(false);
  // Query results are lifted through an effect so the controller survives every route.
  const [transport, setTransport] = useState<Transport | null>(null);
  const setTransportRef = useRef((next: Transport) => {
    transportRef.current = next;
    setTransport(next);
  });
  const session = transport?.session?.id === activeId ? transport.session : undefined;
  const savedTurns = session ? transport?.turns ?? [] : [];
  const pendingTurn: AssistantTurn | null = pending && !savedTurns.some((turn) => turn.requestId === pending.args.requestId)
    ? {
      id: pending.args.requestId, requestId: pending.args.requestId, question: pending.args.question,
      answer: '', status: pending.failed ? 'failed' : 'queued', createdAt: pending.createdAt, evidence: [], error: undefined,
    } : null;
  const turns = pendingTurn ? [...savedTurns, pendingTurn] : savedTurns;
  const waiting = submitting || !!session?.activeTurnId || turns.some((turn) => turn.status === 'queued' || turn.status === 'streaming');

  useEffect(() => {
    if (storageKey) {
      writePreference(storageKey, activeId ?? '');
      writePreference(storageKey + ':open', isOpen ? '1' : '0');
    }
  }, [activeId, isOpen, storageKey]);
  useEffect(() => {
    if (activeId && transport?.sessionId === activeId && transport.session === null) setActiveId(null);
  }, [activeId, transport?.sessionId, transport?.session]);
  useEffect(() => {
    if (pending && savedTurns.some((turn) => turn.requestId === pending.args.requestId)) setPending(null);
  }, [pending, savedTurns]);

  async function operate(operation: (client: Transport) => Promise<void>) {
    if (locked.current) return false;
    const client = transportRef.current;
    if (!client) {
      setError(unavailable ?? 'Connecting to the workspace. Try again in a moment.');
      return false;
    }
    locked.current = true;
    setError('');
    try {
      await operation(client);
      return true;
    } catch (cause) {
      const code = cause instanceof ConvexError && typeof cause.data === 'string' ? cause.data : '';
      setError(errors[code] ?? 'The conversation could not be updated. Try again.');
      return false;
    } finally {
      locked.current = false;
    }
  }

  async function submit(args: SendArgs) {
    if (locked.current) return false;
    setOpen(true);
    setHistoryOpen(false);
    if (!args.sessionId) setActiveId(null);
    setPending({ args, createdAt: Date.now() });
    setSubmitting(true);
    const ok = await operate(async (client) => {
      const { sessionId } = await client.send(args);
      setActiveId(sessionId);
    });
    setSubmitting(false);
    if (!ok) setPending((current) => current ? { ...current, failed: true } : current);
    return ok;
  }

  const assistant: Assistant = {
    isOpen, setOpen, days, setDays, activeId, session, turns, waiting, input, setInput,
    sessions: transport?.sessions ?? [], historyLoading: transport?.historyLoading,
    moreHistory: transport?.moreHistory, moreTurns: transport?.moreTurns, error, search, setSearch,
    category, setCategory, historyOpen, setHistoryOpen,
    send: (question, options) => {
      const trimmed = question.trim();
      if (!trimmed || trimmed.length > 2000) {
        setOpen(true);
        setError(errors.ASSISTANT_INVALID_QUESTION);
        return Promise.resolve(false);
      }
      if (waiting && !options?.newSession) return Promise.resolve(false);
      return submit({
        question: trimmed, environment, expectedWorkspace, sessionId: options?.newSession ? undefined : activeId ?? undefined,
        requestId: crypto.randomUUID(), days: options?.days ?? days, keys: options?.keys ?? [],
      });
    },
    newChat: async () => {
      const ok = await operate(async (client) => { setActiveId(await client.newChat({ environment, expectedWorkspace, days })); });
      if (!ok && transportRef.current) return;
      if (!ok) setActiveId(null);
      setPending(null);
      setInput('');
      setHistoryOpen(false);
    },
    selectChat: (id) => {
      setActiveId(id); setPending(null); setInput(''); setError(''); setHistoryOpen(false);
    },
    archive: async (id) => {
      await operate(async (client) => {
        await client.archive({ environment, expectedWorkspace, sessionId: id });
        if (activeId === id) { setPending(null); setActiveId(null); }
      });
    },
    cancel: async (id) => {
      if (activeId) await operate(async (client) => {
        await client.cancel({ environment, expectedWorkspace, sessionId: activeId, turnId: id as Turn['id'] });
      });
    },
    retry: async (id) => {
      if (pending?.failed && pending.args.requestId === id) {
        await submit(pending.args);
      } else if (activeId) {
        await operate(async (client) => {
          await client.retry({ environment, expectedWorkspace, sessionId: activeId, turnId: id as Turn['id'] });
        });
      }
    },
  };
  return <Context.Provider value={assistant}>{render(assistant, setTransportRef.current)}</Context.Provider>;
}

function ConvexTransport({ environment, expectedWorkspace, assistant, receive }: {
  environment: Environment; expectedWorkspace?: AssistantIdentity; assistant: Assistant; receive: (transport: Transport) => void;
}) {
  const { activeId, category, historyOpen, search } = assistant;
  const [stableSearch, setStableSearch] = useState(search);
  useEffect(() => {
    const debounce = window.setTimeout(() => setStableSearch(search), 180);
    return () => window.clearTimeout(debounce);
  }, [search]);
  const session = useQuery(functions.getSession, activeId ? { environment, expectedWorkspace, sessionId: activeId } : 'skip');
  const thread = usePaginatedQuery(functions.thread, session ? { environment, expectedWorkspace, sessionId: session.id } : 'skip', { initialNumItems: 20 });
  const history = usePaginatedQuery(functions.history, historyOpen ? {
    environment, expectedWorkspace, search: stableSearch,
    ...(category === 'analytics' || category === 'guidance' ? { category } : {}),
  } : 'skip', { initialNumItems: 20 });
  const send = useMutation(functions.send);
  const newChat = useMutation(functions.newChat);
  const cancel = useMutation(functions.cancel);
  const retry = useMutation(functions.retry);
  const archive = useMutation(functions.archive);

  const importHistory = useMutation(functions.importHistory);
  useEffect(() => {
    if (environment !== 'live' || !historyOpen) return;
    let stopped = false;
    void (async () => {
      let cursor: string | null = null;
      do { cursor = await importHistory({ cursor, expectedWorkspace }); } while (!stopped && cursor !== null);
    })().catch(() => { /* Current conversations remain available on a legacy import error. */ });
    return () => { stopped = true; };
  }, [environment, expectedWorkspace, historyOpen, importHistory]);

  const { results: messages, status: threadStatus, loadMore: loadThread } = thread;
  const { results: sessions, status: historyStatus, loadMore: loadHistory } = history;
  useEffect(() => {
    receive({
      sessionId: activeId, session, turns: [...messages].reverse(), sessions,
      historyLoading: historyStatus === 'LoadingFirstPage',
      moreHistory: historyStatus === 'CanLoadMore' ? () => loadHistory(20) : undefined,
      moreTurns: threadStatus === 'CanLoadMore' ? () => loadThread(20) : undefined,
      send, newChat, cancel, retry, archive,
    });
  }, [receive, activeId, session, messages, sessions, historyStatus, threadStatus, loadThread, loadHistory, send, newChat, cancel, retry, archive]);
  return null;
}

export function WorkspaceAssistantShell({ children, connected = false, ...scope }: Scope & {
  connected?: boolean; children: ReactNode;
}) {
  return <Controller {...scope} render={(assistant, receive) => <>
    {connected && <ConvexTransport environment={scope.environment} expectedWorkspace={scope.expectedWorkspace} assistant={assistant} receive={receive} />}
    {children}
  </>} />;
}
