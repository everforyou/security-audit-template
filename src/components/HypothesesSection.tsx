import { useState } from 'react';
import { Plus, Search, FlaskConical, X } from 'lucide-react';
import { createHypothesis, prepareEvidenceRun } from '../lib/api';
import { DocumentPane } from './DocumentPane';
import type { HypothesisRow, WorkspaceSummary } from '../types';

interface HypothesesSectionProps {
  workspace: WorkspaceSummary;
  onRefresh: () => Promise<void>;
  onOpenEvidenceManifest: (manifestPath: string) => void;
}

const STATUS_FILTERS = [
  'all',
  'untested',
  'investigating',
  'reproduced',
  'confirmed',
  'disproven',
  'blocked',
  'deferred',
  'out of scope',
];

function statusTextTone(status: string): string {
  const s = status.toLowerCase();
  if (s === 'confirmed') return 'text-red-700 font-medium';
  if (s === 'reproduced') return 'text-amber-700 font-medium';
  if (s === 'investigating') return 'text-sky-700 font-medium';
  if (s === 'disproven') return 'text-emerald-700';
  if (s === 'blocked') return 'text-slate-500';
  return 'text-slate-700';
}

export function HypothesesSection({
  workspace,
  onRefresh,
  onOpenEvidenceManifest,
}: HypothesesSectionProps) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    workspace.hypotheses[0]?.id ?? null
  );
  const [showCreate, setShowCreate] = useState(false);
  const [viewMode, setViewMode] = useState<'dossier' | 'poc' | 'index'>('dossier');

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('High');
  const [component, setComponent] = useState('');
  const [authIds, setAuthIds] = useState('AUTH-002');
  const [initPoc, setInitPoc] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [runningFor, setRunningFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = workspace.hypotheses.filter((row) => {
    const matchesStatus =
      filter === 'all' || row.technicalStatus.toLowerCase() === filter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      row.id.toLowerCase().includes(q) ||
      row.component.toLowerCase().includes(q) ||
      row.nextAction.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const selected: HypothesisRow | undefined =
    workspace.hypotheses.find((h) => h.id === selectedId) ?? filtered[0];

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await createHypothesis({
        title: title.trim(),
        priority,
        component: component.trim() || 'Core component',
        authIds: authIds.trim() || 'AUTH-002',
        initPoc,
      });
      setTitle('');
      setComponent('');
      setShowCreate(false);
      await onRefresh();
      setSelectedId(created.id);
      setViewMode('dossier');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create hypothesis.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePrepareRun(hypothesisId: string) {
    setRunningFor(hypothesisId);
    setError(null);
    try {
      const created = await prepareEvidenceRun(hypothesisId);
      await onRefresh();
      onOpenEvidenceManifest(created.manifestPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to prepare run manifest.');
    } finally {
      setRunningFor(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Hypothesis queue
          </h1>
          <p className="text-sm text-slate-600">
            Permanent-ID candidates tracked in{' '}
            <span className="font-mono text-xs text-slate-800">research/hypotheses.md</span>{' '}
            with one dossier per ID.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'index' ? 'dossier' : 'index')}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap transition-colors"
          >
            {viewMode === 'index' ? 'Back to queue' : 'Edit index file'}
          </button>
          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap transition-colors"
          >
            {showCreate ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showCreate ? 'Cancel' : `New ${workspace.nextHypothesisId}`}
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
          {error}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Create candidate {workspace.nextHypothesisId}
            </h2>
            <span className="text-xs text-slate-500">
              Copies template to research/hypotheses/{workspace.nextHypothesisId}.md
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <label className="md:col-span-6 space-y-1.5">
              <span className="block text-xs font-medium text-slate-700">Title / claim</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Missing caller check on state update"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
              />
            </label>

            <label className="md:col-span-3 space-y-1.5">
              <span className="block text-xs font-medium text-slate-700">Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </label>

            <label className="md:col-span-3 space-y-1.5">
              <span className="block text-xs font-medium text-slate-700">Authorization IDs</span>
              <input
                type="text"
                value={authIds}
                onChange={(e) => setAuthIds(e.target.value)}
                placeholder="AUTH-002"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
              />
            </label>

            <label className="md:col-span-8 space-y-1.5">
              <span className="block text-xs font-medium text-slate-700">
                Component / entry point
              </span>
              <input
                type="text"
                value={component}
                onChange={(e) => setComponent(e.target.value)}
                placeholder="api/handler.ts — POST /transfer"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
              />
            </label>

            <div className="md:col-span-4 flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={initPoc}
                  onChange={(e) => setInitPoc(e.target.checked)}
                  className="rounded border-slate-300 text-slate-900 focus:ring-sky-600"
                />
                Initialize poc/{workspace.nextHypothesisId}/README.md
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !title.trim()}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create hypothesis'}
            </button>
          </div>
        </form>
      )}

      {viewMode === 'index' ? (
        <DocumentPane
          path="research/hypotheses.md"
          defaultMode="edit"
          onSaved={() => {
            void onRefresh();
          }}
        />
      ) : (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
                {STATUS_FILTERS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFilter(st)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap shrink-0 transition-colors ${
                      filter === st
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-64 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by ID or claim"
                  aria-label="Filter hypotheses"
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm font-medium text-slate-900">
                  {workspace.hypotheses.length === 0
                    ? 'No hypotheses recorded yet'
                    : 'No hypotheses match the current filter'}
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {workspace.hypotheses.length === 0
                    ? 'Add code-grounded candidates from your architecture review. Each candidate gets a permanent ID and its own dossier file.'
                    : 'Try clearing the search term or switching back to all statuses.'}
                </p>
                {workspace.hypotheses.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setShowCreate(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create {workspace.nextHypothesisId}
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">ID</th>
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Priority</th>
                      <th className="py-2.5 px-4 font-semibold">Component / claim</th>
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Novelty</th>
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Eligibility</th>
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap text-right">
                        Runs
                      </th>
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((row) => {
                      const isSelected = selected?.id === row.id;
                      return (
                        <tr
                          key={row.id}
                          onClick={() => {
                            setSelectedId(row.id);
                            setViewMode('dossier');
                          }}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                            {row.id}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                            {row.priority}
                          </td>
                          <td className="py-2.5 px-4 text-slate-900 min-w-[240px]">
                            {row.component}
                          </td>
                          <td className={`py-2.5 px-4 whitespace-nowrap ${statusTextTone(row.technicalStatus)}`}>
                            {row.technicalStatus}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                            {row.novelty}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                            {row.eligibility}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {row.runCount}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handlePrepareRun(row.id);
                              }}
                              disabled={runningFor === row.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 disabled:opacity-50"
                            >
                              <FlaskConical className="w-3 h-3" />
                              {runningFor === row.id ? 'Creating...' : 'New run'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {selected && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-sm font-semibold text-slate-900 font-mono">
                    {selected.id}
                  </h2>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
                    <button
                      type="button"
                      onClick={() => setViewMode('dossier')}
                      className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap ${
                        viewMode === 'dossier'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Dossier
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('poc')}
                      disabled={!selected.hasPoc}
                      className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
                        viewMode === 'poc'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      PoC README
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handlePrepareRun(selected.id)}
                  disabled={runningFor === selected.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap disabled:opacity-50"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  {runningFor === selected.id ? 'Preparing...' : 'Prepare evidence run'}
                </button>
              </div>

              {selected.hasDossier || (viewMode === 'poc' && selected.hasPoc) ? (
                <DocumentPane
                  path={viewMode === 'poc' ? selected.pocPath : selected.dossierPath}
                  defaultMode="preview"
                  onSaved={() => {
                    void onRefresh();
                  }}
                />
              ) : (
                <div className="p-6 bg-white border border-slate-200 rounded-lg text-xs text-slate-600">
                  No dossier file exists yet at <span className="font-mono">{selected.dossierPath}</span>.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
