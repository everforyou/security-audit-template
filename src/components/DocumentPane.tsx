import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Lock, Save, RotateCcw, Eye, Pencil } from 'lucide-react';
import { fetchWorkspaceFile, saveWorkspaceFile } from '../lib/api';

interface DocumentPaneProps {
  path: string;
  onSaved?: () => void;
  defaultMode?: 'preview' | 'edit';
  heightClass?: string;
}

function isMarkdownPath(path: string): boolean {
  return path.toLowerCase().endsWith('.md');
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function DocumentPane({
  path,
  onSaved,
  defaultMode = 'preview',
  heightClass = 'min-h-[480px]',
}: DocumentPaneProps) {
  const [content, setContent] = useState('');
  const [original, setOriginal] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [immutable, setImmutable] = useState(false);
  const [immutableReason, setImmutableReason] = useState<string | undefined>();
  const [size, setSize] = useState(0);
  const [updatedAt, setUpdatedAt] = useState('');
  const [mode, setMode] = useState<'preview' | 'edit'>(
    isMarkdownPath(path) ? defaultMode : 'edit'
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setNotice(null);
    setMode(isMarkdownPath(path) ? defaultMode : 'edit');

    fetchWorkspaceFile(path)
      .then((file) => {
        if (!active) return;
        setContent(file.content);
        setOriginal(file.content);
        setImmutable(file.immutable);
        setImmutableReason(file.immutableReason);
        setSize(file.size);
        setUpdatedAt(file.updatedAt);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load file.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [path, defaultMode]);

  const isDirty = content !== original;
  const markdown = isMarkdownPath(path);

  async function handleSave() {
    if (immutable || !isDirty || saving) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const result = await saveWorkspaceFile(path, content);
      setOriginal(content);
      setImmutable(result.immutable);
      setSize(result.size);
      setUpdatedAt(result.updatedAt);
      setNotice('Saved to workspace');
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save file.');
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setContent(original);
    setNotice(null);
    setError(null);
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
        <div className="min-w-0 flex items-center gap-2 text-xs text-slate-600">
          <span className="font-mono font-medium text-slate-900 truncate">{path}</span>
          {size > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="tabular-nums shrink-0">{formatBytes(size)}</span>
            </>
          )}
          {updatedAt && (
            <>
              <span aria-hidden="true" className="text-slate-300 hidden sm:inline">·</span>
              <span className="hidden sm:inline tabular-nums shrink-0">
                {new Date(updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </>
          )}
          {isDirty && !immutable && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-amber-700 font-medium shrink-0">Unsaved</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {markdown && (
            <div className="flex items-center p-0.5 bg-slate-200/70 rounded-md">
              <button
                type="button"
                onClick={() => setMode('preview')}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  mode === 'preview'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </button>
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  mode === 'edit'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
            </div>
          )}

          {!immutable && (
            <>
              <button
                type="button"
                onClick={handleReset}
                disabled={!isDirty || saving}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Revert
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!isDirty || saving}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save'}
              </button>
            </>
          )}
        </div>
      </div>

      {immutable && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>{immutableReason || 'Read-only immutable evidence record.'}</span>
        </div>
      )}

      {error && (
        <div className="px-4 py-2.5 bg-red-50 border-b border-red-200 text-xs text-red-800">
          {error}
        </div>
      )}

      {notice && !error && (
        <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-800">
          {notice}
        </div>
      )}

      {loading ? (
        <div className={`p-6 space-y-3 ${heightClass}`}>
          <div className="h-6 w-2/5 bg-slate-100 rounded animate-pulse" />
          <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-4 w-5/6 bg-slate-100 rounded animate-pulse" />
          <div className="h-4 w-3/4 bg-slate-100 rounded animate-pulse" />
        </div>
      ) : mode === 'preview' && markdown ? (
        <div className={`p-6 overflow-x-auto ${heightClass}`}>
          <div className="markdown-prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          </div>
        </div>
      ) : (
        <textarea
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            setNotice(null);
          }}
          readOnly={immutable}
          spellCheck={false}
          aria-label={`Editor for ${path}`}
          className={`w-full p-5 font-mono text-[13px] leading-relaxed text-slate-900 bg-white focus:outline-none resize-y ${heightClass} ${
            immutable ? 'bg-slate-50 text-slate-700 cursor-default' : ''
          }`}
        />
      )}
    </div>
  );
}
