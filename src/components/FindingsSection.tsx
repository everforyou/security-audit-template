import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { createFinding } from '../lib/api';
import { DocumentPane } from './DocumentPane';
import type { WorkspaceSummary } from '../types';

interface FindingsSectionProps {
  workspace: WorkspaceSummary;
  onRefresh: () => Promise<void>;
}

export function FindingsSection({ workspace, onRefresh }: FindingsSectionProps) {
  const [tab, setTab] = useState<'register' | 'report'>('register');
  const [selectedDossier, setSelectedDossier] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [severity, setSeverity] = useState('High');
  const [status, setStatus] = useState('Reproduced');
  const [hypothesisId, setHypothesisId] = useState(
    workspace.hypotheses[0]?.id || ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await createFinding({
        title: title.trim(),
        author: author.trim() || 'TODO',
        severity,
        status,
        hypothesisId: hypothesisId.trim().toUpperCase(),
      });
      setTitle('');
      setShowCreate(false);
      await onRefresh();
      setSelectedDossier(created.dossierPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create finding.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Findings and reports
          </h1>
          <p className="text-sm text-slate-600">
            Validated finding register (<span className="font-mono text-xs text-slate-800">findings/README.md</span>) and private submission template.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center p-1 bg-slate-200/70 rounded-md">
            <button
              type="button"
              onClick={() => setTab('register')}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
                tab === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => setTab('report')}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
                tab === 'report'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Submission template
            </button>
          </div>

          {tab === 'register' && (
            <button
              type="button"
              onClick={() => setShowCreate((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap"
            >
              {showCreate ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {showCreate ? 'Cancel' : `New ${workspace.nextFindingId}`}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
          {error}
        </div>
      )}

      {tab === 'report' ? (
        <DocumentPane
          path="reports/SUBMISSION_TEMPLATE.md"
          defaultMode="preview"
          onSaved={() => {
            void onRefresh();
          }}
        />
      ) : (
        <div className="space-y-6">
          {showCreate && (
            <form
              onSubmit={handleCreate}
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
            >
              <h2 className="text-sm font-semibold text-slate-900">
                Register finding {workspace.nextFindingId}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <label className="md:col-span-6 space-y-1.5">
                  <span className="block text-xs font-medium text-slate-700">Title</span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Unauthorized balance update via replay"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
                  />
                </label>

                <label className="md:col-span-3 space-y-1.5">
                  <span className="block text-xs font-medium text-slate-700">Author login</span>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="github-handle"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
                  />
                </label>

                <label className="md:col-span-3 space-y-1.5">
                  <span className="block text-xs font-medium text-slate-700">Related H-###</span>
                  <input
                    type="text"
                    value={hypothesisId}
                    onChange={(e) => setHypothesisId(e.target.value)}
                    placeholder="H-001"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
                  />
                </label>

                <label className="md:col-span-3 space-y-1.5">
                  <span className="block text-xs font-medium text-slate-700">Severity</span>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                    <option value="Informational">Informational</option>
                  </select>
                </label>

                <label className="md:col-span-3 space-y-1.5">
                  <span className="block text-xs font-medium text-slate-700">Finding status</span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Reproduced">Reproduced</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Fixed">Fixed</option>
                    <option value="Closed">Closed</option>
                  </select>
                </label>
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
                  {submitting ? 'Creating...' : 'Create finding'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {workspace.findings.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <p className="text-sm font-medium text-slate-900">
                  No validated findings yet
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Promote demonstrated hypotheses here once evidence proves a security-boundary violation.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">ID</th>
                      <th className="py-2.5 px-4 font-semibold">Title</th>
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Severity</th>
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Novelty</th>
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Eligibility</th>
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Submission</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {workspace.findings.map((finding) => {
                      const dossierPath = `findings/${finding.dossier}`;
                      return (
                        <tr
                          key={finding.id}
                          onClick={() => setSelectedDossier(dossierPath)}
                          className={`cursor-pointer transition-colors ${
                            selectedDossier === dossierPath
                              ? 'bg-sky-50/80'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                            {finding.id}
                          </td>
                          <td className="py-2.5 px-4 text-slate-900 min-w-[200px]">
                            {finding.title}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                            {finding.findingStatus}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                            {finding.severity}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                            {finding.novelty}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                            {finding.eligibility}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                            {finding.submissionStatus}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {selectedDossier && (
            <DocumentPane
              path={selectedDossier}
              defaultMode="preview"
              onSaved={() => {
                void onRefresh();
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
