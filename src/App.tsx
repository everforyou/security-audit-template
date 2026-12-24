import { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  FlaskConical,
  FolderOpen,
  LayoutDashboard,
  ListChecks,
  ShieldCheck,
} from 'lucide-react';
import { fetchWorkspace } from './lib/api';
import type { ActiveSection, WorkspaceSummary } from './types';
import { OverviewSection } from './components/OverviewSection';
import { ScopeSection } from './components/ScopeSection';
import { HypothesesSection } from './components/HypothesesSection';
import { EvidenceSection } from './components/EvidenceSection';
import { FindingsSection } from './components/FindingsSection';
import { FilesSection } from './components/FilesSection';

const NAV_ITEMS: { id: ActiveSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Checkpoint', icon: LayoutDashboard },
  { id: 'scope', label: 'Scope', icon: ShieldCheck },
  { id: 'hypotheses', label: 'Hypotheses', icon: ListChecks },
  { id: 'evidence', label: 'Evidence runs', icon: FlaskConical },
  { id: 'findings', label: 'Findings', icon: FileText },
  { id: 'files', label: 'Files', icon: FolderOpen },
];

export function App() {
  const [section, setSection] = useState<ActiveSection>('overview');
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState('README.md');
  const [selectedManifest, setSelectedManifest] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchWorkspace();
      setWorkspace(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  function handleNavigate(next: ActiveSection, filePath?: string) {
    if (filePath) setSelectedFile(filePath);
    setSection(next);
  }

  function handleOpenEvidenceManifest(manifestPath: string) {
    setSelectedManifest(manifestPath);
    setSection('evidence');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-6 h-14 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => setSection('overview')}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Security Audit Workspace
        </button>

        <nav className="hidden md:flex items-center gap-6 overflow-x-auto">
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-slate-900'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setSection('files')}
          className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
        >
          Browse files
        </button>
      </header>

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Compact sidebar for desktop + horizontal switcher on mobile */}
        <aside className="md:w-56 shrink-0 bg-white border-b md:border-b-0 md:border-r border-slate-200 px-3 py-3 md:py-5">
          <nav className="flex md:flex-col gap-1 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="flex-1 min-w-0 px-5 py-7 sm:px-8 lg:px-10 max-w-[1280px]">
          {loading ? (
            <div className="space-y-6">
              <div className="h-8 w-56 bg-slate-200/70 rounded animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((k) => (
                  <div key={k} className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse" />
                ))}
              </div>
              <div className="h-72 bg-white border border-slate-200 rounded-lg animate-pulse" />
            </div>
          ) : error || !workspace ? (
            <div className="p-6 bg-white border border-red-200 rounded-lg space-y-3">
              <p className="text-sm font-semibold text-red-900">Unable to load audit workspace</p>
              <p className="text-xs text-red-700">{error || 'Unexpected error.'}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void loadWorkspace();
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {section === 'overview' && (
                <OverviewSection workspace={workspace} onNavigate={handleNavigate} />
              )}
              {section === 'scope' && (
                <ScopeSection workspace={workspace} onRefresh={() => void loadWorkspace()} />
              )}
              {section === 'hypotheses' && (
                <HypothesesSection
                  workspace={workspace}
                  onRefresh={loadWorkspace}
                  onOpenEvidenceManifest={handleOpenEvidenceManifest}
                />
              )}
              {section === 'evidence' && (
                <EvidenceSection
                  workspace={workspace}
                  selectedManifestPath={selectedManifest}
                  onSelectManifest={setSelectedManifest}
                  onRefresh={loadWorkspace}
                />
              )}
              {section === 'findings' && (
                <FindingsSection workspace={workspace} onRefresh={loadWorkspace} />
              )}
              {section === 'files' && (
                <FilesSection
                  workspace={workspace}
                  selectedPath={selectedFile}
                  onSelectPath={setSelectedFile}
                  onRefresh={() => void loadWorkspace()}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
