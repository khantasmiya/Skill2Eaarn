export type PageId =
  | 'landing'
  | 'dashboard'
  | 'discover'
  | 'studio'
  | 'portfolio'
  | 'profile'
  | 'saved'
  | 'settings';

export type OpportunityCategory =
  | 'Frontend'
  | 'Product Design'
  | 'Smart Contracts'
  | 'DevOps';

export type SortOption = 'highest' | 'newest' | 'shortest';

export interface Opportunity {
  id: string;
  title: string;
  client: string;
  category: OpportunityCategory;
  budgetUsd: number;
  durationWeeks: number;
  location: string;
  postedDaysAgo: number;
  summary: string;
  deliverables: string[];
  requiredSkills: string[];
  applicantCount: number;
}

export interface EngagementMilestone {
  id: string;
  projectTitle: string;
  client: string;
  milestoneName: string;
  dueDate: string;
  payoutUsd: number;
  status: 'In Review' | 'Active' | 'Scheduled' | 'Demo Complete';
}

export interface LearningLesson {
  id: string;
  title: string;
  durationMinutes: number;
  summary: string;
  deliverable: string;
}

export interface LearningTrack {
  id: string;
  title: string;
  category: OpportunityCategory;
  level: string;
  instructor: string;
  summary: string;
  lessons: LearningLesson[];
}

export interface PortfolioItem {
  id: string;
  title: string;
  client: string;
  category: OpportunityCategory;
  year: string;
  outcomeMetric: string;
  summary: string;
  imageUrl?: string;
  stack: string[];
}

export interface UserProfile {
  name: string;
  handle: string;
  role: string;
  location: string;
  hourlyRateUsd: number;
  availability: 'Open to Sprints' | 'Booked Until Jan' | 'Advisory Only';
  bio: string;
  avatarUrl: string;
  skills: string[];
  experience: {
    id: string;
    role: string;
    company: string;
    period: string;
    summary: string;
  }[];
  credentials: {
    id: string;
    title: string;
    issuer: string;
    issuedDate: string;
  }[];
}

export interface WorkspaceSettings {
  fullName: string;
  email: string;
  timezone: string;
  payoutMethod: 'ACH Bank Transfer' | 'USDC Polygon' | 'Wire Transfer';
  payoutDestination: string;
  autoWithdrawThreshold: number;
  notifyNewMatches: boolean;
  notifyMilestoneUpdates: boolean;
  notifyWeeklyDigest: boolean;
  compactTables: boolean;
  publicProfileVisible: boolean;
}
