import { useState } from 'react';
import { ChevronDown, ChevronRight, FileText, Folder } from 'lucide-react';
import { DocumentPane } from './DocumentPane';
import type { FileNode, WorkspaceSummary } from '../types';

interface FilesSectionProps {
  workspace: WorkspaceSummary;
  selectedPath: string;
  onSelectPath: (path: string) => void;
  onRefresh: () => void;
}

function FileTreeBranch({
  nodes,
  selectedPath,
  onSelect,
  depth = 0,
}: {
  nodes: FileNode[];
  selectedPath: string;
  onSelect: (path: string) => void;
  depth?: number;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    research: true,
    evidence: true,
    findings: true,
    poc: true,
    reports: true,
    scripts: true,
  });

  return (
    <ul className="space-y-0.5">
      {nodes.map((node) => {
        const isOpen = expanded[node.path] ?? depth < 2;
        if (node.isDir) {
          return (
            <li key={node.path}>
              <button
                type="button"
                onClick={() =>
                  setExpanded((prev) => ({ ...prev, [node.path]: !isOpen }))
                }
                style={{ paddingLeft: `${depth * 14 + 10}px` }}
                className="w-full flex items-center gap-1.5 py-1.5 pr-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 rounded"
              >
                {isOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
                <Folder className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{node.name}</span>
              </button>
              {isOpen && node.children && node.children.length > 0 && (
                <FileTreeBranch
                  nodes={node.children}
                  selectedPath={selectedPath}
                  onSelect={onSelect}
                  depth={depth + 1}
                />
              )}
            </li>
          );
        }

        const active = selectedPath === node.path;
        return (
          <li key={node.path}>
            <button
              type="button"
              onClick={() => onSelect(node.path)}
              style={{ paddingLeft: `${depth * 14 + 26}px` }}
              className={`w-full flex items-center gap-1.5 py-1.5 pr-2 text-left text-xs rounded transition-colors ${
                active
                  ? 'bg-slate-900 text-white font-medium'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <FileText
                className={`w-3.5 h-3.5 shrink-0 ${
                  active ? 'text-slate-300' : 'text-slate-400'
                }`}
              />
              <span className="truncate font-mono text-[11px]">{node.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function FilesSection({
  workspace,
  selectedPath,
  onSelectPath,
  onRefresh,
}: FilesSectionProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Workspace files
        </h1>
        <p className="text-sm text-slate-600">
          Read and edit every template file in the audit scaffold directly on disk.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-2.5 max-h-[680px] overflow-y-auto">
          <FileTreeBranch
            nodes={workspace.fileTree}
            selectedPath={selectedPath}
            onSelect={onSelectPath}
          />
        </aside>

        <div className="lg:col-span-9">
          <DocumentPane
            path={selectedPath}
            defaultMode="preview"
            heightClass="min-h-[560px]"
            onSaved={onRefresh}
          />
        </div>
      </div>
    </div>
  );
}
