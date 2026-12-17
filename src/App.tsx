import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import {
  SEED_LEARNING_TRACKS,
  SEED_OPPORTUNITIES,
} from './data/seedData';
import {
  PageId,
  PortfolioItem,
  UserProfile,
  WorkspaceSettings,
} from './types/app';
import { toggleSavedId } from './utils/workspaceLogic';
import { AppShell } from './components/AppShell';
import { AuthDrawer } from './components/AuthDrawer';
import {
  logoutUser,
  mapFirebaseAuthError,
  subscribeToAuthChanges,
  type AuthMode,
} from './services/authService';
import {
  clearLocalWorkspace,
  createDefaultWorkspaceState,
  loadLocalWorkspace,
  loadOrCreateCloudWorkspace,
  mapWorkspaceStoreError,
  saveCloudWorkspace,
  saveLocalWorkspace,
  type PersistedWorkspaceState,
} from './services/workspaceStore';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import {
  DiscoverPage,
  type SmartMatchSessionState,
} from './pages/DiscoverPage';
import { StudioPage } from './pages/StudioPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ProfilePage } from './pages/ProfilePage';
import { SavedPage } from './pages/SavedPage';
import { SettingsPage, type CloudSyncStatus } from './pages/SettingsPage';

const VALID_PAGES: PageId[] = [
  'landing',
  'dashboard',
  'discover',
  'studio',
  'portfolio',
  'profile',
  'saved',
  'settings',
];

