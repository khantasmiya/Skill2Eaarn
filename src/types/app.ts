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
  | 'Coding'
  | 'Design & Decks'
  | 'Video Editing'
  | 'Teaching'
  | 'Typing & Docs';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SortOption =
  | 'relevance'
  | 'highest'
  | 'lowest'
  | 'newest'
  | 'shortest';

export type BudgetRangeFilter =
  | 'all'
  | 'under-15k'
  | '15k-30k'
  | 'above-30k';

export type DurationFilter =
  | 'all'
  | '1-week'
  | 'up-to-2-weeks'
  | '3-plus-weeks';

export interface ProposalRecord {
  note: string;
  submittedAt: string;
  updatedAt?: string;
}

export interface Opportunity {
  id: string;
  title: string;
  client: string;
  category: OpportunityCategory;
  skillLevel: SkillLevel;
  budgetInr: number;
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
  budgetInr: number;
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
  hourlyRateInr: number;
  availability: 'Open to Sprints' | 'Available Weekends' | 'Part-Time Only';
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
  payoutMethod:
    | 'UPI (Demo)'
    | 'NEFT / IMPS Bank Transfer (Demo)'
    | 'Domestic Rail (Demo)';
  payoutDestination: string;
  autoWithdrawThreshold: number;
  notifyNewMatches: boolean;
  notifyMilestoneUpdates: boolean;
  notifyWeeklyDigest: boolean;
  compactTables: boolean;
  publicProfileVisible: boolean;
}
