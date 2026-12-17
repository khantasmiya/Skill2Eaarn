import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { WorkspaceSettings } from '../types/app';
import type { AuthMode } from '../services/authService';
import { validateEmail } from '../utils/workspaceLogic';

export type CloudSyncStatus = 'local' | 'loading' | 'ready' | 'saving' | 'error';

interface SettingsPageProps {
  settings: WorkspaceSettings;
  onSaveSettings: (next: WorkspaceSettings) => void;
  onResetDemoData: () => void;
  authUser: User | null;
  authReady: boolean;
  isLoggingOut: boolean;
  onOpenAuth: (mode: AuthMode) => void;
  onLogout: () => void;
  cloudSyncStatus?: CloudSyncStatus;
  cloudSyncError?: string;
  onRetryCloudSync?: () => void;
}

type SettingsTab = 'account' | 'payouts' | 'notifications' | 'workspace';

export function SettingsPage({
  settings,
  onSaveSettings,
  onResetDemoData,
  authUser,
  authReady,
  isLoggingOut,
  onOpenAuth,
  onLogout,
  cloudSyncStatus = 'local',
  cloudSyncError = '',
  onRetryCloudSync,
}: SettingsPageProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('account');
  const [draft, setDraft] = useState<WorkspaceSettings>(settings);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setDraft(settings);
    setErrorMsg('');
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.fullName.trim()) {
      setErrorMsg('Display name cannot be empty.');
      return;
    }
    if (!validateEmail(draft.email)) {
      setErrorMsg('Please enter a valid account email address.');
      return;
    }
    if (!draft.payoutDestination.trim()) {
      setErrorMsg('Demo payout destination label cannot be empty.');
      return;
    }
    if (draft.autoWithdrawThreshold < 500) {
      setErrorMsg('Sample threshold must be at least ₹500.');
      return;
    }

    setErrorMsg('');
    onSaveSettings(draft);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div
        className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#111115] border border-zinc-800/80 overflow-x-auto max-w-full"
        role="tablist"
        aria-label="Settings sections"
      >
        {[
          { id: 'account', label: 'Account' },
          { id: 'payouts', label: 'Payout Preferences (Demo)' },
          { id: 'notifications', label: 'Notifications' },
          { id: 'workspace', label: 'Workspace' },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id as SettingsTab)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-violet-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-zinc-800/80 bg-[#111115] p-6 sm:p-8 max-w-3xl space-y-6"
      >
        {activeTab === 'account' && (
          <div className="space-y-5">
            <div className="p-4 rounded-lg bg-[#09090B] border border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-sm font-semibold text-zinc-100">
                  Firebase Account Session
                </h2>
                {!authReady ? (
                  <p className="text-xs text-zinc-400">
                    Checking authentication status...
                  </p>
                ) : authUser ? (
                  <>
                    <p className="text-xs text-emerald-400">
                      Signed in as {authUser.email}
                      {authUser.displayName ? ` (${authUser.displayName})` : ''}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {cloudSyncStatus === 'loading' &&
                        'Loading your Firestore cloud workspace...'}
                      {cloudSyncStatus === 'saving' &&
                        'Syncing workspace changes to Firestore...'}
                      {cloudSyncStatus === 'ready' &&
                        'Workspace synced to Cloud Firestore (users/{uid}/workspace/state).'}
                      {cloudSyncStatus === 'error' &&
                        (cloudSyncError || 'Cloud workspace sync failed.')}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-zinc-400">
                    Currently in signed-out demo mode (stored in browser localStorage).
                    Sign in or create an account to sync your workspace to Firestore.
                  </p>
                )}
              </div>
              {authReady && (
                <div className="flex items-center gap-2 shrink-0">
                  {authUser ? (
                    <>
                      {cloudSyncStatus === 'error' && onRetryCloudSync && (
                        <button
                          type="button"
                          onClick={onRetryCloudSync}
                          className="px-3 py-2 rounded-lg border border-rose-500/40 text-xs font-medium text-rose-300 hover:bg-rose-500/10 transition-colors"
                        >
                          Retry Sync
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isLoggingOut}
                        onClick={onLogout}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-700 hover:border-zinc-600 text-xs font-medium text-zinc-200 hover:text-white transition-colors disabled:opacity-60"
                      >
                        {isLoggingOut && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        )}
                        <span>{isLoggingOut ? 'Logging out...' : 'Log Out'}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenAuth('login')}
                        className="px-3.5 py-2 rounded-lg border border-zinc-700 hover:border-zinc-600 text-xs font-medium text-zinc-200 hover:text-white transition-colors"
                      >
                        Log In
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenAuth('signup')}
                        className="px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white transition-colors"
                      >
                        Sign Up
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            <div>
              <h2 className="font-display text-base font-semibold text-zinc-100">
                Account Identity (Local Demo)
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Stored locally in browser state for workspace preview.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="set-name"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="set-name"
                  type="text"
                  value={draft.fullName}
                  onChange={(e) =>
                    setDraft({ ...draft, fullName: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label
                  htmlFor="set-email"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Primary Email
                </label>
                <input
                  id="set-email"
                  type="email"
                  value={draft.email}
                  onChange={(e) =>
                    setDraft({ ...draft, email: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="set-tz"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Preferred Timezone
              </label>
              <select
                id="set-tz"
                value={draft.timezone}
                onChange={(e) =>
                  setDraft({ ...draft, timezone: e.target.value })
                }
                className="w-full sm:w-80 px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
              >
                <option value="Asia/Kolkata (IST, UTC+5:30)">
                  Asia/Kolkata (IST, UTC+5:30)
                </option>
                <option value="Europe/London (UTC+0)">
                  Europe/London (UTC+0)
                </option>
                <option value="America/New_York (UTC-5)">
                  America/New_York (UTC-5)
                </option>
                <option value="America/Los_Angeles (UTC-8)">
                  America/Los_Angeles (UTC-8)
                </option>
              </select>
            </div>
          </div>
        )}

        {activeTab === 'payouts' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-100">
                Payout Preferences (Fictional Demo Only)
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Sample UI preferences stored locally. No live UPI, bank
                transfers, escrow, or real payouts are connected.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="set-rail"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Sample Payout Method
                </label>
                <select
                  id="set-rail"
                  value={draft.payoutMethod}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      payoutMethod: e.target
                        .value as WorkspaceSettings['payoutMethod'],
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                >
                  <option value="UPI (Demo)">UPI (Demo)</option>
                  <option value="NEFT / IMPS Bank Transfer (Demo)">
                    NEFT / IMPS Bank Transfer (Demo)
                  </option>
                  <option value="Domestic Rail (Demo)">
                    Domestic Rail (Demo)
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="set-threshold"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Sample Threshold (INR ₹)
                </label>
                <input
                  id="set-threshold"
                  type="number"
                  min={500}
                  step={500}
                  value={draft.autoWithdrawThreshold}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      autoWithdrawThreshold: Number(e.target.value) || 500,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm font-mono tabular-nums text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="set-dest"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Sample Destination Label
              </label>
              <input
                id="set-dest"
                type="text"
                value={draft.payoutDestination}
                onChange={(e) =>
                  setDraft({ ...draft, payoutDestination: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-100">
                Notification Preferences (Local Demo)
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Control local preview toggles for briefings and milestones.
              </p>
            </div>

            {[
              {
                key: 'notifyNewMatches' as const,
                title: 'New SmartMatch alert preference (Demo)',
                desc: 'Local UI toggle for high-similarity demo opportunity alerts.',
              },
              {
                key: 'notifyMilestoneUpdates' as const,
                title: 'Milestone status preference (Demo)',
                desc: 'Local UI toggle for sample milestone state changes.',
              },
              {
                key: 'notifyWeeklyDigest' as const,
                title: 'Weekly studio summary preference (Demo)',
                desc: 'Local UI toggle for sample learning track digests.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-start justify-between gap-4 p-4 rounded-lg bg-[#09090B] border border-zinc-800/80 cursor-pointer"
              >
                <div>
                  <div className="text-sm font-medium text-zinc-100">
                    {item.title}
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    {item.desc}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft[item.key]}
                  onChange={(e) =>
                    setDraft({ ...draft, [item.key]: e.target.checked })
                  }
                  className="mt-1 w-4 h-4 accent-violet-600 rounded"
                />
              </label>
            ))}
          </div>
        )}

        {activeTab === 'workspace' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-100">
                Workspace Display &amp; Data
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Adjust table density, public directory visibility, or restore
                initial fictional demo records.
              </p>
            </div>

            <label className="flex items-start justify-between gap-4 p-4 rounded-lg bg-[#09090B] border border-zinc-800/80 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-zinc-100">
                  Compact data tables
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  Use denser vertical row padding in Dashboard milestone tables.
                </div>
              </div>
              <input
                type="checkbox"
                checked={draft.compactTables}
                onChange={(e) =>
                  setDraft({ ...draft, compactTables: e.target.checked })
                }
                className="mt-1 w-4 h-4 accent-violet-600 rounded"
              />
            </label>

            <label className="flex items-start justify-between gap-4 p-4 rounded-lg bg-[#09090B] border border-zinc-800/80 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-zinc-100">
                  Public contributor directory visibility
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  Toggle sample public visibility state in local workspace
                  settings.
                </div>
              </div>
              <input
                type="checkbox"
                checked={draft.publicProfileVisible}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    publicProfileVisible: e.target.checked,
                  })
                }
                className="mt-1 w-4 h-4 accent-violet-600 rounded"
              />
            </label>

            <div className="pt-4 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-zinc-100">
                  Restore Demo Workspace
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  Resets saved items, completed studio lessons, and profile
                  edits back to defaults.
                </div>
              </div>
              <button
                type="button"
                onClick={onResetDemoData}
                className="px-3.5 py-2 rounded-lg border border-zinc-700 hover:border-rose-500/50 text-xs font-medium text-zinc-200 hover:text-rose-300 transition-colors"
              >
                Reset Demo Data
              </button>
            </div>
          </div>
        )}

        {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}

        {savedBanner && (
          <div className="px-3.5 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            {authUser
              ? 'Preferences saved and syncing to Cloud Firestore.'
              : 'Settings saved locally.'}
          </div>
        )}

        <div className="pt-4 border-t border-zinc-800/80 flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
          >
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
}
