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
    title: 'GST Billing & UPI Reconciliation Web App',
    client: 'KhataFlow Ledger (Fictional Demo)',
    category: 'Coding',
    skillLevel: 'Advanced',
    budgetInr: 55000,
    durationWeeks: 4,
    location: 'Remote (India)',
    postedDaysAgo: 1,
    summary:
      'Build a responsive React and TypeScript billing interface for small Indian retail teams with GST invoice previews, CSV export, and accessible keyboard shortcuts.',
    deliverables: [
      'Accessible multi-column ledger table with INR formatting',
      'GST slab summary panel with downloadable CSV export',
      'Automated unit tests for invoice total and tax calculations',
    ],
    requiredSkills: ['React', 'TypeScript', 'Tailwind CSS', 'GST Billing UI'],
    applicantCount: 7,
  },
  {
    id: 'opp-2',
    title: 'Investor Pitch Deck & Brand Slide Refresh (18 Slides)',
    client: 'PranaGrid Mobility (Fictional Demo)',
    category: 'Design & Decks',
    skillLevel: 'Intermediate',
    budgetInr: 18000,
    durationWeeks: 2,
    location: 'Bengaluru · Remote',
    postedDaysAgo: 2,
    summary:
      'Redesign an 18-slide seed-stage presentation deck in Figma and PowerPoint with clear data charts, consistent visual hierarchy, and dark/light export templates.',
    deliverables: [
      'Master slide layouts in PowerPoint and Figma',
      'Clean market-sizing and unit-economics visual slides',
      'Editable icon and color guide for the founding team',
    ],
    requiredSkills: ['Presentations', 'PowerPoint', 'Figma', 'Visual Design'],
    applicantCount: 11,
  },
  {
    id: 'opp-3',
    title: 'Hindi–English Lecture Transcripts & Study Notes Typing',
    client: 'VidyaSetu Coaching (Fictional Demo)',
    category: 'Typing & Docs',
    skillLevel: 'Beginner',
    budgetInr: 6500,
    durationWeeks: 1,
    location: 'Remote (India)',
    postedDaysAgo: 1,
    summary:
      'Transcribe 6 hours of recorded bilingual competitive-exam revision sessions into clean, structured Google Docs notes with bullet summaries and formula formatting.',
    deliverables: [
      '6 formatted chapter documents with clear headings',
      'Proofread glossary of key Hindi and English terms',
      'Printable PDF study sheet ready for student download',
    ],
    requiredSkills: ['Fast Typing', 'Documentation', 'Hindi & English', 'Google Docs'],
    applicantCount: 15,
  },
  {
    id: 'opp-4',
    title: 'YouTube Course Reels & Product Walkthrough Editing (10 Videos)',
    client: 'KalaCraft Academy (Fictional Demo)',
    category: 'Video Editing',
    skillLevel: 'Intermediate',
    budgetInr: 24000,
    durationWeeks: 2,
    location: 'Mumbai · Remote',
    postedDaysAgo: 3,
    summary:
      'Edit 10 educational short-form reels and 3 screen-recorded product tutorials with crisp pacing, bilingual subtitles, clean audio leveling, and thumbnail frames.',
    deliverables: [
      '10 vertical reels (45–60s) with burned-in captions',
      '3 landscape tutorial edits with callout overlays',
      'Matching YouTube thumbnail templates in Canva or Figma',
    ],
    requiredSkills: ['Video Editing', 'Premiere Pro', 'Subtitles', 'Thumbnails'],
    applicantCount: 9,
  },
  {
    id: 'opp-5',
    title: 'Weekend Python & Spreadsheet Basics Cohort Mentor',
    client: 'Nirmaan Skill Collective (Fictional Demo)',
    category: 'Teaching',
    skillLevel: 'Beginner',
    budgetInr: 15000,
    durationWeeks: 3,
    location: 'Pune · Online Cohort',
    postedDaysAgo: 2,
    summary:
      'Guide a batch of 25 college students through Saturday-Sunday live beginner sessions covering Excel formulas, Python fundamentals, and weekly assignment feedback.',
    deliverables: [
      '6 live 90-minute interactive teaching sessions',
      'Beginner-friendly practice worksheets and answer keys',
      'Written feedback notes on student mini-projects',
    ],
    requiredSkills: ['Teaching', 'Python Basics', 'Excel', 'Public Speaking'],
    applicantCount: 8,
  },
  {
    id: 'opp-6',
    title: 'MSME Product Catalogue & Social Carousel Design Pack',
    client: 'Karigar Bazaar (Fictional Demo)',
    category: 'Design & Decks',
    skillLevel: 'Beginner',
    budgetInr: 9500,
    durationWeeks: 1,
    location: 'Jaipur · Remote',
    postedDaysAgo: 4,
    summary:
      'Create a reusable Canva template kit for artisan sellers including a 12-page WhatsApp product PDF catalogue, Instagram carousels, and festival banner layouts.',
    deliverables: [
      'Editable Canva catalogue template with price blocks in INR',
      '8 social carousel layouts for craft stories',
      'Simple 1-page guide so shop owners can swap photos',
    ],
    requiredSkills: ['Canva', 'Graphic Design', 'Catalogues', 'Social Media'],
    applicantCount: 14,
  },
  {
    id: 'opp-7',
    title: 'Responsive Clinic Website & Appointment Inquiry Form',
    client: 'Swasthya Care Clinic (Fictional Demo)',
    category: 'Coding',
    skillLevel: 'Intermediate',
    budgetInr: 22000,
    durationWeeks: 2,
    location: 'Delhi NCR · Remote',
    postedDaysAgo: 3,
    summary:
      'Build a fast, mobile-first clinic website in HTML, Tailwind CSS, and React with doctor timings, accessible typography, and validated appointment request forms.',
    deliverables: [
      'Mobile-responsive 4-section clinic landing page',
      'Client-side validated appointment inquiry form',
      'Clean deployment build and handover guide',
    ],
    requiredSkills: ['HTML & CSS', 'React', 'Tailwind CSS', 'Form Validation'],
    applicantCount: 6,
  },
  {
    id: 'opp-8',
    title: 'Bilingual Presentation & Spoken English Workshop Kit',
    client: 'Udaan Career Lab (Fictional Demo)',
    category: 'Teaching',
    skillLevel: 'Intermediate',
    budgetInr: 14000,
    durationWeeks: 2,
    location: 'Remote (India)',
    postedDaysAgo: 5,
    summary:
      'Design lesson slides, role-play scripts, and pronunciation practice sheets for first-time job seekers preparing for campus and remote interviews across India.',
    deliverables: [
      '4 structured workshop slide decks (15–20 slides each)',
      'Student interview Q&A workbook with sample answers',
      '1-hour facilitator walkthrough script',
    ],
    requiredSkills: ['Teaching', 'Presentation Design', 'Curriculum Writing', 'Communication'],
    applicantCount: 10,
  },
];

