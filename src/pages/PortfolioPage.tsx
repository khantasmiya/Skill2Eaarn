import React, { useState } from 'react';
import { OpportunityCategory, PortfolioItem } from '../types/app';
import { MediaFrame } from '../components/MediaFrame';
import { SlideOver } from '../components/SlideOver';

interface PortfolioPageProps {
  items: PortfolioItem[];
  onAddItem: (item: Omit<PortfolioItem, 'id'>) => void;
  isAddModalOpen: boolean;
  onOpenAddModal: () => void;
  onCloseAddModal: () => void;
}

const PORTFOLIO_CATEGORIES: Array<OpportunityCategory | 'All'> = [
  'All',
  'Coding',
  'Design & Decks',
  'Video Editing',
  'Teaching',
  'Typing & Docs',
];

export function PortfolioPage({
  items,
  onAddItem,
  isAddModalOpen,
  onOpenAddModal,
  onCloseAddModal,
}: PortfolioPageProps) {
  const [filterCategory, setFilterCategory] = useState<
    OpportunityCategory | 'All'
  >('All');
  const [selectedItem, setSelectedItem] = useState<PortfolioItem | null>(null);

  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [category, setCategory] = useState<OpportunityCategory>('Coding');
  const [outcomeMetric, setOutcomeMetric] = useState('');
  const [summary, setSummary] = useState('');
  const [stackInput, setStackInput] = useState('');
  const [formError, setFormError] = useState('');

  const visibleItems =
    filterCategory === 'All'
      ? items
      : items.filter((item) => item.category === filterCategory);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !title.trim() ||
      !client.trim() ||
      !outcomeMetric.trim() ||
      !summary.trim()
    ) {
      setFormError(
        'Please fill in project title, sample client, sample outcome note, and summary.'
      );
      return;
    }

    const stack = stackInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onAddItem({
      title: title.trim(),
      client: client.trim(),
      category,
      year: '2026',
      outcomeMetric: outcomeMetric.trim(),
      summary: summary.trim(),
      stack: stack.length > 0 ? stack : ['Sample Deliverable'],
    });

    setTitle('');
    setClient('');
    setOutcomeMetric('');
    setSummary('');
    setStackInput('');
    setFormError('');
    onCloseAddModal();
  };

  return (
    <div className="space-y-6">
      <div className="px-4 py-2.5 rounded-lg border border-zinc-800/80 bg-[#111115] text-xs text-zinc-400">
        Fictional demo portfolio — sample case studies, clients, and outcome
        notes below are illustrative placeholders stored locally in your browser.
      </div>

      {/* Top Filter & Count Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="flex items-center gap-1 p-1 rounded-lg bg-[#111115] border border-zinc-800/80 overflow-x-auto max-w-full"
          role="tablist"
          aria-label="Filter portfolio by discipline"
        >
          {PORTFOLIO_CATEGORIES.map((cat) => {
            const active = filterCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-violet-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-mono text-zinc-400 tabular-nums shrink-0">
          {visibleItems.length} fictional{' '}
          {visibleItems.length === 1 ? 'case study' : 'case studies'}
        </span>
      </div>

      {/* Case Studies Grid */}
      {visibleItems.length === 0 ? (
        <div className="p-12 rounded-xl border border-zinc-800/80 bg-[#111115] text-center">
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            No sample case studies in {filterCategory}
          </h2>
          <p className="text-sm text-zinc-400 mt-1.5">
            Add a fictional project sample or switch categories to view your
            existing entries.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
          >
            Add Case Study
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleItems.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-zinc-800/80 bg-[#111115] overflow-hidden flex flex-col justify-between hover:border-zinc-700 transition-colors"
            >
              <div>
                <MediaFrame
                  src={item.imageUrl}
                  alt={item.title}
                  fallbackTitle={item.title}
                  aspectClass="aspect-[4/3]"
                  className="border-b border-zinc-800/80"
                />
                <div className="p-5">
                  <p className="text-xs text-zinc-400">
                    <span>{item.client}</span>
                    <span className="mx-1.5 text-zinc-600" aria-hidden="true">
                      ·
                    </span>
                    <span>{item.category}</span>
                    <span className="mx-1.5 text-zinc-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">{item.year}</span>
                  </p>
                  <h2 className="font-display text-base font-semibold text-zinc-100 mt-1.5">
                    {item.title}
                  </h2>
                  <p className="text-xs font-mono text-violet-400 mt-2">
                    Sample Achievement (Demo): {item.outcomeMetric}
                  </p>
                  <p className="text-sm text-zinc-400 mt-2.5 leading-relaxed line-clamp-3">
                    {item.summary}
                  </p>
                </div>
              </div>

              <div className="px-5 py-4 border-t border-zinc-800/80 flex items-center justify-between gap-3">
                <span className="text-xs text-zinc-500 truncate">
                  {item.stack.slice(0, 3).join(' · ')}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="text-xs font-medium text-violet-400 hover:text-violet-300 whitespace-nowrap shrink-0"
                >
                  Inspect
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Case Study Detail Drawer */}
      <SlideOver
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.title ?? ''}
        subtitle={
          selectedItem
            ? `${selectedItem.client} · ${selectedItem.category} · ${selectedItem.year}`
            : undefined
        }
      >
        {selectedItem && (
          <div className="space-y-6">
            <MediaFrame
              src={selectedItem.imageUrl}
              alt={selectedItem.title}
              fallbackTitle={selectedItem.title}
              aspectClass="aspect-[4/3]"
              className="rounded-lg border border-zinc-800/80"
            />

            <div className="p-4 rounded-lg bg-[#09090B] border border-zinc-800/80">
              <div className="text-xs text-zinc-500">
                Sample Outcome Note (Fictional Demo)
              </div>
              <div className="font-mono text-sm font-semibold text-violet-300 mt-1">
                {selectedItem.outcomeMetric}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                Sample Summary
              </h3>
              <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
                {selectedItem.summary}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                Tools &amp; Skills
              </h3>
              <p className="text-sm text-zinc-300 mt-1.5">
                {selectedItem.stack.join(' · ')}
              </p>
            </div>
          </div>
        )}
      </SlideOver>

      {/* Add Case Study Drawer */}
      <SlideOver
        isOpen={isAddModalOpen}
        onClose={onCloseAddModal}
        title="Add Sample Case Study (Demo)"
        subtitle="Add a fictional sample project to local browser state (no external verification)."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="port-title"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Project Title
            </label>
            <input
              id="port-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Hindi–English Course Reels & Study Deck"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="port-client"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Sample Client / Context
              </label>
              <input
                id="port-client"
                type="text"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="e.g. VidyaSetu (Sample)"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label
                htmlFor="port-category"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Skill Category
              </label>
              <select
                id="port-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as OpportunityCategory)
                }
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
              >
                <option value="Coding">Coding</option>
                <option value="Design & Decks">Design &amp; Decks</option>
                <option value="Video Editing">Video Editing</option>
                <option value="Teaching">Teaching</option>
                <option value="Typing & Docs">Typing &amp; Docs</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="port-outcome"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Sample Outcome Note
            </label>
            <input
              id="port-outcome"
              type="text"
              value={outcomeMetric}
              onChange={(e) => setOutcomeMetric(e.target.value)}
              placeholder="e.g. 12 formatted slides & study notes (sample)"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label
              htmlFor="port-stack"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Tools &amp; Skills (comma-separated)
            </label>
            <input
              id="port-stack"
              type="text"
              value={stackInput}
              onChange={(e) => setStackInput(e.target.value)}
              placeholder="Canva, PowerPoint, Premiere Pro"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label
              htmlFor="port-summary"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Project Summary
            </label>
            <textarea
              id="port-summary"
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe what you created, tools used, and what was delivered..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
            />
          </div>

          {formError && <p className="text-xs text-rose-400">{formError}</p>}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCloseAddModal}
              className="px-4 py-2 rounded-lg border border-zinc-800 text-xs font-medium text-zinc-300 hover:text-zinc-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
            >
              Save Sample Case Study
            </button>
          </div>
        </form>
      </SlideOver>
    </div>
  );
}
