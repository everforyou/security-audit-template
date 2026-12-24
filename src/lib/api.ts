import type { WorkspaceFileResponse, WorkspaceSummary } from '../types';

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchWorkspace(): Promise<WorkspaceSummary> {
  const res = await fetch('/api/workspace');
  return parseJson<WorkspaceSummary>(res);
}

export async function fetchWorkspaceFile(path: string): Promise<WorkspaceFileResponse> {
  const res = await fetch(`/api/file?path=${encodeURIComponent(path)}`);
  return parseJson<WorkspaceFileResponse>(res);
}

export async function saveWorkspaceFile(
  path: string,
  content: string
): Promise<{ path: string; saved: boolean; immutable: boolean; updatedAt: string; size: number }> {
  const res = await fetch('/api/file', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path, content }),
  });
  return parseJson(res);
}

export async function createHypothesis(payload: {
  title: string;
  priority: string;
  component: string;
  authIds: string;
  initPoc: boolean;
}): Promise<{ id: string; dossierPath: string; pocPath: string | null }> {
  const res = await fetch('/api/hypotheses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function prepareEvidenceRun(hypothesisId: string): Promise<{
  hypothesisId: string;
  runId: string;
  manifestPath: string;
  content: string;
}> {
  const res = await fetch('/api/evidence-runs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hypothesisId }),
  });
  return parseJson(res);
}

export async function createFinding(payload: {
  title: string;
  author: string;
  severity: string;
  status: string;
  hypothesisId: string;
}): Promise<{ id: string; dossierPath: string; slug: string }> {
  const res = await fetch('/api/findings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}
