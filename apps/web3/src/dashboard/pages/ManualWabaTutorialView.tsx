import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  RefreshCw,
} from 'lucide-react';
import type { GatewayIntegrationSummary, GatewayLiveBridge } from './gatewayTypes';

interface ManualWabaTutorialViewProps {
  onExit: () => void;
  onComplete: () => void;
  isLive: boolean;
  liveBridge?: GatewayLiveBridge;
  integration: GatewayIntegrationSummary | null;
  callbackUrl: string;
  botConfigured: boolean;
}

type TutorialStep = 1 | 2 | 3 | 4 | 5;

export const ManualWabaTutorialView: React.FC<ManualWabaTutorialViewProps> = ({
  onExit,
  onComplete,
  isLive,
  liveBridge,
  integration,
  callbackUrl,
  botConfigured,
}) => {
  const [step, setStep] = useState<TutorialStep>(1);
  const [phoneId, setPhoneId] = useState(integration?.phoneNumberId ?? '');
  const [wabaId, setWabaId] = useState(integration?.businessAccountId ?? '');
  const [accessToken, setAccessToken] = useState('');
  const [appSecret, setAppSecret] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
  const [showSecrets, setShowSecrets] = useState(false);
  const [step3ImageIdx, setStep3ImageIdx] = useState<0 | 1>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const handleCopy = (value: string, key: string) => {
    if (!value) return;
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const saveCredentialsAndAdvance = async (nextStep: TutorialStep) => {
    if (!isLive || !liveBridge) {
      setStep(nextStep);
      return;
    }
    const cleanWaba = wabaId.trim();
    const cleanPhone = phoneId.trim();
    if (!cleanWaba || !cleanPhone) {
      setError('Phone Number ID and WhatsApp Business Account ID are required.');
      return;
    }
    setError(null);
    setVerifying(true);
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
      setStep(nextStep);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save WABA credentials.');
    } finally {
      setVerifying(false);
    }
  };

  const handleRetryVerify = async () => {
    if (!isLive || !liveBridge) return;
    setError(null);
    setVerifying(true);
    try {
      await liveBridge.onRefreshLifecycle();
    } finally {
      setVerifying(false);
    }
  };

  const credsVerified = isLive
    ? Boolean(integration?.hasAccessToken && integration?.hasAppSecret)
    : true;
  const phoneVerified = isLive ? integration?.phoneVerificationStatus === 'verified' : true;
  const webhookVerified = isLive
    ? integration?.webhookStatus === 'verified' || integration?.webhookStatus === 'receiving'
    : true;

  const renderCheckRow = (label: string, ok: boolean, pendingLabel = 'Pending') => (
    <div className="py-2.5 px-3.5 flex items-center justify-between gap-3 text-[12.5px]">
      <span className="text-[var(--fg-secondary)]">{label}</span>
      {ok ? (
        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--badge-ok-fg)]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
          Verified
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--badge-warn-fg)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--badge-warn-dot)]" />
          {pendingLabel}
        </span>
      )}
    </div>
  );

  return (
    <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin px-4 sm:px-8 py-6 md:py-10">
      <div className="mx-auto max-w-[820px] flex flex-col gap-5 pb-20 md:pb-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-medium text-[var(--fg-primary)]">
              Connect WhatsApp manually
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--fg-muted)]">
              Follow these steps to prepare your Meta account and connect your number.
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer shrink-0"
          >
            Exit setup
          </button>
        </div>

        <div className="rounded-2xl border border-[var(--edge-sheet)] bg-[var(--app-stage)] p-5 md:p-7 space-y-6">
          {/* 5-segment progress bar */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11.5px] font-mono text-[var(--fg-subtle)]">
              Step {step} of 5
            </span>
            <div className="flex items-center gap-1.5" aria-label={`Step ${step} of 5`}>
              {([1, 2, 3, 4, 5] as const).map((s) => (
                <span
                  key={s}
                  className={`h-1.5 w-7 rounded-full transition-colors ${
                    s <= step ? 'bg-[var(--action-primary-bg)]' : 'bg-[var(--edge-card)]'
                  }`}
                />
              ))}
            </div>
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[15px] font-medium text-[var(--fg-primary)]">
                  Create or select a Meta app
                </h3>
                <p className="text-[12.5px] text-[var(--fg-muted)] mt-0.5">
                  Your WhatsApp number must belong to a Business Meta app with WhatsApp enabled.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-6 space-y-3">
                  <ol className="space-y-2 text-[13px] text-[var(--fg-secondary)] list-decimal pl-5 leading-relaxed">
                    <li>
                      Open Meta for Developers and click <strong>Create App</strong> (or select an
                      existing Business app).
                    </li>
                    <li>
                      Choose <strong>Other → Business</strong> and link your Business Portfolio.
                    </li>
                    <li>
                      Under <strong>Add use cases</strong>, select{' '}
                      <strong>Connect with customers through WhatsApp</strong>.
                    </li>
                  </ol>
                  <a
                    href="https://developers.facebook.com/apps"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--fg-primary)] hover:underline"
                  >
                    <span>Open Meta Apps</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="md:col-span-6 rounded-xl border border-[var(--edge-card-alt)] bg-[var(--app-bot-input-bg)] overflow-hidden">
                  <img
                    src="/assets/wa-guide/step-1-use-cases.png"
                    alt="Meta Add use cases - Connect with customers through WhatsApp"
                    className="w-full h-auto object-cover"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[15px] font-medium text-[var(--fg-primary)]">
                  Add your phone number and get its IDs
                </h3>
                <p className="text-[12.5px] text-[var(--fg-muted)] mt-0.5">
                  Copy the two identifiers shown under <strong>WhatsApp → API Setup</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-6 space-y-3">
                  <ol className="space-y-2 text-[13px] text-[var(--fg-secondary)] list-decimal pl-5 leading-relaxed">
                    <li>Open your Meta app → <strong>WhatsApp → API Setup</strong>.</li>
                    <li>Select or add your production phone number and verify via OTP.</li>
                    <li>Copy the <strong>Phone Number ID</strong> and <strong>WABA ID</strong>.</li>
                  </ol>
                  <a
                    href="https://developers.facebook.com/apps"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--fg-primary)] hover:underline"
                  >
                    <span>Open Meta Apps</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="md:col-span-6 rounded-xl border border-[var(--edge-card-alt)] bg-[var(--app-bot-input-bg)] overflow-hidden">
                  <img
                    src="/assets/wa-guide/step-2-api-setup.png"
                    alt="Meta API Setup - Phone Number ID and WABA ID"
                    className="w-full h-auto object-cover"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1.5">
                  <label className="text-[12px] text-[var(--fg-editorial-muted)]">
                    Phone Number ID
                  </label>
                  <input
                    type="text"
                    value={phoneId}
                    onChange={(e) => setPhoneId(e.target.value)}
                    placeholder="1029662463560881"
                    className="w-full rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3.5 py-2.5 text-[16px] md:text-[13px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[12px] text-[var(--fg-editorial-muted)]">
                    WhatsApp Business Account ID
                  </label>
                  <input
                    type="text"
                    value={wabaId}
                    onChange={(e) => setWabaId(e.target.value)}
                    placeholder="2215594839179646"
                    className="w-full rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3.5 py-2.5 text-[16px] md:text-[13px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[15px] font-medium text-[var(--fg-primary)]">
                    Generate a permanent access token
                  </h3>
                  <p className="text-[12.5px] text-[var(--fg-muted)] mt-0.5">
                    Create a Meta system user with access to your app and WABA.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSecrets((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer shrink-0"
                >
                  {showSecrets ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showSecrets ? 'Hide' : 'Show'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-6 space-y-3">
                  <ol className="space-y-2 text-[13px] text-[var(--fg-secondary)] list-decimal pl-5 leading-relaxed">
                    <li>Open Meta Business Settings → <strong>Users → System Users</strong>.</li>
                    <li>Assign your Meta App &amp; WABA with <strong>Full Control</strong>.</li>
                    <li>
                      Generate a token set to <strong>Never</strong> expire with{' '}
                      <code className="font-mono text-[11.5px]">whatsapp_business_management</code>{' '}
                      &amp;{' '}
                      <code className="font-mono text-[11.5px]">whatsapp_business_messaging</code>.
                    </li>
                    <li>
                      Copy your <strong>App Secret</strong> from Meta App →{' '}
                      <strong>App Settings → Basic</strong>.
                    </li>
                  </ol>
                  <a
                    href="https://business.facebook.com/settings/system-users"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--fg-primary)] hover:underline"
                  >
                    <span>Open Meta Business Settings</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="md:col-span-6 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setStep3ImageIdx(0)}
                      className={`px-2 py-1 rounded-md border cursor-pointer transition-colors ${
                        step3ImageIdx === 0
                          ? 'bg-[var(--app-card)] border-[var(--edge-strong)] text-[var(--fg-primary)]'
                          : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                      }`}
                    >
                      1. System users
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep3ImageIdx(1)}
                      className={`px-2 py-1 rounded-md border cursor-pointer transition-colors ${
                        step3ImageIdx === 1
                          ? 'bg-[var(--app-card)] border-[var(--edge-strong)] text-[var(--fg-primary)]'
                          : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                      }`}
                    >
                      2. Permissions
                    </button>
                  </div>
                  <div className="rounded-xl border border-[var(--edge-card-alt)] bg-[var(--app-bot-input-bg)] overflow-hidden">
                    <img
                      src={
                        step3ImageIdx === 0
                          ? '/assets/wa-guide/step-3-system-users.png'
                          : '/assets/wa-guide/step-3-permissions.png'
                      }
                      alt={
                        step3ImageIdx === 0
                          ? 'Meta Business Settings - System users'
                          : 'Meta Generate token - Assign permissions'
                      }
                      className="w-full h-auto object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <label className="text-[12px] text-[var(--fg-editorial-muted)]">
                    Permanent access token
                  </label>
                  <input
                    type={showSecrets ? 'text' : 'password'}
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                    placeholder={
                      integration?.hasAccessToken ? 'Saved (enter to replace)' : 'EAAG...'
                    }
                    className="w-full rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3.5 py-2.5 text-[16px] md:text-[13px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                  />
                  <p className="text-[11px] text-[var(--badge-warn-fg)] flex items-center gap-1.5">
                    <AlertTriangle className="w-3 h-3 text-[var(--badge-warn-dot)] shrink-0" />
                    <span>Meta shows the token only once. Save a copy securely.</span>
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] text-[var(--fg-editorial-muted)]">
                    Meta App Secret (HMAC-SHA256)
                  </label>
                  <input
                    type={showSecrets ? 'text' : 'password'}
                    value={appSecret}
                    onChange={(e) => setAppSecret(e.target.value)}
                    placeholder={
                      integration?.hasAppSecret
                        ? 'Saved (enter to replace)'
                        : '32-char Meta App Secret'
                    }
                    className="w-full rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3.5 py-2.5 text-[16px] md:text-[13px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[15px] font-medium text-[var(--fg-primary)]">
                  Configure Meta webhook
                </h3>
                <p className="text-[12.5px] text-[var(--fg-muted)] mt-0.5">
                  Paste these into Meta App → <strong>WhatsApp → Configuration</strong>, click{' '}
                  <strong>Verify and Save</strong>, and subscribe to{' '}
                  <code className="font-mono text-[11.5px]">messages</code>.
                </p>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-[12px] text-[var(--fg-editorial-muted)]">
                    Callback URL
                  </label>
                  <div className="flex items-center gap-2 rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] px-3.5 py-2.5">
                    <span className="flex-1 font-mono text-[12.5px] text-[var(--fg-primary)] truncate select-text">
                      {callbackUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(callbackUrl, 'tut-url')}
                      className="inline-flex items-center gap-1 text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer shrink-0"
                    >
                      {copiedKey === 'tut-url' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] text-[var(--fg-editorial-muted)]">
                    Verify Token
                  </label>
                  <div className="flex items-center gap-2 rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] focus-within:border-[var(--edge-strong)] px-3.5 py-2">
                    <input
                      type="text"
                      value={verifyToken}
                      onChange={(e) => setVerifyToken(e.target.value)}
                      placeholder={
                        integration?.hasVerifyToken
                          ? 'Configured (enter to rotate)'
                          : 'Enter or generate verify token'
                      }
                      className="flex-1 min-w-0 bg-transparent font-mono text-[16px] md:text-[13px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setVerifyToken(
                          `wabrix_verify_${Math.random().toString(36).slice(2, 10)}`,
                        )
                      }
                      className="text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] px-2 py-0.5 rounded border border-[var(--edge-sheet)] cursor-pointer shrink-0"
                    >
                      Generate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (verifyToken) handleCopy(verifyToken, 'tut-token');
                      }}
                      className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer shrink-0 p-1"
                    >
                      {copiedKey === 'tut-token' ? (
                        <Check className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[15px] font-medium text-[var(--fg-primary)]">
                  Verify your connection
                </h3>
                <p className="text-[12.5px] text-[var(--fg-muted)] mt-0.5">
                  Checking your Cloud API credentials, phone verification, and webhook status.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--edge-card-alt)] bg-[var(--app-sheet)] divide-y divide-[var(--edge-row-div-alt)]">
                {renderCheckRow('Credentials & App Secret', credsVerified)}
                {renderCheckRow('Phone number access', phoneVerified)}
                {renderCheckRow('Webhook callback', webhookVerified)}
                {renderCheckRow('AI Bot profile linked', botConfigured, 'Optional')}
              </div>

              {credsVerified && phoneVerified && webhookVerified ? (
                <div className="rounded-xl bg-[var(--badge-ok-bg)] border border-[var(--badge-ok-border)] px-3.5 py-2.5 text-[12px] text-[var(--badge-ok-fg)]">
                  Your WhatsApp number is connected and ready.
                </div>
              ) : (
                <div className="rounded-xl bg-[var(--badge-warn-bg)] border border-[var(--badge-warn-border)] px-3.5 py-2.5 text-[12px] text-[var(--fg-secondary)]">
                  Make sure you clicked <strong>Verify and Save</strong> in Meta App → WhatsApp →
                  Configuration, then click <strong>Retry verification</strong>.
                </div>
              )}
            </div>
          )}

          {(error || liveBridge?.error) && (
            <div className="rounded-xl bg-[var(--badge-err-bg)] border border-[var(--badge-err-border)] px-3.5 py-2.5 text-[12px] text-[var(--badge-err-body)] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--badge-err-dot)] shrink-0" />
              <span>{error || liveBridge?.error}</span>
            </div>
          )}

          {/* Footer */}
          <div className="pt-4 border-t border-[var(--edge-row-div)] flex items-center justify-between gap-3">
            {step === 1 ? (
              <button
                type="button"
                onClick={onExit}
                className="px-3.5 py-1.5 rounded-lg border border-[var(--edge-card)] text-[12.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
              >
                Cancel
              </button>
            ) : step === 5 ? (
              <button
                type="button"
                onClick={handleRetryVerify}
                disabled={verifying || Boolean(liveBridge?.syncing)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[var(--edge-card)] text-[12.5px] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${verifying || liveBridge?.syncing ? 'animate-spin' : ''}`}
                />
                <span>Retry verification</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as TutorialStep) : 1))}
                className="px-3.5 py-1.5 rounded-lg border border-[var(--edge-card)] text-[12.5px] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] cursor-pointer"
              >
                Back
              </button>
            )}

            {step === 1 && (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:opacity-90 cursor-pointer"
              >
                My Meta app is ready →
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                onClick={() => {
                  if (!phoneId.trim() || !wabaId.trim()) {
                    setError('Phone Number ID and WhatsApp Business Account ID are required.');
                    return;
                  }
                  setError(null);
                  setStep(3);
                }}
                className="px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:opacity-90 cursor-pointer"
              >
                Next →
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={() => {
                  if (!accessToken.trim() && !integration?.hasAccessToken) {
                    setError('Permanent access token is required.');
                    return;
                  }
                  if (!appSecret.trim() && !integration?.hasAppSecret) {
                    setError('Meta App Secret is required.');
                    return;
                  }
                  setError(null);
                  setStep(4);
                }}
                className="px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:opacity-90 cursor-pointer"
              >
                Next →
              </button>
            )}

            {step === 4 && (
              <button
                type="button"
                disabled={verifying || Boolean(liveBridge?.saving)}
                onClick={() => {
                  if (!verifyToken.trim() && !integration?.hasVerifyToken) {
                    setError('Enter or generate a Verify Token before continuing.');
                    return;
                  }
                  void saveCredentialsAndAdvance(5);
                }}
                className="px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {verifying || liveBridge?.saving ? 'Verifying...' : 'Save & verify →'}
              </button>
            )}

            {step === 5 && (
              <button
                type="button"
                onClick={onComplete}
                className="px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:opacity-90 cursor-pointer"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
