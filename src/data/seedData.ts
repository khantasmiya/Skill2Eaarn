import {
  EngagementMilestone,
  LearningTrack,
  Opportunity,
  PortfolioItem,
  UserProfile,
  WorkspaceSettings,
} from '../types/app';

export const HERO_IMAGE_URL =
  '/src/assets/images/hero_skill2earn_workspace_1797441497230.jpg';

export const USER_AVATAR_URL =
  '/src/assets/images/avatar_user_profile_1797441496550.jpg';

export const SEED_OPPORTUNITIES: Opportunity[] = [
  {
    id: 'opp-1',
    title: 'Multi-Currency Treasury Reporting Console',
    client: 'Northbridge Ledger',
    category: 'Frontend',
    budgetUsd: 6800,
    durationWeeks: 4,
    location: 'Remote (US / EU overlap)',
    postedDaysAgo: 1,
    summary:
      'Build a high-density React and TypeScript reporting interface for enterprise treasury analysts with CSV export, keyboard navigation, and sub-50ms table filtering.',
    deliverables: [
      'Accessible multi-column data grid with sticky summary row',
      'Interactive cash-flow breakdown view with timeframe presets',
      'Automated unit tests for currency normalization helpers',
    ],
    requiredSkills: ['React 19', 'TypeScript', 'Tailwind CSS', 'Data Grids'],
    applicantCount: 7,
  },
  {
    id: 'opp-2',
    title: 'Component Architecture & Token Audit',
    client: 'Vektor Cloud',
    category: 'Product Design',
    budgetUsd: 4500,
    durationWeeks: 2,
    location: 'Remote',
    postedDaysAgo: 2,
    summary:
      'Consolidate 42 fragmented dashboard primitives into a unified dark-mode design specification with WCAG AA contrast guarantees and Figma-to-code token parity.',
    deliverables: [
      'Audited spacing, typography, and surface elevation matrix',
      'Interactive documentation pages for forms, modals, and tables',
      'Hand-off review session with core frontend team',
    ],
    requiredSkills: ['Design Systems', 'WCAG Contrast', 'Figma', 'CSS Tokens'],
    applicantCount: 11,
  },
  {
    id: 'opp-3',
    title: 'Milestone Vault Settlement Contract Review',
    client: 'Kestrel Protocol (Sample)',
    category: 'Smart Contracts',
    budgetUsd: 9200,
    durationWeeks: 3,
    location: 'Remote (Async)',
    postedDaysAgo: 1,
    summary:
      'Audit and harden an EVM milestone-vault contract suite supporting partial releases, dispute time-locks, and deterministic fee routing.',
    deliverables: [
      'Comprehensive threat model and edge-case test suite',
      'Gas optimization report with before/after benchmarks',
      'Remediation verification pass prior to mainnet deployment',
    ],
    requiredSkills: ['Solidity', 'Foundry', 'Security Audits', 'EVM'],
    applicantCount: 4,
  },
  {
    id: 'opp-4',
    title: 'Zero-Downtime CI/CD Preview Environments',
    client: 'Arcadia BioSystems',
    category: 'DevOps',
    budgetUsd: 5400,
    durationWeeks: 3,
    location: 'Remote (North America)',
    postedDaysAgo: 4,
    summary:
      'Architect ephemeral pull-request preview environments with seeded PostgreSQL snapshots and automatic teardown after merge.',
    deliverables: [
      'GitHub Actions workflow with container layer caching',
      'Automated database migration and anonymization script',
      'Runbook documentation for engineering onboarding',
    ],
    requiredSkills: ['Docker', 'GitHub Actions', 'Terraform', 'Postgres'],
    applicantCount: 6,
  },
  {
    id: 'opp-5',
    title: 'Interactive Developer Onboarding Playground',
    client: 'RelayMesh',
    category: 'Frontend',
    budgetUsd: 5900,
    durationWeeks: 3,
    location: 'Remote',
    postedDaysAgo: 3,
    summary:
      'Design and implement an interactive request builder and live payload inspector to reduce time-to-first-integration for enterprise API customers.',
    deliverables: [
      'Split-pane code snippet switcher and schema validator',
      'Stateful mock sandbox mode with deterministic responses',
      'Performance optimization for mobile and tablet breakpoints',
    ],
    requiredSkills: ['TypeScript', 'React', 'REST APIs', 'Accessibility'],
    applicantCount: 9,
  },
  {
    id: 'opp-6',
    title: 'Checkout Funnel & Billing Portal Redesign',
    client: 'Cinder Compute',
    category: 'Product Design',
    budgetUsd: 3800,
    durationWeeks: 2,
    location: 'Remote',
    postedDaysAgo: 5,
    summary:
      'Streamline seat upgrades, usage tier comparisons, and invoice history into a crisp self-serve billing workspace.',
    deliverables: [
      'Comparison matrix for 3 usage-based plans',
      'Invoice download table and payment method state machine',
      'Usability validation notes from 5 customer interviews',
    ],
    requiredSkills: ['Product Design', 'SaaS Billing', 'Prototyping'],
    applicantCount: 14,
  },
];

