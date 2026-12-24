import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type {
  AttackSurfaceRow,
  AuthMatrixRow,
  EvidenceRun,
  FileNode,
  FindingRow,
  HypothesisRow,
  KeyValueField,
  SessionEntry,
  WorkspaceSummary,
} from './src/types.ts';

const execFileAsync = promisify(execFile);

const ROOT = path.resolve(process.cwd());
const PORT = Number(process.env.PORT || 3000);
const MAX_WRITE_BYTES = 1024 * 1024;

const ALLOWED_ROOT_FILES = new Set([
  'AGENTS.md',
  'CHANGELOG.md',
  'README.md',
  'SCOPE.md',
  'VERSION',
]);

const ALLOWED_ROOT_DIRS = new Set([
  'research',
  'evidence',
  'findings',
  'poc',
  'reports',
  'scripts',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.md',
  '.yaml',
  '.yml',
  '.sh',
  '.txt',
  '.json',
  '.ts',
  '.js',
  '.py',
  '.sol',
  '.toml',
]);

const HYPOTHESIS_ID_RE = /^H-\d{3}$/;
const FINDING_ID_RE = /^F-\d{3}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMMUTABLE_RUN_STATUSES = new Set(['completed', 'interrupted', 'not_run']);

function normalizeRelativePath(input: string): string {
  const cleaned = input.replaceAll('\\', '/').replace(/^\/+/, '').trim();
  if (!cleaned || cleaned.includes('\0')) {
    throw new Error('Invalid path.');
  }
  const segments = cleaned.split('/');
  if (segments.some((seg) => !seg || seg === '.' || seg === '..' || seg.startsWith('.'))) {
    throw new Error('Invalid path segment.');
  }
  const top = segments[0];
  if (segments.length === 1) {
    if (!ALLOWED_ROOT_FILES.has(top)) {
      throw new Error('Path is outside the editable audit workspace.');
    }
  } else if (!ALLOWED_ROOT_DIRS.has(top)) {
    throw new Error('Directory is outside the editable audit workspace.');
  }

  const fileName = segments[segments.length - 1];
  if (fileName !== 'VERSION') {
    const ext = path.extname(fileName).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new Error('Unsupported file type.');
    }
  }

  return segments.join('/');
}

async function resolveConfinedPath(relPath: string): Promise<{ rel: string; abs: string }> {
  const rel = normalizeRelativePath(relPath);
  const abs = path.resolve(ROOT, rel);
  if (!abs.startsWith(ROOT + path.sep)) {
    throw new Error('Path escapes workspace root.');
  }

  const realRoot = await fs.realpath(ROOT);
  let probe = abs;
  while (probe.startsWith(ROOT + path.sep) || probe === ROOT) {
    try {
      const realProbe = await fs.realpath(probe);
      if (realProbe !== realRoot && !realProbe.startsWith(realRoot + path.sep)) {
        throw new Error('Resolved symlink escapes workspace root.');
      }
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw err;
      }
      const parent = path.dirname(probe);
      if (parent === probe) break;
      probe = parent;
    }
  }

  return { rel, abs };
}

async function readTextIfExists(relPath: string): Promise<string> {
  try {
    const { abs } = await resolveConfinedPath(relPath);
    return await fs.readFile(abs, 'utf8');
  } catch {
    return '';
  }
}

function parseBulletFields(markdown: string, stopAtHeading = true): KeyValueField[] {
  const fields: KeyValueField[] = [];
  for (const rawLine of markdown.split('\n')) {
    const line = rawLine.trim();
    if (stopAtHeading && line.startsWith('## ')) break;
    if (!line.startsWith('- ')) continue;
    const stripped = line.slice(2).trim();
    const colonIdx = stripped.indexOf(':');
    if (colonIdx === -1) continue;
    const label = stripped.slice(0, colonIdx).replaceAll('**', '').trim();
    const value = stripped.slice(colonIdx + 1).trim();
    if (label) {
      fields.push({ label, value });
    }
  }
  return fields;
}

function splitMarkdownTableRow(line: string): string[] {
  const trimmed = line.trim();
  const withoutEdges = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return withoutEdges.split('|').map((cell) => cell.trim());
}