function resolveInitialPage(): PageId {
  if (typeof window === 'undefined') return 'landing';
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    return 'dashboard';
  }
  const pageParam = params.get('page') as PageId | null;
  if (pageParam && VALID_PAGES.includes(pageParam)) {
    return pageParam;
  }
  return 'landing';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>(resolveInitialPage);
  const [workspace, setWorkspace] = useState<PersistedWorkspaceState>(() =>
    createDefaultWorkspaceState()
  );
  const workspaceRef = useRef<PersistedWorkspaceState>(workspace);
  const [isAddPortfolioOpen, setIsAddPortfolioOpen] = useState(false);
  const [smartMatchState, setSmartMatchState] =
    useState<SmartMatchSessionState>({
      queryText: '',
      scores: {},
      ranks: {},
      meta: null,
    });

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [syncError, setSyncError] = useState('');
  const [authDrawerOpen, setAuthDrawerOpen] = useState(false);
  const [authDrawerMode, setAuthDrawerMode] = useState<AuthMode>('login');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [authError, setAuthError] = useState('');

  const activeUidRef = useRef<string | null>(null);
  const loadedUidRef = useRef<string | null>(null);
  const authReadyRef = useRef<boolean>(false);
  const loadSeqRef = useRef<number>(0);
  const writeSeqRef = useRef<number>(0);
  const noteDebounceTimerRef = useRef<number | null>(null);
  const pendingCloudStateRef = useRef<PersistedWorkspaceState | null>(null);
  const pendingDebouncedWriteRef = useRef<{
    uid: string;
    state: PersistedWorkspaceState;
  } | null>(null);

  const clearPendingNoteTimer = useCallback(() => {
    if (noteDebounceTimerRef.current !== null) {
      window.clearTimeout(noteDebounceTimerRef.current);
      noteDebounceTimerRef.current = null;
    }
    pendingDebouncedWriteRef.current = null;
  }, []);

  const persistToCloud = useCallback(
    async (uid: string, nextState: PersistedWorkspaceState) => {
      const seq = ++writeSeqRef.current;
      pendingCloudStateRef.current = nextState;
      setSyncStatus('saving');
      setSyncError('');
      try {
        await saveCloudWorkspace(uid, nextState);
        if (activeUidRef.current !== uid) return;
        if (writeSeqRef.current === seq) {
          pendingCloudStateRef.current = null;
          setSyncStatus('ready');
        }
      } catch (err) {
        if (activeUidRef.current !== uid) return;
        pendingCloudStateRef.current = nextState;
        setSyncStatus('error');
        setSyncError(mapWorkspaceStoreError(err));
      }
    },
    []
  );

  const syncCloudWorkspaceForUser = useCallback(async (uid: string) => {
    const seq = ++loadSeqRef.current;
    setSyncStatus('loading');
    setSyncError('');
    try {
      const result = await loadOrCreateCloudWorkspace(uid);
      if (loadSeqRef.current !== seq || activeUidRef.current !== uid) {
        return;
      }
      workspaceRef.current = result.state;
      setWorkspace(result.state);
      loadedUidRef.current = uid;
      setLoadedUid(uid);
      pendingCloudStateRef.current = null;
      setSyncStatus('ready');
      setSyncError('');
    } catch (err) {
      if (loadSeqRef.current !== seq || activeUidRef.current !== uid) {
        return;
      }
      loadedUidRef.current = null;
      setLoadedUid(null);
      setSyncStatus('error');
      setSyncError(mapWorkspaceStoreError(err));
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((user) => {
      clearPendingNoteTimer();
      const nextUid = user?.uid ?? null;
      activeUidRef.current = nextUid;
      authReadyRef.current = true;
      setAuthUser(user);
      setAuthReady(true);
      pendingCloudStateRef.current = null;
      setSmartMatchState({
        queryText: '',
        scores: {},
        ranks: {},
        meta: null,
      });

      if (!nextUid) {
        loadSeqRef.current += 1;
        loadedUidRef.current = null;
        setLoadedUid(null);
        const localState = loadLocalWorkspace();
        workspaceRef.current = localState;
        setWorkspace(localState);
        setSyncStatus('local');
        setSyncError('');
        return;
      }

      // Reset React state immediately before loading cloud data so another
      // user's state is never visible or saved into this session.
      const neutralState = createDefaultWorkspaceState();
      workspaceRef.current = neutralState;
      setWorkspace(neutralState);
      loadedUidRef.current = null;
      setLoadedUid(null);
      void syncCloudWorkspaceForUser(nextUid);
    });

    return () => {
      clearPendingNoteTimer();
      unsubscribe();
    };
  }, [clearPendingNoteTimer, syncCloudWorkspaceForUser]);

  const commitWorkspaceUpdate = useCallback(
    (
      updater: (prev: PersistedWorkspaceState) => PersistedWorkspaceState,
      options: { debounceMs?: number } = {}
    ) => {
      const currentUid = activeUidRef.current;
      if (currentUid && loadedUidRef.current !== currentUid) {
        return;
      }

      const next = updater(workspaceRef.current);
      workspaceRef.current = next;
      setWorkspace(next);

      if (!currentUid) {
        if (authReadyRef.current) {
          saveLocalWorkspace(next);
        }
        return;
      }

      const debounceMs = options.debounceMs ?? 0;
      if (debounceMs > 0) {
        if (noteDebounceTimerRef.current !== null) {
          window.clearTimeout(noteDebounceTimerRef.current);
        }
        pendingDebouncedWriteRef.current = { uid: currentUid, state: next };
        pendingCloudStateRef.current = next;
        setSyncStatus('saving');
        setSyncError('');
        noteDebounceTimerRef.current = window.setTimeout(() => {
          noteDebounceTimerRef.current = null;
          pendingDebouncedWriteRef.current = null;
          if (
            activeUidRef.current === currentUid &&
            loadedUidRef.current === currentUid
          ) {
            void persistToCloud(currentUid, next);
          }
        }, debounceMs);
        return;
      }

      clearPendingNoteTimer();
      void persistToCloud(currentUid, next);
    },
    [clearPendingNoteTimer, persistToCloud]
  );

  const handleRetryCloudSync = useCallback(() => {
    const currentUid = activeUidRef.current;
    if (!currentUid) return;
    if (loadedUidRef.current !== currentUid) {
      void syncCloudWorkspaceForUser(currentUid);
      return;
    }
    const stateToSave = pendingCloudStateRef.current ?? workspaceRef.current;
    void persistToCloud(currentUid, stateToSave);
  }, [persistToCloud, syncCloudWorkspaceForUser]);

  const handleOpenAuth = (mode: AuthMode) => {
    setAuthError('');
    setAuthDrawerMode(mode);
    setAuthDrawerOpen(true);
  };

  const handleLogout = async () => {
    setAuthError('');
    setIsLoggingOut(true);
    try {
      const pendingNoteWrite = pendingDebouncedWriteRef.current;
      clearPendingNoteTimer();
      if (pendingNoteWrite && activeUidRef.current === pendingNoteWrite.uid) {
        await saveCloudWorkspace(
          pendingNoteWrite.uid,
          pendingNoteWrite.state
        ).catch(() => {
          // Do not block logout if a final flush fails offline
        });
      }
      await logoutUser();
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleNavigate = (page: PageId) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleToggleSave = (id: string) => {
    commitWorkspaceUpdate((prev) => ({
      ...prev,
      savedIds: toggleSavedId(prev.savedIds, id),
    }));
  };

  const handleApplyOpportunity = (id: string, proposalNote = '') => {
    const trimmedNote = proposalNote.trim();
    const nowIso = new Date().toISOString();
    commitWorkspaceUpdate((prev) => {
      const alreadyApplied = prev.appliedIds.includes(id);
      const nextAppliedIds = alreadyApplied
        ? prev.appliedIds
        : [...prev.appliedIds, id];

      if (!trimmedNote) {
        return {
          ...prev,
          appliedIds: nextAppliedIds,
        };
      }

      const existingProposal = prev.proposals[id];
      return {
        ...prev,
        appliedIds: nextAppliedIds,
        proposals: {
          ...prev.proposals,
          [id]: existingProposal
            ? {
                ...existingProposal,
                note: trimmedNote,
                updatedAt: nowIso,
              }
            : {
                note: trimmedNote,
                submittedAt: nowIso,
              },
        },
      };
    });
  };

  const handleUpdateProposal = (id: string, proposalNote: string) => {
    const trimmedNote = proposalNote.trim();
    if (!trimmedNote) return;
    const nowIso = new Date().toISOString();
    commitWorkspaceUpdate((prev) => {
      const existingProposal = prev.proposals[id];
      return {
        ...prev,
        appliedIds: prev.appliedIds.includes(id)
          ? prev.appliedIds
          : [...prev.appliedIds, id],
        proposals: {
          ...prev.proposals,
          [id]: existingProposal
            ? {
                ...existingProposal,
                note: trimmedNote,
                updatedAt: nowIso,
              }
            : {
                note: trimmedNote,
                submittedAt: nowIso,
              },
        },
      };
    });
  };

  const handleSubmitMilestone = (id: string) => {
    commitWorkspaceUpdate((prev) => ({
      ...prev,
      engagements: prev.engagements.map((item) =>
        item.id === id ? { ...item, status: 'In Review' } : item
      ),
    }));
  };

  const handleToggleLesson = (lessonId: string) => {
    commitWorkspaceUpdate((prev) => ({
      ...prev,
      completedLessonIds: toggleSavedId(prev.completedLessonIds, lessonId),
    }));
  };

  const handleAddPortfolio = (newItem: Omit<PortfolioItem, 'id'>) => {
    const created: PortfolioItem = {
      ...newItem,
      id: `port-${Date.now()}`,
    };
    commitWorkspaceUpdate((prev) => ({
      ...prev,
      portfolio: [created, ...prev.portfolio],
    }));
  };

  const handleUpdateProfile = (nextProfile: UserProfile) => {
    commitWorkspaceUpdate((prev) => ({
      ...prev,
      profile: nextProfile,
      settings: {
        ...prev.settings,
        fullName: nextProfile.name,
      },
    }));
  };

  const handleUpdateNote = (id: string, note: string) => {
    commitWorkspaceUpdate(
      (prev) => ({
        ...prev,
        savedNotes: {
          ...prev.savedNotes,
          [id]: note,
        },
      }),
      { debounceMs: 400 }
    );
  };

  const handleSaveSettings = (nextSettings: WorkspaceSettings) => {
    commitWorkspaceUpdate((prev) => ({
      ...prev,
      settings: nextSettings,
      profile: {
        ...prev.profile,
        name: nextSettings.fullName,
      },
    }));
  };

  const handleResetDemoData = () => {
    const resetState = createDefaultWorkspaceState();
    setSmartMatchState({
      queryText: '',
      scores: {},
      ranks: {},
      meta: null,
    });
    const currentUid = activeUidRef.current;
    if (!currentUid) {
      clearPendingNoteTimer();
      workspaceRef.current = resetState;
      setWorkspace(resetState);
      clearLocalWorkspace();
      return;
    }
    commitWorkspaceUpdate(() => resetState);
  };

  if (currentPage === 'landing') {
    return (
      <>
        <LandingPage
          onNavigate={handleNavigate}
          authUser={authUser}
          authReady={authReady}
          isLoggingOut={isLoggingOut}
          onOpenAuth={handleOpenAuth}
          onLogout={handleLogout}
        />
        <AuthDrawer
          isOpen={authDrawerOpen}
          initialMode={authDrawerMode}
          onClose={() => setAuthDrawerOpen(false)}
        />
      </>
    );
  }

  const pageMeta: Record<
    Exclude<PageId, 'landing'>,
    { title: string; action?: { label: string; onClick: () => void } }
  > = {
    dashboard: {
      title: 'Dashboard',
      action: {
        label: 'Browse Opportunities',
        onClick: () => handleNavigate('discover'),
      },
    },
    discover: {
      title: 'Discover Opportunities',
      action: {
        label: `Saved (${workspace.savedIds.length})`,
        onClick: () => handleNavigate('saved'),
      },
    },
    studio: {
      title: 'Learning Studio',
      action: {
        label: 'View Portfolio',
        onClick: () => handleNavigate('portfolio'),
      },
    },
    portfolio: {
      title: 'Portfolio',
      action: {
        label: 'Add Case Study',
        onClick: () => setIsAddPortfolioOpen(true),
      },
    },
    profile: {
      title: 'My Profile',
      action: {
        label: 'Discover Opportunities',
        onClick: () => handleNavigate('discover'),
      },
    },
    saved: {
      title: 'Saved Opportunities',
      action: {
        label: 'Explore More',
        onClick: () => handleNavigate('discover'),
      },
    },
    settings: {
      title: 'Settings',
    },
  };

  const meta = pageMeta[currentPage];
  const isWorkspaceBlocked =
    !authReady || (authUser !== null && loadedUid !== authUser.uid);

  return (
    <>
      <AppShell
        currentPage={currentPage}
        onNavigate={handleNavigate}
        savedCount={workspace.savedIds.length}
        profile={workspace.profile}
        pageTitle={meta.title}
        primaryAction={isWorkspaceBlocked ? undefined : meta.action}
        authUser={authUser}
        authReady={authReady}
        isLoggingOut={isLoggingOut}
        authError={authError}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
        cloudSyncStatus={syncStatus}
        cloudSyncError={syncError}
        onRetryCloudSync={handleRetryCloudSync}
      >
        {isWorkspaceBlocked ? (
          authUser && syncStatus === 'error' ? (
            <div
              role="alert"
              className="max-w-xl mx-auto mt-10 p-6 rounded-xl border border-rose-500/30 bg-[#111115] space-y-4"
            >
              <h2 className="font-display text-lg font-semibold text-zinc-100">
                Could not load your Cloud Firestore workspace
              </h2>
              <p className="text-sm text-rose-300 leading-relaxed">
                {syncError ||
                  'Cloud workspace synchronization failed. Please retry.'}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleRetryCloudSync}
                  className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
                >
                  Retry Cloud Sync
                </button>
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  className="px-4 py-2 rounded-lg border border-zinc-700 hover:border-zinc-600 text-sm font-medium text-zinc-200 hover:text-white transition-colors disabled:opacity-60"
                >
                  Log Out
                </button>
              </div>
            </div>
          ) : (
            <div className="max-w-md mx-auto mt-12 p-6 rounded-xl border border-zinc-800/80 bg-[#111115] flex items-center gap-3">
              <Loader2
                className="w-5 h-5 animate-spin text-violet-400 shrink-0"
                aria-hidden="true"
              />
              <div>
                <div className="text-sm font-medium text-zinc-100">
                  {!authReady
                    ? 'Checking Firebase session...'
                    : 'Loading your cloud workspace...'}
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Syncing workspace data from Cloud Firestore.
                </p>
              </div>
            </div>
          )
        ) : (
          <>
            {authUser && syncStatus === 'error' && (
              <div
                role="alert"
                className="mb-6 px-4 py-3 rounded-xl border border-rose-500/30 bg-rose-500/10 flex flex-wrap items-center justify-between gap-3"
              >
                <p className="text-xs text-rose-300">
                  {syncError ||
                    'Could not save recent workspace changes to Firestore.'}
                </p>
                <button
                  type="button"
                  onClick={handleRetryCloudSync}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-xs font-medium text-rose-200 transition-colors shrink-0"
                >
                  Retry Sync
                </button>
              </div>
            )}

            {currentPage === 'dashboard' && (
              <DashboardPage
                engagements={workspace.engagements}
                onSubmitMilestone={handleSubmitMilestone}
                opportunities={SEED_OPPORTUNITIES}
                savedIds={workspace.savedIds}
                onToggleSave={handleToggleSave}
                tracks={SEED_LEARNING_TRACKS}
                completedLessonIds={workspace.completedLessonIds}
                onNavigate={handleNavigate}
                compactTables={workspace.settings.compactTables}
              />
            )}

            {currentPage === 'discover' && (
              <DiscoverPage
                opportunities={SEED_OPPORTUNITIES}
                savedIds={workspace.savedIds}
                appliedIds={workspace.appliedIds}
                proposals={workspace.proposals}
                onToggleSave={handleToggleSave}
                onApply={handleApplyOpportunity}
                onUpdateProposal={handleUpdateProposal}
                profile={workspace.profile}
                isCloudSynced={Boolean(authUser)}
                smartMatchState={smartMatchState}
                onSmartMatchStateChange={setSmartMatchState}
              />
            )}

            {currentPage === 'studio' && (
              <StudioPage
                tracks={SEED_LEARNING_TRACKS}
                completedLessonIds={workspace.completedLessonIds}
                onToggleLesson={handleToggleLesson}
                onNavigate={handleNavigate}
              />
            )}

            {currentPage === 'portfolio' && (
              <PortfolioPage
                items={workspace.portfolio}
                onAddItem={handleAddPortfolio}
                isAddModalOpen={isAddPortfolioOpen}
                onOpenAddModal={() => setIsAddPortfolioOpen(true)}
                onCloseAddModal={() => setIsAddPortfolioOpen(false)}
              />
            )}

            {currentPage === 'profile' && (
              <ProfilePage
                profile={workspace.profile}
                onUpdateProfile={handleUpdateProfile}
              />
            )}

            {currentPage === 'saved' && (
              <SavedPage
                opportunities={SEED_OPPORTUNITIES}
                savedIds={workspace.savedIds}
                appliedIds={workspace.appliedIds}
                savedNotes={workspace.savedNotes}
                onUpdateNote={handleUpdateNote}
                onRemoveSaved={handleToggleSave}
                onApplyQuick={(id) =>
                  handleApplyOpportunity(id, workspace.savedNotes[id] ?? '')
                }
                onNavigate={handleNavigate}
                isCloudSynced={Boolean(authUser)}
              />
            )}

            {currentPage === 'settings' && (
              <SettingsPage
                settings={workspace.settings}
                onSaveSettings={handleSaveSettings}
                onResetDemoData={handleResetDemoData}
                authUser={authUser}
                authReady={authReady}
                isLoggingOut={isLoggingOut}
                onOpenAuth={handleOpenAuth}
                onLogout={handleLogout}
                cloudSyncStatus={syncStatus}
                cloudSyncError={syncError}
                onRetryCloudSync={handleRetryCloudSync}
              />
            )}
          </>
        )}
      </AppShell>
      <AuthDrawer
        isOpen={authDrawerOpen}
        initialMode={authDrawerMode}
        onClose={() => setAuthDrawerOpen(false)}
      />
    </>
  );
}