export const SEED_ENGAGEMENTS: EngagementMilestone[] = [
  {
    id: 'eng-1',
    projectTitle: 'Billing Workspace Refactor',
    client: 'Helios Infrastructure',
    milestoneName: 'Milestone 2: Invoice Ledger & CSV Export',
    dueDate: 'Dec 22, 2026',
    payoutUsd: 3200,
    status: 'Active',
  },
  {
    id: 'eng-2',
    projectTitle: 'Design Token Governance',
    client: 'Marrow Labs',
    milestoneName: 'Milestone 3: Dark Theme Contrast Audit',
    dueDate: 'Dec 18, 2026',
    payoutUsd: 2400,
    status: 'In Review',
  },
  {
    id: 'eng-3',
    projectTitle: 'Billing Workspace Refactor',
    client: 'Helios Infrastructure',
    milestoneName: 'Milestone 3: Seat Proration Preview',
    dueDate: 'Jan 05, 2027',
    payoutUsd: 2800,
    status: 'Scheduled',
  },
  {
    id: 'eng-4',
    projectTitle: 'SDK Docs Interactive Explorer',
    client: 'Vantage Data',
    milestoneName: 'Milestone 1: Schema Parser & Type Safety',
    dueDate: 'Dec 04, 2026',
    payoutUsd: 3600,
    status: 'Demo Complete',
  },
];

export const SEED_LEARNING_TRACKS: LearningTrack[] = [
  {
    id: 'track-ts',
    title: 'Production TypeScript Systems',
    category: 'Frontend',
    level: 'Intermediate',
    instructor: 'Soren Lindqvist',
    summary:
      'Master strict state modeling, zero-allocation data tables, and resilient client architecture built for real enterprise contracts.',
    lessons: [
      {
        id: 'ts-1',
        title: 'Discriminated Unions for Async Workflow States',
        durationMinutes: 25,
        summary:
          'Eliminate impossible loading/error combinations using exhaustive switch narrowing and typed reducers.',
        deliverable: 'Refactor a multi-step checkout reducer with zero optional flags.',
      },
      {
        id: 'ts-2',
        title: 'Accessible Data Grids & Keyboard Navigation',
        durationMinutes: 35,
        summary:
          'Build roving tabindex, sticky column headers, and instant tabular-nums sorting without heavy third-party wrappers.',
        deliverable: 'Ship a sortable 500-row ledger table passing keyboard checks.',
      },
      {
        id: 'ts-3',
        title: 'Deterministic Pure Logic & Unit Testing',
        durationMinutes: 30,
        summary:
          'Extract financial calculations and filtering rules into pure modules verified with node:test.',
        deliverable: 'Write 12 assertion tests covering currency rounding and edge cases.',
      },
      {
        id: 'ts-4',
        title: 'Bundle Discipline & Render Profiling',
        durationMinutes: 20,
        summary:
          'Diagnose unnecessary re-renders in complex workspace layouts and trim client payload overhead.',
        deliverable: 'Produce a before/after flamegraph memoization report.',
      },
    ],
  },
  {
    id: 'track-design',
    title: 'Dark SaaS Design Architecture',
    category: 'Product Design',
    level: 'Advanced',
    instructor: 'Elena Rostova',
    summary:
      'Construct restrained dark-mode interfaces with mathematical spacing, WCAG AA contrast, and single-elevation surface hierarchy.',
    lessons: [
      {
        id: 'des-1',
        title: 'Surface Luminance & 60-30-10 Restraint',
        durationMinutes: 20,
        summary:
          'Calibrate obsidian backgrounds, hairline borders, and focused violet accents without muddy gray layering.',
        deliverable: 'Create a 5-step dark surface palette with documented contrast ratios.',
      },
      {
        id: 'des-2',
        title: 'Typography Scale & Tabular Data Rhythm',
        durationMinutes: 30,
        summary:
          'Pair geometric display faces with crisp body copy and aligned numeric columns for dense SaaS dashboards.',
        deliverable: 'Deliver a responsive KPI and invoice table spec.',
      },
      {
        id: 'des-3',
        title: 'Zero-Pill Metadata & Scannable Cards',
        durationMinutes: 25,
        summary:
          'Replace noisy badge clutter with clean inline typographic separators and clear focal hierarchy.',
        deliverable: 'Audit and simplify an existing marketplace card grid.',
      },
    ],
  },
  {
    id: 'track-security',
    title: 'Escrow & Protocol Verification',
    category: 'Smart Contracts',
    level: 'Advanced',
    instructor: 'Devon Mercer',
    summary:
      'Design, test, and document deterministic milestone-release contracts with invariant fuzzing.',
    lessons: [
      {
        id: 'sec-1',
        title: 'Reentrancy & Pull-Payment Escrow Patterns',
        durationMinutes: 40,
        summary:
          'Structure milestone state transitions before external transfers and prevent griefing in multi-party payouts.',
        deliverable: 'Implement a pull-over-push release vault with Foundry tests.',
      },
      {
        id: 'sec-2',
        title: 'Invariant Fuzzing for Fee Splits',
        durationMinutes: 35,
        summary:
          'Verify rounding conservation laws across 10,000 randomized fuzz runs so dust never locks funds.',
        deliverable: 'Pass stateful invariant suite with zero rounding drift.',
      },
      {
        id: 'sec-3',
        title: 'Writing Actionable Audit Reports',
        durationMinutes: 25,
        summary:
          'Communicate severity, reproduction PoCs, and minimal diff patches clearly to engineering leads.',
        deliverable: 'Publish a structured 3-finding sample audit brief.',
      },
    ],
  },
];

