import { useEffect, useState } from 'react';
import { FlaskConical, Lock } from 'lucide-react';
import { prepareEvidenceRun } from '../lib/api';
import { DocumentPane } from './DocumentPane';
import type { WorkspaceSummary } from '../types';

interface EvidenceSectionProps {
  workspace: WorkspaceSummary;
  selectedManifestPath: string | null;
  onSelectManifest: (path: string | null) => void;
  onRefresh: () => Promise<void>;
}

export function EvidenceSection({
  workspace,
  selectedManifestPath,
  onSelectManifest,
  onRefresh,
}: EvidenceSectionProps) {
  const [hypothesisId, setHypothesisId] = useState(
    workspace.hypotheses[0]?.id || 'H-001'
  );
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedManifestPath && workspace.evidenceRuns.length > 0) {
      onSelectManifest(workspace.evidenceRuns[0].manifestPath);
    }
  }, [selectedManifestPath, workspace.evidenceRuns, onSelectManifest]);

  async function handlePrepare(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = hypothesisId.trim().toUpperCase();
    if (!/^H-\d{3}$/.test(cleaned)) {
      setError('Hypothesis ID must match H-001 format.');
      return;
    }

    setCreating(true);
    setError(null);
    try {
      const created = await prepareEvidenceRun(cleaned);
      await onRefresh();
      onSelectManifest(created.manifestPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to prepare run manifest.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Evidence runs
          </h1>
          <p className="text-sm text-slate-600">
            Prepare unique UTC manifest folders via{' '}
            <span className="font-mono text-xs text-slate-800">
              scripts/new-evidence-run.sh
            </span>
            . Completed manifests are locked against edits.
          </p>
        </div>

        <form onSubmit={handlePrepare} className="flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={hypothesisId}
            onChange={(e) => setHypothesisId(e.target.value)}
            placeholder="H-001"
            pattern="H-[0-9]{3}"
            aria-label="Hypothesis ID for new evidence run"
            className="w-28 px-3 py-2 text-xs font-mono border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
          />
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap transition-colors"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            {creating ? 'Preparing...' : 'Prepare manifest'}
          </button>
        </form>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
          {error}
        </div>
      )}

      {workspace.evidenceRuns.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900">No evidence runs prepared yet</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Enter a hypothesis ID such as <span className="font-mono">H-001</span> above and select{' '}
            <strong>Prepare manifest</strong> to run the local helper script and generate a timestamped run record.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
              <h2 className="text-xs font-semibold text-slate-700">
                Recorded runs ({workspace.evidenceRuns.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {workspace.evidenceRuns.map((run) => {
                const isSelected = selectedManifestPath === run.manifestPath;
                return (
                  <button
                    key={run.manifestPath}
                    type="button"
                    onClick={() => onSelectManifest(run.manifestPath)}
                    className={`w-full text-left px-4 py-3 space-y-1 transition-colors ${
                      isSelected ? 'bg-sky-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-900 truncate">
                        {run.runId}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] font-medium text-slate-600 shrink-0">
                        {run.immutable && <Lock className="w-3 h-3 text-amber-700" />}
                        {run.executionStatus}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-mono">{run.hypothesisId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{run.artifactCount} artifact(s)</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8">
            {selectedManifestPath ? (
              <DocumentPane
                path={selectedManifestPath}
                defaultMode="edit"
                onSaved={() => {
                  void onRefresh();
                }}
              />
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-xs text-slate-500">
                Select a run manifest to inspect or update it.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
