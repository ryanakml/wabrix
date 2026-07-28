import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy, Eye, EyeOff, X } from 'lucide-react';
import { useAccessibleOverlay } from '../hooks/useAccessibleOverlay';
import type { GatewayIntegrationSummary, GatewayLiveBridge } from './gatewayTypes';

interface QuickConnectWabaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToGuided: () => void;
  isLive: boolean;
  liveBridge?: GatewayLiveBridge;
  integration: GatewayIntegrationSummary | null;
  callbackUrl: string;
  onDemoConnected?: () => void;
}

export const QuickConnectWabaModal: React.FC<QuickConnectWabaModalProps> = ({
  isOpen,
  onClose,
  onSwitchToGuided,
  isLive,
  liveBridge,
  integration,
  callbackUrl,
  onDemoConnected,
}) => {
  const [wabaId, setWabaId] = useState('');
  const [phoneId, setPhoneId] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [appSecret, setAppSecret] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
  const [showSecrets, setShowSecrets] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);
  useAccessibleOverlay({
    isOpen,
    onClose,
    containerRef: modalRef,
  });

  useEffect(() => {
    if (!isOpen) return;
    setWabaId(integration?.businessAccountId ?? '');
    setPhoneId(integration?.phoneNumberId ?? '');
    setAccessToken('');
    setAppSecret('');
    setVerifyToken('');
    setShowSecrets(false);
    setError(null);
  }, [isOpen, integration?.businessAccountId, integration?.phoneNumberId]);

  if (!isOpen) return null;

  const handleCopy = (value: string, key: string) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLive || !liveBridge) {
      onDemoConnected?.();
      onClose();
      return;
    }
    const cleanWaba = wabaId.trim();
    const cleanPhone = phoneId.trim();
    if (!cleanWaba || !cleanPhone) {
      setError('WABA ID and Phone Number ID are required.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await liveBridge.onSaveIntegration({
        businessAccountId: cleanWaba,
        phoneNumberId: cleanPhone,
        accessToken: accessToken.trim() || undefined,
        appSecret: appSecret.trim() || undefined,
        verifyToken: verifyToken.trim() || undefined,
        enabled: true,
      });
      await liveBridge.onRefreshLifecycle();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect WABA.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label="Quick connect WhatsApp Cloud API"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] rounded-2xl bg-[var(--app-modal)] border border-[var(--edge-sheet)] shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[var(--edge-row-div)] flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium text-[var(--fg-primary)]">
              Quick connect WhatsApp
            </h2>
            <p className="text-[12px] text-[var(--fg-muted)] mt-0.5">
              Enter your Meta Cloud API credentials and webhook verify token.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto scrollbar-thin">
          {/* Webhook quick-copy */}
          <div className="rounded-xl bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="font-medium text-[var(--fg-editorial)]">Webhook endpoint</span>
              <span className="text-[var(--fg-faint)]">Subscribe: messages</span>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-[var(--app-composer)] border border-[var(--edge-sheet)] px-3 py-1.5 text-[11.5px]">
              <span className="text-[var(--fg-editorial-muted)] shrink-0">Callback URL</span>
              <span className="flex-1 font-mono text-[var(--fg-secondary)] truncate select-text">
                {callbackUrl}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(callbackUrl, 'qc-url')}
                className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer shrink-0 p-0.5"
              >
                {copiedKey === 'qc-url' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-[var(--app-composer)] border border-[var(--edge-sheet)] px-3 py-1.5 text-[11.5px]">
              <span className="text-[var(--fg-editorial-muted)] shrink-0">Verify Token</span>
              <input
                type="text"
                value={verifyToken}
                onChange={(e) => setVerifyToken(e.target.value)}
                placeholder={
                  integration?.hasVerifyToken ? 'Configured (rotate)' : 'Enter or generate'
                }
                className="flex-1 min-w-0 bg-transparent font-mono text-[12px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
              />
              <button
                type="button"
                onClick={() =>
                  setVerifyToken(`wabrix_verify_${Math.random().toString(36).slice(2, 10)}`)
                }
                className="text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] px-1.5 py-0.5 rounded border border-[var(--edge-sheet)] cursor-pointer shrink-0"
              >
                Generate
              </button>
              <button
                type="button"
                onClick={() => {
                  if (verifyToken) handleCopy(verifyToken, 'qc-token');
                }}
                className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer shrink-0 p-0.5"
              >
                {copiedKey === 'qc-token' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Credentials */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[var(--fg-editorial)]">
                Meta Cloud API credentials
              </span>
              <button
                type="button"
                onClick={() => setShowSecrets((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
              >
                {showSecrets ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{showSecrets ? 'Hide' : 'Show'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-[var(--fg-editorial-muted)]">WABA ID</label>
                <input
                  type="text"
                  value={wabaId}
                  onChange={(e) => setWabaId(e.target.value)}
                  placeholder="2215594839179646"
                  className="w-full rounded-xl bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3 py-2 text-[16px] md:text-[12.5px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[var(--fg-editorial-muted)]">
                  Phone Number ID
                </label>
                <input
                  type="text"
                  value={phoneId}
                  onChange={(e) => setPhoneId(e.target.value)}
                  placeholder="1029662463560881"
                  className="w-full rounded-xl bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3 py-2 text-[16px] md:text-[12.5px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[var(--fg-editorial-muted)]">
                System User Permanent Access Token
              </label>
              <input
                type={showSecrets ? 'text' : 'password'}
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                placeholder={integration?.hasAccessToken ? 'Saved (enter to replace)' : 'EAAG...'}
                className="w-full rounded-xl bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3 py-2 text-[16px] md:text-[12.5px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[var(--fg-editorial-muted)]">
                Meta App Secret (HMAC-SHA256)
              </label>
              <input
                type={showSecrets ? 'text' : 'password'}
                value={appSecret}
                onChange={(e) => setAppSecret(e.target.value)}
                placeholder={
                  integration?.hasAppSecret ? 'Saved (enter to replace)' : '32-char Meta App Secret'
                }
                className="w-full rounded-xl bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3 py-2 text-[16px] md:text-[12.5px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
              />
            </div>
          </div>

          {(error || liveBridge?.error) && (
            <div className="rounded-xl bg-[var(--badge-err-bg)] border border-[var(--badge-err-border)] px-3.5 py-2.5 text-[12px] text-[var(--badge-err-body)] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--badge-err-dot)] shrink-0" />
              <span>{error || liveBridge?.error}</span>
            </div>
          )}

          <div className="pt-2 border-t border-[var(--edge-row-div)] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchToGuided();
              }}
              className="text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] underline underline-offset-2 cursor-pointer"
            >
              Need a step-by-step guide?
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-full text-[12.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || Boolean(liveBridge?.saving)}
                className="px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {saving || liveBridge?.saving ? 'Connecting...' : 'Save & connect'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
