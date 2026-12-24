import { useState } from 'react';
import { DocumentPane } from './DocumentPane';
import type { WorkspaceSummary } from '../types';

interface ScopeSectionProps {
  workspace: WorkspaceSummary;
  onRefresh: () => void;
}

function parseStatusLabel(raw: string): { label: string; tone: string } {
  const lower = raw.toLowerCase();
  if (lower.includes('prohibited')) return { label: 'Prohibited', tone: 'text-red-700' };
  if (lower.includes('allowed')) return { label: 'Allowed', tone: 'text-emerald-700' };
  if (lower.includes('conditional')) return { label: 'Conditional', tone: 'text-amber-700' };
  if (lower.includes('pending')) return { label: 'Pending', tone: 'text-slate-700' };
  return { label: 'Not applicable', tone: 'text-slate-500' };
}

function cleanMarkdownInline(text: string): string {
  return text.replaceAll('`', '').replaceAll('**', '');
}

export function ScopeSection({ workspace, onRefresh }: ScopeSectionProps) {
  const [tab, setTab] = useState<'matrix' | 'document'>('matrix');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Scope and authorization
          </h1>
          <p className="text-sm text-slate-600">
            Single source of truth for target identity, exclusions, and per-activity AUTH record rules from{' '}
            <span className="font-mono text-xs text-slate-800">SCOPE.md</span>.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-md self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('matrix')}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
              tab === 'matrix'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Authorization matrix
          </button>
          <button
            type="button"
            onClick={() => setTab('document')}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
              tab === 'document'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Edit SCOPE.md
          </button>
        </div>
      </div>

      {tab === 'matrix' ? (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Activity authorization matrix
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap">ID</th>
                    <th className="py-2.5 px-4 font-semibold">Activity and environment</th>
                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                    <th className="py-2.5 px-4 font-semibold">Exact asset / version</th>
                    <th className="py-2.5 px-4 font-semibold">Limits and stop rules</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.authMatrix.map((row) => {
                    const parsed = parseStatusLabel(row.status);
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70 align-top">
                        <td className="py-3 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">
                          {row.id}
                        </td>
                        <td className="py-3 px-4 text-slate-800 min-w-[220px]">
                          {cleanMarkdownInline(row.activity)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`font-medium ${parsed.tone}`}>{parsed.label}</span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 min-w-[160px]">
                          {cleanMarkdownInline(row.exactAsset)}
                        </td>
                        <td className="py-3 px-4 text-slate-600 min-w-[200px]">
                          {cleanMarkdownInline(row.limitsAndCleanup)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="text-sm font-semibold text-slate-900">
                Enabled local testing techniques
              </h2>
              <span className="text-xs font-mono text-slate-500">AUTH-002</span>
            </div>
            <dl className="divide-y divide-slate-100">
              {workspace.localTestingTechniques.map((item) => (
                <div
                  key={item.label}
                  className="px-5 py-3 grid grid-cols-1 md:grid-cols-12 gap-1 md:gap-4"
                >
                  <dt className="md:col-span-4 text-xs font-medium text-slate-900">
                    {item.label}
                  </dt>
                  <dd className="md:col-span-8 text-xs text-slate-600">
                    {cleanMarkdownInline(item.value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Engagement and authoritative sources
              </h2>
            </div>
            <dl className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 border-collapse">
              {workspace.scopeFields.map((field) => (
                <div
                  key={field.label}
                  className="px-5 py-3 border-b border-slate-100 flex flex-col gap-0.5"
                >
                  <dt className="text-xs font-medium text-slate-500">{field.label}</dt>
                  <dd className="text-xs text-slate-900 break-words">
                    {field.value === 'TODO' ? (
                      <span className="text-slate-400">Not recorded yet</span>
                    ) : (
                      cleanMarkdownInline(field.value)
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      ) : (
        <DocumentPane path="SCOPE.md" defaultMode="edit" onSaved={onRefresh} />
      )}
    </div>
  );
}