export const SEED_ENGAGEMENTS: EngagementMilestone[] = [
  {
    id: 'eng-1',
    projectTitle: 'KhataFlow Billing UI (Fictional Demo)',
    client: 'KhataFlow Ledger (Fictional Demo)',
    milestoneName: 'Milestone 2: GST Invoice Table & CSV Export',
    dueDate: 'Dec 22, 2026',
    budgetInr: 18500,
    status: 'Active',
  },
  {
    id: 'eng-2',
    projectTitle: 'PranaGrid Pitch Deck (Fictional Demo)',
    client: 'PranaGrid Mobility (Fictional Demo)',
    milestoneName: 'Milestone 2: Financial Charts & Slide Polish',
    dueDate: 'Dec 18, 2026',
    budgetInr: 9000,
    status: 'In Review',
  },
  {
    id: 'eng-3',
    projectTitle: 'VidyaSetu Revision Notes (Fictional Demo)',
    client: 'VidyaSetu Coaching (Fictional Demo)',
    milestoneName: 'Milestone 1: Chapters 1–4 Typed & Formatted',
    dueDate: 'Jan 05, 2027',
    budgetInr: 6500,
    status: 'Scheduled',
  },
  {
    id: 'eng-4',
    projectTitle: 'KalaCraft Course Reels (Fictional Demo)',
    client: 'KalaCraft Academy (Fictional Demo)',
    milestoneName: 'Milestone 1: First 5 Subtitled Reels',
    dueDate: 'Dec 04, 2026',
    budgetInr: 12000,
    status: 'Demo Complete',
  },
];

