import React, { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/seedData';
import { PageId } from '../types/app';
import { validateEmail } from '../utils/workspaceLogic';
import { MediaFrame } from '../components/MediaFrame';

interface LandingPageProps {
  onNavigate: (page: PageId) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [inviteSubmitted, setInviteSubmitted] = useState(false);

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmail(inviteEmail)) {
      setInviteError('Please enter a valid work or personal email address.');
      return;
    }
    setInviteError('');
    setInviteSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-zinc-800/80 bg-[#09090B]/95 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-lg font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0"
          >
            Skill2Earn 3.0
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400"
          >
            <a
              href="#capabilities"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#tracks"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Tracks
            </a>
            <a
              href="#outcomes"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Outcomes
            </a>
            <a
              href="#access"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Early Access
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-400"
            >
              Open Workspace
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split Section */}
        <section className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-12 pb-12 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-violet-400 mb-3">
                Verified Skill-to-Contract Platform
              </p>
              <h1
                className="font-display font-bold tracking-tight text-zinc-100 leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.65rem)',
                  textWrap: 'balance',
                }}
              >
                Turn verified engineering skills into paid client sprints
              </h1>
              <p className="mt-5 text-base sm:text-lg text-zinc-400 leading-relaxed max-w-xl">
                Complete focused studio modules, ship proof-of-work case studies,
                and claim fixed-scope bounties with milestone escrow built for
                independent engineers and designers.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-400"
                >
                  <span>Enter Workspace</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-zinc-800 hover:border-zinc-700 bg-[#111115] text-zinc-200 hover:text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Browse Opportunities
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-xl overflow-hidden border border-zinc-800/80 bg-[#111115]">
                <MediaFrame
                  src={HERO_IMAGE_URL}
                  alt="Senior product engineer working on Skill2Earn dark analytics workspace"
                  fallbackTitle="Skill2Earn Workspace"
                  aspectClass="aspect-[16/9] lg:h-full lg:aspect-auto"
                  className="w-full h-full min-h-[260px]"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Proof Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-zinc-800/80 rounded-xl bg-[#111115] divide-y lg:divide-y-0 lg:divide-x divide-zinc-800/80">
            <div className="p-5 sm:p-6">
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                $1.8M
              </div>
              <div className="text-xs sm:text-sm text-zinc-400 mt-1">
                Paid to contributors in 2026
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                420+
              </div>
              <div className="text-xs sm:text-sm text-zinc-400 mt-1">
                Verified fixed-scope bounties
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                14 Days
              </div>
              <div className="text-xs sm:text-sm text-zinc-400 mt-1">
                Median time to first payout
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums">
                96%
              </div>
              <div className="text-xs sm:text-sm text-zinc-400 mt-1">
                First-pass milestone approval
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento Section */}
        <section
          id="capabilities"
          className="border-t border-zinc-800/80 bg-[#0C0C10]"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100">
                One workspace from skill calibration to settled payout
              </h2>
              <p className="text-zinc-400 mt-3 text-sm sm:text-base leading-relaxed">
                Every capability connects directly to client demand so your study
                time converts into verifiable deliverables and contract revenue.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2 p-6 sm:p-8 rounded-xl border border-zinc-800/80 bg-[#111115] flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono text-violet-400">
                    01. Curated Opportunity Marketplace
                  </span>
                  <h3 className="font-display text-xl font-semibold text-zinc-100 mt-2">
                    Scoped sprints matched to verified capabilities
                  </h3>
                  <p className="text-sm text-zinc-400 mt-2 leading-relaxed max-w-xl">
                    Skip vague freelance bidding wars. Every listing specifies fixed
                    milestone budgets, explicit deliverables, and engineering
                    overlap windows before you apply.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-zinc-800/80 flex items-center justify-between gap-4">
                  <span className="text-xs text-zinc-400">
                    Frontend · Product Design · Smart Contracts · DevOps
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('discover')}
                    className="text-sm font-medium text-violet-400 hover:text-violet-300 whitespace-nowrap shrink-0"
                  >
                    Explore feed
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-8 rounded-xl border border-zinc-800/80 bg-[#111115] flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono text-violet-400">
                    02. Learning Studio
                  </span>
                  <h3 className="font-display text-xl font-semibold text-zinc-100 mt-2">
                    Deliverable-first skill tracks
                  </h3>
                  <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
                    Practice production TypeScript state machines, WCAG contrast
                    audits, and escrow testing with real client briefs.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-zinc-800/80">
                  <button
                    type="button"
                    onClick={() => onNavigate('studio')}
                    className="text-sm font-medium text-violet-400 hover:text-violet-300 whitespace-nowrap"
                  >
                    Open Studio
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-8 rounded-xl border border-zinc-800/80 bg-[#111115] flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono text-violet-400">
                    03. Proof-of-Work Portfolio
                  </span>
                  <h3 className="font-display text-xl font-semibold text-zinc-100 mt-2">
                    Quantified shipping history
                  </h3>
                  <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
                    Present audited case studies with before-and-after metrics
                    alongside verified credentials from completed tracks.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-zinc-800/80">
                  <button
                    type="button"
                    onClick={() => onNavigate('portfolio')}
                    className="text-sm font-medium text-violet-400 hover:text-violet-300 whitespace-nowrap"
                  >
                    View Portfolio
                  </button>
                </div>
              </div>

              <div className="md:col-span-2 p-6 sm:p-8 rounded-xl border border-zinc-800/80 bg-[#111115] flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono text-violet-400">
                    04. Milestone Escrow & Payout Controls
                  </span>
                  <h3 className="font-display text-xl font-semibold text-zinc-100 mt-2">
                    Predictable settlement on every approved deliverable
                  </h3>
                  <p className="text-sm text-zinc-400 mt-2 leading-relaxed max-w-xl">
                    Track active contract milestones from submission through client
                    review, with automated ACH or USDC settlement configured in
                    your workspace settings.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-zinc-800/80 flex items-center justify-between gap-4">
                  <span className="text-xs text-zinc-400">
                    Zero invoice chasing · Automated payout thresholds
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="text-sm font-medium text-violet-400 hover:text-violet-300 whitespace-nowrap shrink-0"
                  >
                    View Dashboard
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Learning Tracks & Outcomes */}
        <section id="tracks" className="border-t border-zinc-800/80">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100">
                  Specialized tracks aligned to open budgets
                </h2>
                <p className="text-zinc-400 mt-2 text-sm sm:text-base">
                  Complete practical assessments to strengthen matching priority
                  across high-demand technical categories.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="px-4 py-2 rounded-lg border border-zinc-800 hover:border-zinc-700 bg-[#111115] text-sm font-medium text-zinc-200 whitespace-nowrap shrink-0 self-start md:self-auto"
              >
                Explore All Tracks
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  title: 'Production TypeScript Systems',
                  meta: '4 Modules · 110 min · Frontend',
                  detail:
                    'Strict union state machines, accessible data grids, and node:test verification for enterprise web apps.',
                },
                {
                  title: 'Dark SaaS Design Architecture',
                  meta: '3 Modules · 75 min · Product Design',
                  detail:
                    'Surface luminance discipline, tabular numeral layouts, and WCAG AA component tokens.',
                },
                {
                  title: 'Escrow & Protocol Verification',
                  meta: '3 Modules · 100 min · Smart Contracts',
                  detail:
                    'Pull-payment settlement patterns, invariant fuzzing, and concise security audit briefs.',
                },
              ].map((track) => (
                <div
                  key={track.title}
                  className="p-6 rounded-xl border border-zinc-800/80 bg-[#111115] flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs text-zinc-500 font-mono">{track.meta}</p>
                    <h3 className="font-display text-lg font-semibold text-zinc-100 mt-2">
                      {track.title}
                    </h3>
                    <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
                      {track.detail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('studio')}
                    className="mt-6 text-left text-sm font-medium text-violet-400 hover:text-violet-300"
                  >
                    Start module
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Proof / Attributable Outcomes */}
        <section
          id="outcomes"
          className="border-t border-zinc-800/80 bg-[#0C0C10]"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100 mb-8">
              Verified contributor outcomes
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <blockquote className="p-6 sm:p-8 rounded-xl border border-zinc-800/80 bg-[#111115]">
                <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">
                  “Before Skill2Earn, I spent 8 hours a week writing unpaid
                  proposals. After finishing the TypeScript Systems track and
                  publishing two treasury case studies, I booked $18,400 in
                  fixed-scope sprints within six weeks.”
                </p>
                <footer className="mt-5 pt-4 border-t border-zinc-800/80 text-xs text-zinc-400">
                  <span className="font-medium text-zinc-200">Maya Lin</span>
                  <span className="mx-2 text-zinc-600" aria-hidden="true">
                    ·
                  </span>
                  <span>Senior Product Engineer, Northbridge Ledger</span>
                </footer>
              </blockquote>

              <blockquote className="p-6 sm:p-8 rounded-xl border border-zinc-800/80 bg-[#111115]">
                <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">
                  “Our engineering team replaced a three-month contractor search
                  with two scoped design-system bounties. Both milestones shipped
                  on schedule and passed our contrast audit on the first review.”
                </p>
                <footer className="mt-5 pt-4 border-t border-zinc-800/80 text-xs text-zinc-400">
                  <span className="font-medium text-zinc-200">
                    Marcus Vance
                  </span>
                  <span className="mx-2 text-zinc-600" aria-hidden="true">
                    ·
                  </span>
                  <span>VP of Product Engineering, Vektor Cloud</span>
                </footer>
              </blockquote>
            </div>
          </div>
        </section>

        {/* Cohort / Workspace Access Capture */}
        <section id="access" className="border-t border-zinc-800/80">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16">
            <div className="p-8 sm:p-10 rounded-xl border border-zinc-800/80 bg-[#111115] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-100">
                  Ready to step inside the Skill2Earn 3.0 workspace?
                </h2>
                <p className="text-sm sm:text-base text-zinc-400 mt-2 max-w-xl">
                  Launch the interactive workspace right now or request weekly
                  curated contract digests sent to your inbox.
                </p>
              </div>
              <div className="lg:col-span-5">
                {inviteSubmitted ? (
                  <div className="p-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-zinc-100">
                        Digest request confirmed
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Weekly contract briefings will go to {inviteEmail}.
                      </p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleInviteSubmit} noValidate>
                    <label
                      htmlFor="landing-digest-email"
                      className="block text-xs font-medium text-zinc-400 mb-2"
                    >
                      Weekly bounty briefing email
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        id="landing-digest-email"
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => {
                          setInviteEmail(e.target.value);
                          if (inviteError) setInviteError('');
                        }}
                        placeholder="you@domain.com"
                        className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                      >
                        Request Digest
                      </button>
                    </div>
                    {inviteError && (
                      <p className="text-xs text-rose-400 mt-2">{inviteError}</p>
                    )}
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-zinc-800/80 py-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <span>Skill2Earn 3.0 · Verified Skill-to-Contract Workspace</span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="hover:text-zinc-300 transition-colors"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="hover:text-zinc-300 transition-colors"
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="hover:text-zinc-300 transition-colors"
            >
              Learning Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hover:text-zinc-300 transition-colors"
            >
              Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
