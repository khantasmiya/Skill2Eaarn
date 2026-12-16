import React, { useState } from 'react';
import { Award, Check, MapPin, Plus, X } from 'lucide-react';
import { UserProfile } from '../types/app';
import { formatCurrency } from '../utils/workspaceLogic';
import { MediaFrame } from '../components/MediaFrame';

interface ProfilePageProps {
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
}

export function ProfilePage({ profile, onUpdateProfile }: ProfilePageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [newSkill, setNewSkill] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleToggleEdit = () => {
    if (isEditing) {
      onUpdateProfile(draft);
      setIsEditing(false);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    } else {
      setDraft(profile);
      setIsEditing(true);
      setSavedNotice(false);
    }
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSkill.trim();
    if (!cleaned || draft.skills.includes(cleaned)) {
      return;
    }
    setDraft({ ...draft, skills: [...draft.skills, cleaned] });
    setNewSkill('');
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setDraft({
      ...draft,
      skills: draft.skills.filter((s) => s !== skillToRemove),
    });
  };

  const current = isEditing ? draft : profile;

  return (
    <div className="space-y-6">
      <div className="px-4 py-2.5 rounded-lg border border-zinc-800/80 bg-[#111115] text-xs text-zinc-400">
        Illustrative demo profile — skills and bio here are used as the query
        text for BharatGen Param 2 semantic matching.
      </div>

      {/* Header Card */}
      <section className="p-6 sm:p-8 rounded-xl border border-zinc-800/80 bg-[#111115]">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <MediaFrame
              src={current.avatarUrl}
              alt={current.name}
              fallbackTitle={current.name}
              aspectClass="aspect-square"
              className="w-20 h-20 rounded-xl border border-zinc-800 shrink-0"
            />

            <div className="space-y-1.5">
              {isEditing ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="profile-name"
                      className="block text-xs text-zinc-400 mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      value={draft.name}
                      onChange={(e) =>
                        setDraft({ ...draft, name: e.target.value })
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-role"
                      className="block text-xs text-zinc-400 mb-1"
                    >
                      Headline Role
                    </label>
                    <input
                      id="profile-role"
                      type="text"
                      value={draft.role}
                      onChange={(e) =>
                        setDraft({ ...draft, role: e.target.value })
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="font-display text-2xl font-bold text-zinc-100">
                    {current.name}
                  </h2>
                  <p className="text-sm font-medium text-violet-400">
                    {current.role}
                  </p>
                </>
              )}

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400 pt-1">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                  {current.location}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {formatCurrency(current.hourlyRateUsd)}/hr base rate
                </span>
                <span aria-hidden="true">·</span>
                <span>{current.availability}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isEditing && (
              <button
                type="button"
                onClick={() => {
                  setDraft(profile);
                  setIsEditing(false);
                }}
                className="px-3.5 py-2 rounded-lg border border-zinc-800 text-xs font-medium text-zinc-300 hover:text-zinc-100"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleEdit}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              {isEditing ? 'Save Profile' : 'Edit Profile'}
            </button>
          </div>
        </div>

        {savedNotice && (
          <div className="mt-4 px-3.5 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 inline-flex items-center gap-2">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            Profile details updated across your workspace.
          </div>
        )}

        {/* Availability & Rate Quick Controls when editing */}
        {isEditing && (
          <div className="mt-6 pt-6 border-t border-zinc-800/80 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="profile-location"
                className="block text-xs font-medium text-zinc-400 mb-1.5"
              >
                Location & Timezone
              </label>
              <input
                id="profile-location"
                type="text"
                value={draft.location}
                onChange={(e) =>
                  setDraft({ ...draft, location: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label
                htmlFor="profile-rate"
                className="block text-xs font-medium text-zinc-400 mb-1.5"
              >
                Hourly Benchmark (USD)
              </label>
              <input
                id="profile-rate"
                type="number"
                min={25}
                max={500}
                value={draft.hourlyRateUsd}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    hourlyRateUsd: Number(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-zinc-800 text-sm font-mono text-zinc-100 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label
                htmlFor="profile-availability"
                className="block text-xs font-medium text-zinc-400 mb-1.5"
              >
                Availability Status
              </label>
              <select
                id="profile-availability"
                value={draft.availability}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    availability: e.target.value as UserProfile['availability'],
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
              >
                <option value="Open to Sprints">Open to Sprints</option>
                <option value="Booked Until Jan">Booked Until Jan</option>
                <option value="Advisory Only">Advisory Only</option>
              </select>
            </div>
          </div>
        )}
      </section>

      {/* Bio + Skills Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 p-6 rounded-xl border border-zinc-800/80 bg-[#111115] space-y-5">
          <div>
            <h3 className="font-display text-base font-semibold text-zinc-100">
              Contributor Summary
            </h3>
            {isEditing ? (
              <textarea
                rows={4}
                aria-label="Contributor summary bio"
                value={draft.bio}
                onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                className="mt-2.5 w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
              />
            ) : (
              <p className="text-sm text-zinc-300 mt-2.5 leading-relaxed">
                {current.bio}
              </p>
            )}
          </div>

          <div className="pt-5 border-t border-zinc-800/80">
            <h3 className="font-display text-base font-semibold text-zinc-100 mb-3">
              Work History
            </h3>
            <div className="space-y-4">
              {current.experience.map((exp) => (
                <div
                  key={exp.id}
                  className="pb-4 border-b border-zinc-800/60 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="text-sm font-semibold text-zinc-100">
                      {exp.role} · {exp.company}
                    </div>
                    <div className="text-xs font-mono text-zinc-400">
                      {exp.period}
                    </div>
                  </div>
                  <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">
                    {exp.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-xl border border-zinc-800/80 bg-[#111115]">
            <h3 className="font-display text-base font-semibold text-zinc-100">
              Core Capabilities
            </h3>
            {isEditing ? (
              <div className="mt-3 space-y-3">
                <form onSubmit={handleAddSkill} className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    placeholder="Add skill..."
                    aria-label="Add a capability skill"
                    className="flex-1 px-3 py-2 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                  />
                  <button
                    type="submit"
                    aria-label="Add skill"
                    className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </form>
                <div className="flex flex-wrap gap-2">
                  {draft.skills.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-800 bg-[#09090B] text-xs text-zinc-300 hover:border-rose-500/40 hover:text-rose-300"
                    >
                      <span>{skill}</span>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-zinc-300 mt-3 leading-relaxed">
                {current.skills.join(' · ')}
              </p>
            )}
          </div>

          <div className="p-6 rounded-xl border border-zinc-800/80 bg-[#111115]">
            <h3 className="font-display text-base font-semibold text-zinc-100 mb-3">
              Sample Track Records
            </h3>
            <div className="space-y-3">
              {current.credentials.map((cred) => (
                <div
                  key={cred.id}
                  className="flex items-start gap-3 py-2 border-b border-zinc-800/60 last:border-b-0"
                >
                  <Award
                    className="w-4 h-4 text-violet-400 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-sm font-medium text-zinc-100">
                      {cred.title}
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {cred.issuer} · {cred.issuedDate}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
