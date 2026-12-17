import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/seedData';
import { PageId } from '../types/app';
import type { AuthMode } from '../services/authService';
import { validateEmail } from '../utils/workspaceLogic';
import { MediaFrame } from '../components/MediaFrame';

interface LandingPageProps {
  onNavigate: (page: PageId) => void;
  authUser: User | null;
  authReady: boolean;
  isLoggingOut: boolean;
  onOpenAuth: (mode: AuthMode) => void;
  onLogout: () => void;
}

export function LandingPage({
  onNavigate,
  authUser,
  authReady,
  isLoggingOut,
  onOpenAuth,
  onLogout,
}: LandingPageProps) {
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
      {/* Top Bar */}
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
              Skill Tracks
            </a>
            <a
              href="#outcomes"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              SmartMatch
            </a>
            <a
              href="#access"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Early Access
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {authReady && authUser ? (
              <>
                <span className="hidden sm:inline text-xs text-zinc-400 truncate max-w-[170px]">
                  {authUser.email}
                </span>
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-800 hover:border-zinc-700 text-xs sm:text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {isLoggingOut && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  )}
                  <span>{isLoggingOut ? 'Logging out...' : 'Log Out'}</span>
                </button>
              </>
            ) : (
              authReady && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="px-3 py-2 rounded-lg border border-zinc-800 hover:border-zinc-700 text-xs sm:text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup')}
                    className="hidden sm:inline-flex px-3 py-2 rounded-lg border border-violet-500/40 bg-violet-600/15 hover:bg-violet-600/25 text-xs sm:text-sm font-medium text-violet-200 transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign Up
                  </button>
                </>
              )
            )}
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-400"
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
                India-Focused Skill-to-Opportunity Workspace (Demo)
              </p>
              <h1
                className="font-display font-bold tracking-tight text-zinc-100 leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.65rem)',
                  textWrap: 'balance',
                }}
              >
                Match practical skills to scoped project briefs
              </h1>
              <p className="mt-5 text-base sm:text-lg text-zinc-400 leading-relaxed max-w-xl">
                Built for learners and freelancers across India spanning coding,
                presentation &amp; graphic design, video editing, teaching, and
                bilingual documentation. Rank fictional INR opportunity briefs
                using BharatGen Param 2 embeddings and cosine similarity.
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
                  Try SmartMatch Feed
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-xl overflow-hidden border border-zinc-800/80 bg-[#111115]">
                <MediaFrame
                  src={HERO_IMAGE_URL}
                  alt="Contributor working on the Skill2Earn dark analytics workspace"
                  fallbackTitle="Skill2Earn Workspace"
                  aspectClass="aspect-[16/9] lg:h-full lg:aspect-auto"
                  className="w-full h-full min-h-[260px]"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Architecture & Demo Scope Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-zinc-800/80 rounded-xl bg-[#111115] divide-y lg:divide-y-0 lg:divide-x divide-zinc-800/80">
            <div className="p-5 sm:p-6">
              <div className="font-mono text-xl sm:text-2xl font-semibold text-zinc-100">
                param2-embedding
              </div>
              <div className="text-xs sm:text-sm text-zinc-400 mt-1">
                Exclusive BharatGen embedding model
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="font-mono text-xl sm:text-2xl font-semibold text-zinc-100">
                Cosine
              </div>
              <div className="text-xs sm:text-sm text-zinc-400 mt-1">
                Transparent similarity score ranking
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="font-mono text-xl sm:text-2xl font-semibold text-zinc-100 tabular-nums">
                INR (₹)
              </div>
              <div className="text-xs sm:text-sm text-zinc-400 mt-1">
                Illustrative India-focused budgets
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="font-mono text-xl sm:text-2xl font-semibold text-zinc-100">
                Fictional Demo
              </div>
              <div className="text-xs sm:text-sm text-zinc-400 mt-1">
                Sample briefs &amp; local browser state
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
                Inclusive skill pathways from typing and teaching to software
              </h2>
              <p className="text-zinc-400 mt-3 text-sm sm:text-base leading-relaxed">
                Explore practice tracks, sample case studies, and server-side
                BharatGen Param 2 semantic matching across beginner, intermediate,
                and advanced skill levels.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2 p-6 sm:p-8 rounded-xl border border-zinc-800/80 bg-[#111115] flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono text-violet-400">
                    01. SmartMatch Semantic Discovery
                  </span>
                  <h3 className="font-display text-xl font-semibold text-zinc-100 mt-2">
                    Rank fictional INR briefs with Param 2 embeddings
                  </h3>
                  <p className="text-sm text-zinc-400 mt-2 leading-relaxed max-w-xl">
                    Enter your own skill query or use your profile summary to
                    generate BharatGen Param 2 vectors on the server and inspect
                    raw cosine similarity scores transparently.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-zinc-800/80 flex items-center justify-between gap-4">
                  <span className="text-xs text-zinc-400">
                    Coding · Design &amp; Decks · Video Editing · Teaching · Typing &amp; Docs
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('discover')}
                    className="text-sm font-medium text-violet-400 hover:text-violet-300 whitespace-nowrap shrink-0"
                  >
                    Open SmartMatch
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-8 rounded-xl border border-zinc-800/80 bg-[#111115] flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono text-violet-400">
                    02. Learning Studio
                  </span>
                  <h3 className="font-display text-xl font-semibold text-zinc-100 mt-2">
                    Practice across diverse skills
                  </h3>
                  <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
                    Follow sample modules covering React builds, pitch decks,
                    subtitled video reels, bilingual study notes, and teaching.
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
                    03. Sample Portfolio
                  </span>
                  <h3 className="font-display text-xl font-semibold text-zinc-100 mt-2">
                    Organize demo case studies
                  </h3>
                  <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
                    Store fictional sample projects, slide decks, and edited
                    video briefs locally in your browser without external claims.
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
                    04. Local Sprint Preview &amp; Saved Briefs
                  </span>
                  <h3 className="font-display text-xl font-semibold text-zinc-100 mt-2">
                    Track fictional milestones and private notes
                  </h3>
                  <p className="text-sm text-zinc-400 mt-2 leading-relaxed max-w-xl">
                    Preview sprint status changes, bookmark sample INR briefs,
                    and test workspace preferences locally. No live payments,
                    escrow, verified employers, or guaranteed work are implied.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-zinc-800/80 flex items-center justify-between gap-4">
                  <span className="text-xs text-zinc-400">
                    Client-side demo state · Server-side Param 2 embeddings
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

        {/* Learning Tracks */}
        <section id="tracks" className="border-t border-zinc-800/80">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100">
                  Fictional practice tracks in Learning Studio
                </h2>
                <p className="text-zinc-400 mt-2 text-sm sm:text-base">
                  Illustrative curriculum modules designed for Indian learners
                  at beginner and intermediate levels.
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
                  title: 'Practical Web & TypeScript Builds',
                  meta: '4 Modules · 110 min · Coding (Intermediate)',
                  detail:
                    'Accessible invoice tables, form state machines, and pure logic tests for Indian retail workflows.',
                },
                {
                  title: 'Pitch Decks, UI & Visual Design',
                  meta: '3 Modules · 75 min · Design & Decks (Beginner–Int.)',
                  detail:
                    'Clean slide hierarchy, Canva/Figma product catalogues, and WCAG contrast discipline.',
                },
                {
                  title: 'Video Editing, Teaching & Fast Documentation',
                  meta: '3 Modules · 80 min · Media & Teaching (Beginner)',
                  detail:
                    'Short-form educational reels with bilingual captions, study notes formatting, and live teaching.',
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
                    Open sample module
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SmartMatch & Fictional Demo Scope Disclosure */}
        <section
          id="outcomes"
          className="border-t border-zinc-800/80 bg-[#0C0C10]"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100 mb-8">
              SmartMatch transparency &amp; fictional demo disclosure
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 sm:p-8 rounded-xl border border-zinc-800/80 bg-[#111115]">
                <h3 className="font-display text-base font-semibold text-zinc-100">
                  BharatGen Param 2 Embedding Pipeline
                </h3>
                <p className="text-sm text-zinc-400 mt-2.5 leading-relaxed">
                  SmartMatch uses{' '}
                  <code className="font-mono text-zinc-200">param2-embedding</code>{' '}
                  as the sole AI model on the backend (secured via{' '}
                  <code className="font-mono text-zinc-200">PARAM_API_KEY</code>)
                  and ranks briefs strictly by cosine similarity. Similarity
                  scores measure vector alignment only, not accuracy or
                  probability.
                </p>
              </div>

              <div className="p-6 sm:p-8 rounded-xl border border-zinc-800/80 bg-[#111115]">
                <h3 className="font-display text-base font-semibold text-zinc-100">
                  Fictional Demo Data Notice
                </h3>
                <p className="text-sm text-zinc-400 mt-2.5 leading-relaxed">
                  All clients, organisations, INR budgets, portfolio outcomes,
                  learning tracks, and profiles in this workspace are fictional
                  demo fixtures stored locally. There are no verified clients,
                  real earnings, escrow accounts, or guaranteed jobs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Demo Digest Opt-In */}
        <section id="access" className="border-t border-zinc-800/80">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16">
            <div className="p-8 sm:p-10 rounded-xl border border-zinc-800/80 bg-[#111115] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-100">
                  Explore the Skill2Earn 3.0 workspace
                </h2>
                <p className="text-sm sm:text-base text-zinc-400 mt-2 max-w-xl">
                  Launch the interactive 8-page workspace now or preview the
                  local digest confirmation flow below.
                </p>
              </div>
              <div className="lg:col-span-5">
                {inviteSubmitted ? (
                  <div className="p-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-zinc-100">
                        Local preview confirmed
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Demo form state saved for {inviteEmail} (no external
                        email is sent).
                      </p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleInviteSubmit} noValidate>
                    <label
                      htmlFor="landing-digest-email"
                      className="block text-xs font-medium text-zinc-400 mb-2"
                    >
                      Demo digest email preview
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
                        placeholder="ananya@example.com"
                        className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                      >
                        Preview Digest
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

      {/* Footer */}
      <footer className="border-t border-zinc-800/80 py-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <span>
            Skill2Earn 3.0 · Fictional Demo Workspace · Powered solely by
            BharatGen Param 2
          </span>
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
