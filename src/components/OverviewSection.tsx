import { ArrowRight } from 'lucide-react';
import type { ActiveSection, WorkspaceSummary } from '../types';

interface OverviewSectionProps {
  workspace: WorkspaceSummary;
  onNavigate: (section: ActiveSection, filePath?: string) => void;
}

function cleanTodo(val: string): string {
  const trimmed = val.trim();
  if (!trimmed || trimmed === 'TODO' || trimmed === 'TODO / none' || trimmed === 'TODO / none yet') {
    return 'Not recorded yet';
  }
  return trimmed;
}

function authStatusTone(status: string): string {
  const lower = status.toLowerCase();
  if (lower.includes('prohibited')) return 'text-red-700';
  if (lower.includes('allowed')) return 'text-emerald-700';
  if (lower.includes('conditional')) return 'text-amber-700';
  return 'text-slate-600';
}

function authStatusLabel(status: string): string {
  const lower = status.toLowerCase();
  if (lower.includes('prohibited')) return 'Prohibited';
  if (lower.includes('allowed')) return 'Allowed';
  if (lower.includes('conditional')) return 'Conditional';
  if (lower.includes('pending')) return 'Pending';
  return 'Not applicable';
}

export function OverviewSection({ workspace, onNavigate }: OverviewSectionProps) {
  const confirmedCount = workspace.findings.filter(
    (f) => f.findingStatus.toLowerCase() === 'confirmed'
  ).length;
  const unresolvedCount = workspace.hypotheses.filter((h) => {
    const s = h.technicalStatus.toLowerCase();
    return s === 'untested' || s === 'investigating' || s === 'reproduced';
  }).length;
  const preparedRuns = workspace.evidenceRuns.filter(
    (r) => r.executionStatus.toLowerCase() === 'prepared'
  ).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            Template v{workspace.version}
            <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
            Scope status: {workspace.scopeStatus}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Audit checkpoint
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Manage engagement authorization, code-grounded hypotheses, immutable evidence runs, and validated findings directly from the repository files.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('scope')}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap transition-colors"
          >
            Review scope
          </button>
          <button
            type="button"
            onClick={() => onNavigate('hypotheses')}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap transition-colors"
          >
            Open queue
          </button>
        </div>
      </div>

      {/* Flat single-elevation metrics grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-lg bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Hypotheses</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {workspace.hypotheses.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {unresolvedCount} unresolved
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Evidence runs</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {workspace.evidenceRuns.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {preparedRuns} prepared
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Validated findings</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {workspace.findings.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {confirmedCount} confirmed
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Local test modes</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {workspace.localTestingTechniques.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Enabled under AUTH-002
          </p>
        </div>
      </div>

      {/* Main two-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Resume checkpoint</h2>
            <button
              type="button"
              onClick={() => onNavigate('files', 'research/STATUS.md')}
              className="flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap"
            >
              Edit STATUS.md
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <dl className="divide-y divide-slate-100">
            {workspace.checkpointFields.map((field) => {
              const display = cleanTodo(field.value);
              const isEmpty = display === 'Not recorded yet';
              return (
                <div
                  key={field.label}
                  className="px-5 py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4"
                >
                  <dt className="sm:col-span-5 text-xs font-medium text-slate-600">
                    {field.label}
                  </dt>
                  <dd
                    className={`sm:col-span-7 text-xs ${
                      isEmpty ? 'text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {display}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Activity permissions</h2>
            <button
              type="button"
              onClick={() => onNavigate('scope')}
              className="flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap"
            >
              Full matrix
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {workspace.authMatrix.map((row) => (
              <div key={row.id} className="px-5 py-2.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="font-mono text-xs font-medium text-slate-900 mr-2">
                    {row.id}
                  </span>
                  <span className="text-xs text-slate-600 truncate">{row.activity}</span>
                </div>
                <span
                  className={`text-xs font-medium shrink-0 ${authStatusTone(row.status)}`}
                >
                  {authStatusLabel(row.status)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Quick jump to core scaffold docs */}
      <section className="border-t border-slate-200 pt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-900">Core audit documents</h2>
          <button
            type="button"
            onClick={() => onNavigate('files', 'research/architecture.md')}
            className="text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap"
          >
            Browse all files
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Architecture map',
              path: 'research/architecture.md',
              detail: `${workspace.attackSurface.length} surface row(s) recorded`,
            },
            {
              title: 'Known issues',
              path: 'research/known-issues.md',
              detail: 'Prior art and duplicate screening',
            },
            {
              title: 'Session log',
              path: 'research/SESSION_LOG.md',
              detail: `${workspace.sessionEntries.length} session entry(s)`,
            },
            {
              title: 'Submission template',
              path: 'reports/SUBMISSION_TEMPLATE.md',
              detail: 'Private report structure',
            },
          ].map((doc) => (
            <button
              key={doc.path}
              type="button"
              onClick={() => onNavigate('files', doc.path)}
              className="text-left p-4 bg-white border border-slate-200 rounded-lg hover:border-slate-400 transition-colors"
            >
              <p className="text-sm font-medium text-slate-900">{doc.title}</p>
              <p className="mt-1 font-mono text-[11px] text-slate-500 truncate">{doc.path}</p>
              <p className="mt-2 text-xs text-slate-600">{doc.detail}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
