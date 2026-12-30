import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Unlink,
  X,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLeagueId: string | null;
  currentLeagueName: string;
  isLive: boolean;
  isCloudSynced: boolean;
  lastSyncedAt: string | null;
  userEmail: string | null;
  isCommissioner: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveLeagueId: (leagueId: string) => Promise<void>;
  onDisconnect: () => Promise<void>;
}

export function SettingsModal({
  isOpen,
  onClose,
  currentLeagueId,
  currentLeagueName,
  isLive,
  isCloudSynced,
  lastSyncedAt,
  userEmail,
  isCommissioner,
  onSignIn,
  onSignOut,
  onSaveLeagueId,
  onDisconnect,
}: SettingsModalProps) {
  const [inputValue, setInputValue] = useState(currentLeagueId ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyShareLink = async () => {
    if (!currentLeagueId) return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('league', currentLeagueId);
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  useEffect(() => {
    if (isOpen) {
      setInputValue(currentLeagueId ?? '');
      setError(null);
    }
  }, [isOpen, currentLeagueId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAuthAction = async (fn: () => Promise<void>) => {
    setAuthLoading(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
      setError(
        message.includes('popup-closed-by-user')
          ? 'Sign-in popup was closed before finishing.'
          : message
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = inputValue.trim();
    if (!cleaned) {
      setError('Enter a numeric Sleeper League ID to connect live data.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSaveLeagueId(cleaned);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load that Sleeper League ID. Please verify and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sleeper-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-[#0D261B] border border-white/10 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h2
              id="sleeper-settings-title"
              className="font-display text-2xl font-bold tracking-tight text-white"
            >
              Admin &amp; League Settings
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Sign in as Commissioner or Admin to manage rule changes, ballots, history, and Sleeper sync.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {/* Commissioner Cloud Sync Status */}
          <div className="rounded-lg bg-[#06150E] border border-white/[0.08] p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <ShieldCheck
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  isCommissioner ? 'text-[#34D399]' : 'text-[#94A3B8]'
                }`}
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {isCommissioner
                    ? `Admin Signed In (${userEmail})`
                    : userEmail
                      ? `Signed in (${userEmail})`
                      : 'Commissioner & Admin Login'}
                </p>
                <p className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">
                  {isCommissioner
                    ? 'You can manage offseason rule changes, ballot votes, history records, ZCN columns, and Sleeper settings for everyone.'
                    : userEmail
                      ? 'This account can submit proposals and vote, but does not have Commissioner/Admin edit access.'
                      : 'Sign in with an authorized Commissioner or League Admin Google account to unlock rule-change and league controls.'}
                </p>
              </div>
            </div>

            {userEmail ? (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => handleAuthAction(onSignOut)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => handleAuthAction(onSignIn)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#06150E] bg-[#EBC96E] hover:bg-[#D4A843] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" />
                {authLoading ? 'Signing in...' : 'Sign in with Google'}
              </button>
            )}
          </div>

          {isLive && currentLeagueId && (
            <div className="space-y-3 p-3.5 rounded-lg bg-[#10B981]/10 border border-[#10B981]/25">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#ECF3EE] truncate">
                      {currentLeagueName}
                    </p>
                    <p className="text-xs text-[#94A3B8] mt-0.5 font-mono tabular-nums">
                      ID {currentLeagueId}
                      {isCloudSynced ? ' · Cloud Saved' : ' · Local'}
                      {lastSyncedAt && (
                        <>
                          {' · '}
                          Synced{' '}
                          {new Date(lastSyncedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void onDisconnect().then(() => onClose());
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#F87171] hover:bg-[#F87171]/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  Disconnect
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#10B981]/20">
                <span className="text-[11px] text-[#CBD5E1]">
                  URL synced:{' '}
                  <span className="font-mono text-[#34D399]">?league={currentLeagueId}</span>
                </span>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-white bg-white/10 hover:bg-white/15 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#34D399]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Link
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="sleeper-league-id-input"
              className="block text-sm font-medium text-[#ECF3EE] mb-2"
            >
              Sleeper League ID
            </label>
            <input
              id="sleeper-league-id-input"
              type="text"
              inputMode="numeric"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. 104829384729182720"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#06150E] border border-white/12 text-white font-mono text-sm placeholder:text-[#64748B] focus:outline-none focus:border-[#D4A843] focus:ring-1 focus:ring-[#D4A843] transition-colors"
              autoFocus
            />
            <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
              Find this numeric ID at the end of your Sleeper league URL:
              <span className="block font-mono text-[#CBD5E1] mt-1">
                sleeper.com/leagues/<span className="text-[#EBC96E]">YOUR_LEAGUE_ID</span>
              </span>
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/25 text-xs text-[#FCA5A5]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#F87171]" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-[#06150E] bg-[#D4A843] hover:bg-[#EBC96E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              {submitting
                ? 'Saving...'
                : isCommissioner
                  ? 'Save for Everyone'
                  : 'Save & Load League'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
