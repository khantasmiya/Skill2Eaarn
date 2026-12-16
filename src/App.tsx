import { useEffect, useState } from 'react';
import {
  SEED_ENGAGEMENTS,
  SEED_LEARNING_TRACKS,
  SEED_OPPORTUNITIES,
  SEED_PORTFOLIO,
  SEED_PROFILE,
  SEED_SETTINGS,
} from './data/seedData';
import {
  EngagementMilestone,
  PageId,
  PortfolioItem,
  UserProfile,
  WorkspaceSettings,
} from './types/app';
import { toggleSavedId } from './utils/workspaceLogic';
import { AppShell } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { StudioPage } from './pages/StudioPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ProfilePage } from './pages/ProfilePage';
import { SavedPage } from './pages/SavedPage';
import { SettingsPage } from './pages/SettingsPage';

const STORAGE_KEY = 'skill2earn_workspace_v4';

interface PersistedWorkspaceState {
  savedIds: string[];
  appliedIds: string[];
  savedNotes: Record<string, string>;
  completedLessonIds: string[];
  portfolio: PortfolioItem[];
  profile: UserProfile;
  settings: WorkspaceSettings;
  engagements: EngagementMilestone[];
}

const DEFAULT_PERSISTED: PersistedWorkspaceState = {
  savedIds: ['opp-1', 'opp-2'],
  appliedIds: ['opp-4'],
  savedNotes: {
    'opp-1': 'Highlight KhataFlow GST billing prototype from sample portfolio.',
  },
  completedLessonIds: ['code-1', 'code-2', 'des-1'],
  portfolio: SEED_PORTFOLIO,
  profile: SEED_PROFILE,
  settings: SEED_SETTINGS,
  engagements: SEED_ENGAGEMENTS,
};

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

function loadInitialWorkspace(): PersistedWorkspaceState {
  if (typeof window === 'undefined') return DEFAULT_PERSISTED;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspaceState>;
    return {
      ...DEFAULT_PERSISTED,
      ...parsed,
    };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>(resolveInitialPage);
  const [workspace, setWorkspace] =
    useState<PersistedWorkspaceState>(loadInitialWorkspace);
  const [isAddPortfolioOpen, setIsAddPortfolioOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore storage quota issues in restricted browsers
    }
  }, [workspace]);

  const handleNavigate = (page: PageId) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleToggleSave = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      savedIds: toggleSavedId(prev.savedIds, id),
    }));
  };

  const handleApplyOpportunity = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      appliedIds: prev.appliedIds.includes(id)
        ? prev.appliedIds
        : [...prev.appliedIds, id],
    }));
  };

  const handleSubmitMilestone = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      engagements: prev.engagements.map((item) =>
        item.id === id ? { ...item, status: 'In Review' } : item
      ),
    }));
  };

  const handleToggleLesson = (lessonId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      completedLessonIds: toggleSavedId(prev.completedLessonIds, lessonId),
    }));
  };

  const handleAddPortfolio = (newItem: Omit<PortfolioItem, 'id'>) => {
    const created: PortfolioItem = {
      ...newItem,
      id: `port-${Date.now()}`,
    };
    setWorkspace((prev) => ({
      ...prev,
      portfolio: [created, ...prev.portfolio],
    }));
  };

  const handleUpdateProfile = (nextProfile: UserProfile) => {
    setWorkspace((prev) => ({
      ...prev,
      profile: nextProfile,
      settings: {
        ...prev.settings,
        fullName: nextProfile.name,
      },
    }));
  };

  const handleUpdateNote = (id: string, note: string) => {
    setWorkspace((prev) => ({
      ...prev,
      savedNotes: {
        ...prev.savedNotes,
        [id]: note,
      },
    }));
  };

  const handleSaveSettings = (nextSettings: WorkspaceSettings) => {
    setWorkspace((prev) => ({
      ...prev,
      settings: nextSettings,
      profile: {
        ...prev.profile,
        name: nextSettings.fullName,
      },
    }));
  };

  const handleResetDemoData = () => {
    setWorkspace(DEFAULT_PERSISTED);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  if (currentPage === 'landing') {
    return <LandingPage onNavigate={handleNavigate} />;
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

  return (
    <AppShell
      currentPage={currentPage}
      onNavigate={handleNavigate}
      savedCount={workspace.savedIds.length}
      profile={workspace.profile}
      pageTitle={meta.title}
      primaryAction={meta.action}
    >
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
          onToggleSave={handleToggleSave}
          onApply={(id) => handleApplyOpportunity(id)}
          profile={workspace.profile}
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
          onApplyQuick={handleApplyOpportunity}
          onNavigate={handleNavigate}
        />
      )}

      {currentPage === 'settings' && (
        <SettingsPage
          settings={workspace.settings}
          onSaveSettings={handleSaveSettings}
          onResetDemoData={handleResetDemoData}
        />
      )}
    </AppShell>
  );
}
