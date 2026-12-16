import { useState } from 'react';
import { CheckCircle2, Circle, Clock } from 'lucide-react';
import { LearningTrack, PageId } from '../types/app';
import {
  calculateOverallStudioProgress,
  calculateTrackProgress,
} from '../utils/workspaceLogic';

interface StudioPageProps {
  tracks: LearningTrack[];
  completedLessonIds: string[];
  onToggleLesson: (lessonId: string) => void;
  onNavigate: (page: PageId) => void;
}

export function StudioPage({
  tracks,
  completedLessonIds,
  onToggleLesson,
  onNavigate,
}: StudioPageProps) {
  const [selectedTrackId, setSelectedTrackId] = useState(tracks[0]?.id ?? '');
  const activeTrack =
    tracks.find((t) => t.id === selectedTrackId) ?? tracks[0];

  const [selectedLessonId, setSelectedLessonId] = useState(
    activeTrack?.lessons[0]?.id ?? ''
  );

  const activeLesson =
    activeTrack?.lessons.find((l) => l.id === selectedLessonId) ??
    activeTrack?.lessons[0];

  const overall = calculateOverallStudioProgress(tracks, completedLessonIds);
  const trackProgress = activeTrack
    ? calculateTrackProgress(activeTrack, completedLessonIds)
    : { completed: 0, total: 0, percentage: 0 };

  const handleSelectTrack = (track: LearningTrack) => {
    setSelectedTrackId(track.id);
    setSelectedLessonId(track.lessons[0]?.id ?? '');
  };

  if (!activeTrack || !activeLesson) {
    return null;
  }

  const isLessonComplete = completedLessonIds.includes(activeLesson.id);

  return (
    <div className="space-y-6">
      <div className="px-4 py-2.5 rounded-lg border border-zinc-800/80 bg-[#111115] text-xs text-zinc-400">
        Fictional demo curriculum — sample learning tracks, mentors, and
        completion progress are stored locally in your browser.
      </div>

      {/* Overall Studio Summary Bar */}
      <div className="p-5 sm:p-6 rounded-xl border border-zinc-800/80 bg-[#111115] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-zinc-100">
            Skill Readiness Curriculum (Demo)
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Practice core deliverables across coding, decks, video editing, and
            teaching tracks.
          </p>
        </div>
        <div className="sm:text-right shrink-0">
          <div className="font-mono text-xl font-semibold text-zinc-100 tabular-nums">
            {overall.percentage}% Overall
          </div>
          <div className="text-xs text-zinc-400 font-mono tabular-nums">
            {overall.completed} of {overall.total} lessons completed
          </div>
        </div>
      </div>

      {/* Track Tabs */}
      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Learning tracks"
      >
        {tracks.map((track) => {
          const isSelected = track.id === activeTrack.id;
          const prog = calculateTrackProgress(track, completedLessonIds);
          return (
            <button
              key={track.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectTrack(track)}
              className={`px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-2.5 ${
                isSelected
                  ? 'bg-violet-600/15 border-violet-500/40 text-violet-200'
                  : 'bg-[#111115] border-zinc-800/80 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700'
              }`}
            >
              <span>{track.title}</span>
              <span className="font-mono text-xs tabular-nums text-zinc-400">
                {prog.percentage}%
              </span>
            </button>
          );
        })}
      </div>

      {/* Two-Column Curriculum + Active Lesson Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Module Syllabus */}
        <section className="lg:col-span-5 rounded-xl border border-zinc-800/80 bg-[#111115] overflow-hidden">
          <div className="p-5 border-b border-zinc-800/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-zinc-400">
                {activeTrack.category} · {activeTrack.level}
              </span>
              <span className="font-mono text-xs text-violet-400 tabular-nums">
                {trackProgress.completed}/{trackProgress.total} done
              </span>
            </div>
            <h3 className="font-display text-base font-semibold text-zinc-100 mt-1.5">
              {activeTrack.title}
            </h3>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              Instructor: {activeTrack.instructor}
            </p>
            <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-violet-600 transition-all duration-200"
                style={{ width: `${trackProgress.percentage}%` }}
              />
            </div>
          </div>

          <div className="divide-y divide-zinc-800/60">
            {activeTrack.lessons.map((lesson, index) => {
              const done = completedLessonIds.includes(lesson.id);
              const selected = lesson.id === activeLesson.id;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setSelectedLessonId(lesson.id)}
                  className={`w-full px-5 py-4 text-left flex items-start gap-3 transition-colors ${
                    selected ? 'bg-zinc-900/90' : 'hover:bg-zinc-900/40'
                  }`}
                >
                  {done ? (
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        selected ? 'text-violet-400' : 'text-zinc-600'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-medium ${
                        selected ? 'text-zinc-100' : 'text-zinc-300'
                      }`}
                    >
                      0{index + 1}. {lesson.title}
                    </div>
                    <div className="text-xs text-zinc-500 mt-1 font-mono tabular-nums">
                      {lesson.durationMinutes} min ·{' '}
                      {done ? 'Completed' : 'Pending'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Active Lesson Workspace */}
        <section className="lg:col-span-7 rounded-xl border border-zinc-800/80 bg-[#111115] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-zinc-800/80">
            <div>
              <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
                <Clock className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                <span className="tabular-nums">
                  {activeLesson.durationMinutes} minutes
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeTrack.category}</span>
              </div>
              <h3 className="font-display text-xl font-bold text-zinc-100 mt-2">
                {activeLesson.title}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => onToggleLesson(activeLesson.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isLessonComplete
                  ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                  : 'bg-violet-600 hover:bg-violet-500 text-white'
              }`}
            >
              {isLessonComplete ? 'Completed' : 'Mark Lesson Complete'}
            </button>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-zinc-100">
              Lesson Briefing
            </h4>
            <p className="text-sm text-zinc-300 mt-2 leading-relaxed">
              {activeLesson.summary}
            </p>
          </div>

          <div className="p-5 rounded-lg bg-[#09090B] border border-zinc-800/80">
            <h4 className="text-sm font-semibold text-zinc-100">
              Practical Deliverable
            </h4>
            <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">
              {activeLesson.deliverable}
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-zinc-500">
              Add completed practice deliverables as sample case studies in your
              local Portfolio view.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('portfolio')}
              className="text-xs font-medium text-violet-400 hover:text-violet-300 whitespace-nowrap"
            >
              Attach to Portfolio
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