export const SEED_PORTFOLIO: PortfolioItem[] = [
  {
    id: 'port-1',
    title: 'Multi-Region Treasury Analytics Console',
    client: 'Northbridge Financial',
    category: 'Frontend',
    year: '2026',
    outcomeMetric: '42% faster analyst reconciliation',
    summary:
      'Architected a dark-mode liquidity and currency exposure workbench handling $42.8M in tracked balances with keyboard-driven filtering and audit exports.',
    imageUrl: '/src/assets/images/portfolio_treasury_ui_1797441494123.jpg',
    stack: ['React 19', 'TypeScript', 'Tailwind CSS', 'Node Test'],
  },
  {
    id: 'port-2',
    title: 'Aether Modular Design System',
    client: 'Vektor Cloud',
    category: 'Product Design',
    year: '2026',
    outcomeMetric: '38% reduction in UI regressions',
    summary:
      'Unified product typography, spacing grids, form controls, and dark-surface contrast tokens across four enterprise cloud consoles.',
    imageUrl: '/src/assets/images/portfolio_design_kit_1797441498921.jpg',
    stack: ['Design Tokens', 'Figma', 'WCAG AA', 'React Primitives'],
  },
  {
    id: 'port-3',
    title: 'Distributed Gateway Telemetry Mesh',
    client: 'RelayMesh Infrastructure',
    category: 'DevOps',
    year: '2025',
    outcomeMetric: '99.98% deployment reliability',
    summary:
      'Built an automated deployment and edge-routing observability interface connecting API gateways, auth nodes, and ephemeral preview clusters.',
    imageUrl: '/src/assets/images/portfolio_dev_tooling_1797441498767.jpg',
    stack: ['TypeScript', 'Docker', 'Terraform', 'Observability'],
  },
];

export const SEED_PROFILE: UserProfile = {
  name: 'Maya Lin',
  handle: '@mayalin',
  role: 'Senior Product Engineer',
  location: 'Seattle, WA (PST)',
  hourlyRateUsd: 135,
  availability: 'Open to Sprints',
  bio: 'Product engineer and systems designer specializing in high-density financial interfaces, TypeScript architecture, and accessible design systems. I partner with technical teams on focused 2-to-4 week sprints with measurable shipping milestones.',
  avatarUrl: USER_AVATAR_URL,
  skills: [
    'TypeScript',
    'React 19',
    'Tailwind CSS',
    'Design Systems',
    'Accessibility (WCAG AA)',
    'Financial Data Grids',
    'Node.js',
  ],
  experience: [
    {
      id: 'exp-1',
      role: 'Independent Product Engineer (Sample)',
      company: 'Illustrative Contract Portfolio',
      period: '2025 — Present',
      summary:
        'Sample work history entry demonstrating how engineering and design-system sprint experience appears in Skill2Earn 3.0.',
    },
    {
      id: 'exp-2',
      role: 'Staff Frontend Engineer (Sample)',
      company: 'Latticework Cloud (Demo)',
      period: '2022 — 2025',
      summary:
        'Illustrative team experience leading workspace architecture and internal UI component libraries.',
    },
  ],
  credentials: [
    {
      id: 'cred-1',
      title: 'Production TypeScript Systems (Demo Track)',
      issuer: 'Skill2Earn Learning Studio',
      issuedDate: 'Sample Record',
    },
    {
      id: 'cred-2',
      title: 'WCAG 2.2 Accessibility Study (Demo)',
      issuer: 'Skill2Earn Sample Credential',
      issuedDate: 'Sample Record',
    },
  ],
};

export const SEED_SETTINGS: WorkspaceSettings = {
  fullName: 'Maya Lin',
  email: 'maya.lin@example.com',
  timezone: 'America/Los_Angeles (UTC-8)',
  payoutMethod: 'ACH Bank Transfer',
  payoutDestination: 'Demo Account (Not Connected)',
  autoWithdrawThreshold: 1000,
  notifyNewMatches: true,
  notifyMilestoneUpdates: true,
  notifyWeeklyDigest: false,
  compactTables: false,
  publicProfileVisible: true,
};