export const SEED_LEARNING_TRACKS: LearningTrack[] = [
  {
    id: 'track-coding',
    title: 'Practical Web & TypeScript Builds',
    category: 'Coding',
    level: 'Intermediate',
    instructor: 'Rohan Kulkarni (Fictional Mentor)',
    summary:
      'Practice clean React state management, accessible data tables, and INR billing interfaces using structured sample deliverables.',
    lessons: [
      {
        id: 'code-1',
        title: 'Discriminated Unions for Async Workflow States',
        durationMinutes: 25,
        summary:
          'Eliminate broken loading and error states using exhaustive TypeScript narrowing.',
        deliverable: 'Refactor a multi-step inquiry form state machine.',
      },
      {
        id: 'code-2',
        title: 'Accessible Tables & Keyboard Navigation',
        durationMinutes: 35,
        summary:
          'Build clear column headers, mobile-friendly overflow, and tabular INR number alignment.',
        deliverable: 'Ship a sortable invoice ledger table passing keyboard checks.',
      },
      {
        id: 'code-3',
        title: 'Pure Business Logic & Unit Testing',
        durationMinutes: 30,
        summary:
          'Separate filtering, GST formatting, and validation rules into pure modules tested with node:test.',
        deliverable: 'Write assertion tests covering INR formatting and filters.',
      },
      {
        id: 'code-4',
        title: 'Mobile-First Responsive Refinement',
        durationMinutes: 20,
        summary:
          'Ensure forms, navigation bars, and cards stay readable on budget Android screens.',
        deliverable: 'Audit a 3-screen mobile layout with zero horizontal overflow.',
      },
    ],
  },
  {
    id: 'track-design',
    title: 'Pitch Decks, UI & Visual Design',
    category: 'Design & Decks',
    level: 'Beginner–Intermediate',
    instructor: 'Meera Nair (Fictional Mentor)',
    summary:
      'Learn slide storytelling, Canva/Figma templates, and readable typography for startups, educators, and small businesses across India.',
    lessons: [
      {
        id: 'des-1',
        title: 'Slide Hierarchy & Crisp Chart Storytelling',
        durationMinutes: 20,
        summary:
          'Turn dense startup notes into scannable 16:9 investor and workshop slides.',
        deliverable: 'Build a 5-slide sample deck with a clean metric callout.',
      },
      {
        id: 'des-2',
        title: 'Colour Contrast & Clean Dark Interfaces',
        durationMinutes: 30,
        summary:
          'Apply WCAG AA contrast and restrained accent discipline across web and deck layouts.',
        deliverable: 'Deliver a 5-step palette and typography hierarchy guide.',
      },
      {
        id: 'des-3',
        title: 'Reusable Canva & Catalogue Templates',
        durationMinutes: 25,
        summary:
          'Structure product brochures and social carousels that small teams can update quickly.',
        deliverable: 'Create a 4-page sample MSME catalogue template.',
      },
    ],
  },
  {
    id: 'track-media-teaching',
    title: 'Video Editing, Teaching & Fast Documentation',
    category: 'Video Editing',
    level: 'Beginner',
    instructor: 'Kabir Verma (Fictional Mentor)',
    summary:
      'Build practical skills in educational video pacing, bilingual captioning, structured study notes, and live cohort teaching.',
    lessons: [
      {
        id: 'med-1',
        title: 'Pacing & Subtitles for Short Educational Reels',
        durationMinutes: 30,
        summary:
          'Trim pauses, balance voiceover levels, and style legible captions for mobile viewers.',
        deliverable: 'Edit a 45-second sample explainer clip with synced captions.',
      },
      {
        id: 'med-2',
        title: 'Structuring Bilingual Study Notes & Transcripts',
        durationMinutes: 25,
        summary:
          'Format raw spoken lectures into scannable headings, bullet takeaways, and glossaries.',
        deliverable: 'Format a 15-minute sample lecture into clean study notes.',
      },
      {
        id: 'med-3',
        title: 'Running Clear Online Beginner Workshops',
        durationMinutes: 25,
        summary:
          'Plan 60-minute live sessions with worked examples, Q&A checkpoints, and follow-up exercises.',
        deliverable: 'Draft a 1-session beginner teaching outline and worksheet.',
      },
    ],
  },
];