function parseMarkdownTableAfterHeading(markdown: string, headingText: string): string[][] {
  const lines = markdown.split('\n');
  let startIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().toLowerCase().includes(headingText.toLowerCase())) {
      startIndex = i + 1;
      break;
    }
  }
  if (startIndex === -1) return [];

  const rows: string[][] = [];
  let inTable = false;
  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('<!--')) continue;
    if (line.startsWith('|') && line.endsWith('|')) {
      inTable = true;
      const cells = splitMarkdownTableRow(line);
      const isSeparator = cells.every((c) => /^:?-+:?$/.test(c));
      if (!isSeparator) {
        rows.push(cells);
      }
      continue;
    }
    if (inTable) {
      if (line === '') continue;
      break;
    }
    if (line.startsWith('#')) break;
  }
  return rows.length > 0 ? rows.slice(1) : [];
}

function unquoteYaml(val: string): string {
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseYamlValue(content: string, section: string | null, key: string): string {
  const lines = content.split('\n');
  let currentSection: string | null = null;
  for (const rawLine of lines) {
    if (/^\s*#/.test(rawLine) || rawLine.trim() === '') continue;
    const topMatch = rawLine.match(/^([a-z_]+):\s*(.*)$/i);
    if (topMatch) {
      currentSection = topMatch[1];
      if (section === null && topMatch[1] === key) {
        return unquoteYaml(topMatch[2].replace(/\s+#.*$/, ''));
      }
      continue;
    }
    if (section !== null && currentSection === section) {
      const subMatch = rawLine.match(/^\s{2}([a-z_]+):\s*(.*)$/i);
      if (subMatch && subMatch[1] === key) {
        return unquoteYaml(subMatch[2].replace(/\s+#.*$/, ''));
      }
    }
  }
  return '';
}

function isManifestImmutable(relPath: string, content: string): boolean {
  if (!/^evidence\/H-\d{3}\/runs\/[^/]+\/manifest\.ya?ml$/i.test(relPath)) {
    return false;
  }
  const status = parseYamlValue(content, 'test', 'execution_status').toLowerCase();
  return IMMUTABLE_RUN_STATUSES.has(status);
}

async function existsRelative(relPath: string): Promise<boolean> {
  try {
    const { abs } = await resolveConfinedPath(relPath);
    await fs.access(abs);
    return true;
  } catch {
    return false;
  }
}

async function scanDirectory(relDir: string): Promise<FileNode[]> {
  const absDir = path.resolve(ROOT, relDir);
  if (!absDir.startsWith(ROOT + path.sep)) return [];
  let entries;
  try {
    entries = await fs.readdir(absDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const nodes: FileNode[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const childRel = `${relDir}/${entry.name}`;
    if (entry.isDirectory()) {
      const children = await scanDirectory(childRel);
      nodes.push({ name: entry.name, path: childRel, isDir: true, children });
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext) && entry.name !== 'VERSION') continue;
      try {
        const stat = await fs.stat(path.join(absDir, entry.name));
        nodes.push({ name: entry.name, path: childRel, isDir: false, size: stat.size });
      } catch {
        // Ignore unreadable file entries.
      }
    }
  }

  return nodes.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

async function buildFileTree(): Promise<FileNode[]> {
  const tree: FileNode[] = [];
  const rootEntries = await fs.readdir(ROOT, { withFileTypes: true });

  for (const entry of rootEntries) {
    if (entry.isDirectory() && ALLOWED_ROOT_DIRS.has(entry.name)) {
      const children = await scanDirectory(entry.name);
      tree.push({ name: entry.name, path: entry.name, isDir: true, children });
    } else if (entry.isFile() && ALLOWED_ROOT_FILES.has(entry.name)) {
      const stat = await fs.stat(path.join(ROOT, entry.name));
      tree.push({ name: entry.name, path: entry.name, isDir: false, size: stat.size });
    }
  }

  return tree.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

async function scanEvidenceRuns(): Promise<EvidenceRun[]> {
  const evidenceRoot = path.join(ROOT, 'evidence');
  const runs: EvidenceRun[] = [];
  let hypDirs;
  try {
    hypDirs = await fs.readdir(evidenceRoot, { withFileTypes: true });
  } catch {
    return runs;
  }

  for (const hypDir of hypDirs) {
    if (!hypDir.isDirectory() || !HYPOTHESIS_ID_RE.test(hypDir.name)) continue;
    const runsDir = path.join(evidenceRoot, hypDir.name, 'runs');
    let runEntries;
    try {
      runEntries = await fs.readdir(runsDir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const runEntry of runEntries) {
      if (!runEntry.isDirectory()) continue;
      const runDirAbs = path.join(runsDir, runEntry.name);
      const manifestRel = `evidence/${hypDir.name}/runs/${runEntry.name}/manifest.yaml`;
      const manifestContent = await readTextIfExists(manifestRel);
      if (!manifestContent) continue;

      let dirFiles: string[] = [];
      try {
        dirFiles = (await fs.readdir(runDirAbs)).filter(
          (f) => f !== 'manifest.yaml' && f !== 'manifest.yml' && !f.startsWith('.')
        );
      } catch {
        dirFiles = [];
      }

      const executionStatus = parseYamlValue(manifestContent, 'test', 'execution_status') || 'prepared';
      runs.push({
        runId: parseYamlValue(manifestContent, null, 'run_id') || runEntry.name,
        hypothesisId: parseYamlValue(manifestContent, null, 'hypothesis_id') || hypDir.name,
        createdAtUtc: parseYamlValue(manifestContent, null, 'created_at_utc') || '',
        executionStatus,
        authRecordId: parseYamlValue(manifestContent, 'authorization', 'record_id') || 'TODO',
        activityClass: parseYamlValue(manifestContent, 'authorization', 'activity_class') || '',
        environmentType: parseYamlValue(manifestContent, 'environment', 'type') || '',
        manifestPath: manifestRel,
        artifactCount: dirFiles.length,
        artifacts: dirFiles.sort(),
        immutable: IMMUTABLE_RUN_STATUSES.has(executionStatus.toLowerCase()),
        expectedResult: parseYamlValue(manifestContent, 'test', 'expected_result') || '',
        observedResult: parseYamlValue(manifestContent, 'test', 'observed_result') || '',
      });
    }
  }

  return runs.sort((a, b) => b.runId.localeCompare(a.runId));
}

function parseSessionEntries(markdown: string): SessionEntry[] {
  const entries: SessionEntry[] = [];
  const sections = markdown.split(/^## /m).slice(1);
  for (const section of sections) {
    const lines = section.split('\n');
    const heading = lines[0]?.trim() || '';
    if (!heading || heading.includes('[YYYY-MM-DD')) continue;
    const bullets = parseBulletFields(lines.slice(1).join('\n'), false);
    entries.push({ heading, bullets });
  }
  return entries.reverse();
}

function extractNextId(ids: string[], prefix: 'H' | 'F'): string {
  let maxNum = 0;
  const re = new RegExp(`^${prefix}-(\\d{3})$`);
  for (const id of ids) {
    const match = id.match(re);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(3, '0')}`;
}

function sanitizeTableCell(value: string): string {
  return value.replaceAll('|', '/').replaceAll(/\r?\n/g, ' ').trim();
}

function slugifyTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return slug || 'finding';
}

async function buildWorkspaceSummary(): Promise<WorkspaceSummary> {
  const [
    versionRaw,
    scopeMd,
    statusMd,
    hypothesesMd,
    findingsMd,
    architectureMd,
    sessionMd,
    evidenceRuns,
    fileTree,
  ] = await Promise.all([
    readTextIfExists('VERSION'),
    readTextIfExists('SCOPE.md'),
    readTextIfExists('research/STATUS.md'),
    readTextIfExists('research/hypotheses.md'),
    readTextIfExists('findings/README.md'),
    readTextIfExists('research/architecture.md'),
    readTextIfExists('research/SESSION_LOG.md'),
    scanEvidenceRuns(),
    buildFileTree(),
  ]);

  const version = versionRaw.trim() || '0.4.0';
  const scopeFields = parseBulletFields(
    scopeMd.split('## Engagement and authoritative sources')[1] || ''
  );
  const scopeStatusField = scopeFields.find((f) =>
    f.label.toLowerCase().includes('scope record status')
  );
  const scopeStatus = scopeStatusField?.value || 'pending';

  const authTableRows = parseMarkdownTableAfterHeading(scopeMd, '### Activity authorization matrix');
  const authMatrix: AuthMatrixRow[] = authTableRows
    .filter((cells) => cells.length >= 7)
    .map((cells) => ({
      id: cells[0],
      activity: cells[1],
      status: cells[2],
      exactAsset: cells[3],
      methodsAndIdentity: cells[4],
      limitsAndCleanup: cells[5],
      controllingSource: cells[6],
    }));

  const checkpointFields = parseBulletFields(statusMd);

  const runCounts = new Map<string, number>();
  for (const run of evidenceRuns) {
    runCounts.set(run.hypothesisId, (runCounts.get(run.hypothesisId) || 0) + 1);
  }

  const hypTableRows = parseMarkdownTableAfterHeading(hypothesesMd, '# Hypothesis index');
  const hypotheses: HypothesisRow[] = [];
  const seenHypIds: string[] = [];

  for (const cells of hypTableRows) {
    if (cells.length < 8) continue;
    const rawIdMatch = cells[0].match(/H-\d{3}/);
    const id = rawIdMatch ? rawIdMatch[0] : cells[0].trim();
    if (!HYPOTHESIS_ID_RE.test(id)) continue;
    seenHypIds.push(id);
    const dossierPath = `research/hypotheses/${id}.md`;
    const pocPath = `poc/${id}/README.md`;
    const [hasDossier, hasPoc] = await Promise.all([
      existsRelative(dossierPath),
      existsRelative(pocPath),
    ]);
    hypotheses.push({
      id,
      priority: cells[1],
      component: cells[2],
      technicalStatus: cells[3],
      novelty: cells[4],
      eligibility: cells[5],
      lastEvidence: cells[6],
      nextAction: cells[7],
      dossierPath,
      hasDossier,
      pocPath,
      hasPoc,
      runCount: runCounts.get(id) || 0,
    });
  }

  // Include any H-### dossier files on disk even if not yet linked in the table.
  try {
    const hypFiles = await fs.readdir(path.join(ROOT, 'research', 'hypotheses'));
    for (const file of hypFiles) {
      const m = file.match(/^(H-\d{3})\.md$/);
      if (m) seenHypIds.push(m[1]);
    }
  } catch {
    // Directory optional.
  }

  const findingTableRows = parseMarkdownTableAfterHeading(findingsMd, '# Finding register');
  const findings: FindingRow[] = [];
  const seenFindingIds: string[] = [];
  for (const cells of findingTableRows) {
    if (cells.length < 11) continue;
    const idMatch = cells[0].match(/F-\d{3}/);
    const id = idMatch ? idMatch[0] : cells[0].trim();
    if (FINDING_ID_RE.test(id)) seenFindingIds.push(id);
    const linkMatch = cells[10].match(/\(([^)]+)\)/);
    findings.push({
      id,
      title: cells[1],
      author: cells[2],
      findingStatus: cells[3],
      severity: cells[4],
      novelty: cells[5],
      eligibility: cells[6],
      submissionStatus: cells[7],
      programResponse: cells[8],
      programRef: cells[9],
      dossier: linkMatch ? linkMatch[1].replace(/^findings\//, '') : cells[10],
    });
  }

  const archRows = parseMarkdownTableAfterHeading(
    architectureMd,
    '## Attack-surface and test-condition inventory'
  );
  const attackSurface: AttackSurfaceRow[] = archRows
    .filter((cells) => cells.length >= 7)
    .map((cells) => ({
      component: cells[0],
      entryPoint: cells[1],
      rolesAndBoundary: cells[2],
      assetInvariant: cells[3],
      conditions: cells[4],
      environments: cells[5],
      candidateIds: cells[6],
    }));

  const sessionEntries = parseSessionEntries(sessionMd);

  const localTechSection =
    scopeMd.split('### Maximum-depth local testing techniques')[1]?.split('\n### ')[0] || '';
  const localTestingTechniques = parseBulletFields(localTechSection, false);

  return {
    version,
    scopeStatus,
    scopeFields,
    authMatrix,
    localTestingTechniques,
    checkpointFields,
    hypotheses,
    nextHypothesisId: extractNextId(seenHypIds, 'H'),
    findings,
    nextFindingId: extractNextId(seenFindingIds, 'F'),
    evidenceRuns,
    attackSurface,
    sessionEntries,
    fileTree,
  };
}

function insertRowIntoMarkdownTable(
  markdown: string,
  headingText: string,
  newRow: string
): string {
  const lines = markdown.split('\n');
  let startIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().toLowerCase().includes(headingText.toLowerCase())) {
      startIndex = i + 1;
      break;
    }
  }
  if (startIndex === -1) {
    return `${markdown.trimEnd()}\n\n${newRow}\n`;
  }

  let insertIndex = -1;
  let inTable = false;
  for (let i = startIndex; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      inTable = true;
      insertIndex = i + 1;
      continue;
    }
    if (trimmed.startsWith('<!--') && inTable) {
      insertIndex = i;
      break;
    }
    if (inTable) {
      break;
    }
  }

  if (insertIndex === -1) {
    return `${markdown.trimEnd()}\n\n${newRow}\n`;
  }

  lines.splice(insertIndex, 0, newRow);
  return lines.join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/workspace', async (_req, res) => {
    try {
      const summary = await buildWorkspaceSummary();
      res.json(summary);
    } catch (err) {
      console.error('Failed to build workspace summary:', err);
      res.status(500).json({ error: 'Unable to read audit workspace.' });
    }
  });

  app.get('/api/file', async (req, res) => {
    const relPath = typeof req.query.path === 'string' ? req.query.path : '';
    try {
      const { rel, abs } = await resolveConfinedPath(relPath);
      const [content, stat] = await Promise.all([
        fs.readFile(abs, 'utf8'),
        fs.stat(abs),
      ]);
      const immutable = isManifestImmutable(rel, content);
      res.json({
        path: rel,
        content,
        immutable,
        immutableReason: immutable
          ? 'Completed, interrupted, or not_run evidence manifests are immutable.'
          : undefined,
        updatedAt: stat.mtime.toISOString(),
        size: stat.size,
      });
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        res.status(404).json({ error: 'File not found.' });
        return;
      }
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid file request.' });
    }
  });

  app.put('/api/file', async (req, res) => {
    const body = req.body as { path?: unknown; content?: unknown };
    if (typeof body.path !== 'string' || typeof body.content !== 'string') {
      res.status(400).json({ error: 'Request must include string path and content fields.' });
      return;
    }
    if (Buffer.byteLength(body.content, 'utf8') > MAX_WRITE_BYTES) {
      res.status(413).json({ error: 'File content exceeds the 1 MB limit.' });
      return;
    }

    try {
      const { rel, abs } = await resolveConfinedPath(body.path);
      try {
        const existing = await fs.readFile(abs, 'utf8');
        if (isManifestImmutable(rel, existing)) {
          res.status(409).json({
            error: 'This evidence run manifest is already finalized and cannot be overwritten.',
          });
          return;
        }
      } catch (readErr) {
        if ((readErr as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw readErr;
        }
      }

      await fs.mkdir(path.dirname(abs), { recursive: true });
      await fs.writeFile(abs, body.content, 'utf8');
      const stat = await fs.stat(abs);
      res.json({
        path: rel,
        saved: true,
        immutable: isManifestImmutable(rel, body.content),
        updatedAt: stat.mtime.toISOString(),
        size: stat.size,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to save file.' });
    }
  });

  app.post('/api/hypotheses', async (req, res) => {
    const body = req.body as {
      title?: unknown;
      priority?: unknown;
      component?: unknown;
      authIds?: unknown;
      initPoc?: unknown;
    };

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const priority = typeof body.priority === 'string' ? body.priority.trim() : 'Medium';
    const component = typeof body.component === 'string' ? body.component.trim() : 'TODO';
    const authIds = typeof body.authIds === 'string' && body.authIds.trim() ? body.authIds.trim() : 'AUTH-002';
    const initPoc = Boolean(body.initPoc);

    if (!title || title.length > 140) {
      res.status(400).json({ error: 'Provide a concise hypothesis title (1-140 characters).' });
      return;
    }

    const allowedPriorities = new Set(['Critical', 'High', 'Medium', 'Low']);
    const safePriority = allowedPriorities.has(priority) ? priority : 'Medium';

    try {
      const summary = await buildWorkspaceSummary();
      const id = summary.nextHypothesisId;
      const dossierRel = `research/hypotheses/${id}.md`;
      const { abs: dossierAbs } = await resolveConfinedPath(dossierRel);

      const template = await readTextIfExists('research/hypotheses/HYPOTHESIS_TEMPLATE.md');
      const dossierContent = template
        .replace('# H-### — [short, source-grounded title]', `# ${id} — ${title}`)
        .replaceAll('H-###', id)
        .replace(
          '- **Priority / technical status:** TODO',
          `- **Priority / technical status:** ${safePriority} / untested`
        )
        .replace(
          '- **Authorization record IDs for proposed cases:** TODO (cite `AUTH-###` entries in SCOPE.md; pending permission blocks only that case)',
          `- **Authorization record IDs for proposed cases:** ${authIds}`
        )
        .replace(
          '- **Component, entry point and code locations:** TODO',
          `- **Component, entry point and code locations:** ${component}`
        );

      await fs.mkdir(path.dirname(dossierAbs), { recursive: true });
      await fs.writeFile(dossierAbs, dossierContent, 'utf8');

      const indexRel = 'research/hypotheses.md';
      const { abs: indexAbs } = await resolveConfinedPath(indexRel);
      const indexMd = await fs.readFile(indexAbs, 'utf8');
      const claimCell = sanitizeTableCell(`${component}: ${title}`);
      const newRow = `| [${id}](hypotheses/${id}.md) | ${safePriority} | ${claimCell} | untested | pending | pending | none | Complete source trace and coverage plan |`;
      const updatedIndex = insertRowIntoMarkdownTable(indexMd, '# Hypothesis index', newRow);
      await fs.writeFile(indexAbs, updatedIndex, 'utf8');

      let pocPath: string | null = null;
      if (initPoc) {
        const pocRel = `poc/${id}/README.md`;
        const { abs: pocAbs } = await resolveConfinedPath(pocRel);
        const pocTemplate = await readTextIfExists('poc/POC_README_TEMPLATE.md');
        const pocContent = pocTemplate
          .replace('# H-001 — [short title]', `# ${id} — ${title}`)
          .replaceAll('H-001', id)
          .replace(
            '- SCOPE.md authorization record ID(s): TODO / not applicable for local-only cases',
            `- SCOPE.md authorization record ID(s): ${authIds}`
          );
        await fs.mkdir(path.dirname(pocAbs), { recursive: true });
        await fs.writeFile(pocAbs, pocContent, 'utf8');
        pocPath = pocRel;
      }

      res.status(201).json({ id, dossierPath: dossierRel, pocPath });
    } catch (err) {
      console.error('Failed to create hypothesis:', err);
      res.status(500).json({ error: 'Unable to create hypothesis.' });
    }
  });

  app.post('/api/evidence-runs', async (req, res) => {
    const body = req.body as { hypothesisId?: unknown };
    const hypothesisId = typeof body.hypothesisId === 'string' ? body.hypothesisId.trim() : '';

    if (!HYPOTHESIS_ID_RE.test(hypothesisId)) {
      res.status(400).json({ error: 'Hypothesis ID must match H-001 format.' });
      return;
    }

    try {
      const scriptPath = path.join(ROOT, 'scripts', 'new-evidence-run.sh');
      const { stdout } = await execFileAsync('sh', [scriptPath, hypothesisId], {
        cwd: ROOT,
        timeout: 10000,
      });

      const match = stdout.match(/Created\s+(evidence\/H-\d{3}\/runs\/[^/\s]+\/manifest\.yaml)/);
      if (!match) {
        res.status(500).json({ error: 'Evidence run script ran without returning a manifest path.' });
        return;
      }

      const manifestPath = match[1];
      const { abs } = await resolveConfinedPath(manifestPath);
      const content = await fs.readFile(abs, 'utf8');
      const runId = parseYamlValue(content, null, 'run_id');

      res.status(201).json({
        hypothesisId,
        runId,
        manifestPath,
        content,
      });
    } catch (err) {
      console.error('Failed to create evidence run:', err);
      res.status(500).json({ error: 'Unable to run scripts/new-evidence-run.sh.' });
    }
  });

  app.post('/api/findings', async (req, res) => {
    const body = req.body as {
      title?: unknown;
      author?: unknown;
      severity?: unknown;
      status?: unknown;
      hypothesisId?: unknown;
    };

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const author = typeof body.author === 'string' && body.author.trim() ? body.author.trim() : 'TODO';
    const severity = typeof body.severity === 'string' && body.severity.trim() ? body.severity.trim() : 'Pending';
    const status = typeof body.status === 'string' && body.status.trim() ? body.status.trim() : 'Reproduced';
    const hypothesisId = typeof body.hypothesisId === 'string' ? body.hypothesisId.trim() : '';

    if (!title || title.length > 140) {
      res.status(400).json({ error: 'Provide a concise finding title (1-140 characters).' });
      return;
    }

    const allowedStatuses = new Set(['Reproduced', 'Confirmed', 'Fixed', 'Closed']);
    const safeStatus = allowedStatuses.has(status) ? status : 'Reproduced';
    const slug = slugifyTitle(title);
    if (!SLUG_RE.test(slug)) {
      res.status(400).json({ error: 'Title could not produce a valid folder slug.' });
      return;
    }

    try {
      const summary = await buildWorkspaceSummary();
      const id = summary.nextFindingId;
      const dossierRel = `findings/${slug}/FINDING.md`;
      const { abs: dossierAbs } = await resolveConfinedPath(dossierRel);

      const template = await readTextIfExists('findings/FINDING_TEMPLATE.md');
      let dossierContent = template
        .replace('# F-001: [Concise security impact]', `# ${id}: ${title}`)
        .replace('[author\'s GitHub login]', author)
        .replace(
          '- Finding status: reproduced / confirmed / fixed / closed',
          `- Finding status: ${safeStatus.toLowerCase()}`
        )
        .replace(
          '- Proposed severity and applicable rubric: TODO',
          `- Proposed severity and applicable rubric: ${severity}`
        );

      if (HYPOTHESIS_ID_RE.test(hypothesisId)) {
        dossierContent = dossierContent
          .replaceAll('H-###', hypothesisId)
          .replace(
            `- Related hypothesis ID(s) and dossier links (\`research/hypotheses/${hypothesisId}.md\`): TODO`,
            `- Related hypothesis ID(s) and dossier links: \`research/hypotheses/${hypothesisId}.md\``
          );
      }

      await fs.mkdir(path.dirname(dossierAbs), { recursive: true });
      await fs.writeFile(dossierAbs, dossierContent, 'utf8');

      const registerRel = 'findings/README.md';
      const { abs: registerAbs } = await resolveConfinedPath(registerRel);
      const registerMd = await fs.readFile(registerAbs, 'utf8');
      const newRow = `| ${id} | ${sanitizeTableCell(title)} | ${sanitizeTableCell(author)} | ${safeStatus} | ${sanitizeTableCell(severity)} | Pending | Pending | Draft | — | — | [${slug}/FINDING.md](${slug}/FINDING.md) |`;
      const updatedRegister = insertRowIntoMarkdownTable(registerMd, '# Finding register', newRow);
      await fs.writeFile(registerAbs, updatedRegister, 'utf8');

      res.status(201).json({ id, dossierPath: dossierRel, slug });
    } catch (err) {
      console.error('Failed to create finding:', err);
      res.status(500).json({ error: 'Unable to create finding.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Security Audit Workspace listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