export const SEED_PORTFOLIO: PortfolioItem[] = [
  {
    id: 'port-1',
    title: 'Fictional Case Study: Retail GST & Inventory Web Console',
    client: 'KhataFlow Ledger (Fictional Demo)',
    category: 'Coding',
    year: '2026',
    outcomeMetric: 'Sample UI prototype · 35% fewer manual steps (fictional)',
    summary:
      'Illustrative frontend prototype demonstrating accessible INR invoice tables, keyboard search, and clean CSV export for small business bookkeeping.',
    imageUrl: '/src/assets/images/portfolio_treasury_ui_1797441494123.jpg',
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'Node Test'],
  },
  {
    id: 'port-2',
    title: 'Fictional Case Study: Seed Pitch Deck & Visual Kit',
    client: 'PranaGrid Mobility (Fictional Demo)',
    category: 'Design & Decks',
    year: '2026',
    outcomeMetric: 'Sample deck · 18 slides & reusable tokens (fictional)',
    summary:
      'Fictional presentation and UI system showcasing clean slide typography, readable dark/light charts, and reusable Figma components.',
    imageUrl: '/src/assets/images/portfolio_design_kit_1797441498921.jpg',
    stack: ['Figma', 'PowerPoint', 'Canva', 'Visual Hierarchy'],
  },
  {
    id: 'port-3',
    title: 'Fictional Case Study: Cohort Video & Study Notes Pipeline',
    client: 'KalaCraft Academy (Fictional Demo)',
    category: 'Video Editing',
    year: '2025',
    outcomeMetric: 'Sample project · 10 edited reels & notes (fictional)',
    summary:
      'Illustrative creator workflow combining subtitled tutorial edits, thumbnail templates, and structured Hindi–English revision notes.',
    imageUrl: '/src/assets/images/portfolio_dev_tooling_1797441498767.jpg',
    stack: ['Video Editing', 'Subtitles', 'Documentation', 'Teaching'],
  },
];

export const SEED_PROFILE: UserProfile = {
  name: 'Ananya Sharma',
  handle: '@ananyasharma',
  role: 'Frontend Developer, Presentation Designer & Tech Mentor (Demo Profile)',
  location: 'Bengaluru, India (IST)',
  hourlyRateInr: 1200,
  availability: 'Open to Sprints',
  bio: 'Fictional India-based contributor combining React/TypeScript web development, Canva and PowerPoint presentation design, educational video editing, clear documentation typing, and beginner coding mentorship.',
  avatarUrl: USER_AVATAR_URL,
  skills: [
    'React & TypeScript',
    'Tailwind CSS',
    'PowerPoint & Pitch Decks',
    'Figma & Canva',
    'Video Editing & Subtitles',
    'Teaching & Mentoring',
    'Technical Typing & Docs',
  ],
  experience: [
    {
      id: 'exp-1',
      role: 'Independent Web & Presentation Designer (Fictional Demo)',
      company: 'Illustrative Freelance Profile',
      period: '2025 — Present',
      summary:
        'Fictional work history entry demonstrating how multi-disciplinary skills (coding, decks, video editing, and teaching) appear inside Skill2Earn 3.0.',
    },
    {
      id: 'exp-2',
      role: 'Part-Time Coding & Documentation Mentor (Fictional Demo)',
      company: 'Nirmaan Skill Collective (Fictional)',
      period: '2023 — 2025',
      summary:
        'Illustrative teaching entry covering weekend HTML/Python workshops and bilingual study guide preparation for college learners.',
    },
  ],
  credentials: [
    {
      id: 'cred-1',
      title: 'Practical Web & TypeScript Builds (Fictional Studio Track)',
      issuer: 'Skill2Earn Learning Studio (Demo)',
      issuedDate: 'Fictional Sample',
    },
    {
      id: 'cred-2',
      title: 'Pitch Decks, UI & Visual Design (Fictional Studio Track)',
      issuer: 'Skill2Earn Learning Studio (Demo)',
      issuedDate: 'Fictional Sample',
    },
  ],
};

export const SEED_SETTINGS: WorkspaceSettings = {
  fullName: 'Ananya Sharma',
  email: 'ananya.sharma@example.com',
  timezone: 'Asia/Kolkata (IST, UTC+5:30)',
  payoutMethod: 'UPI (Demo)',
  payoutDestination: 'Demo UPI ID (Not Connected)',
  autoWithdrawThreshold: 5000,
  notifyNewMatches: true,
  notifyMilestoneUpdates: true,
  notifyWeeklyDigest: false,
  compactTables: false,
  publicProfileVisible: true,
};
