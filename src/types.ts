export interface AuthMatrixRow {
  id: string;
  activity: string;
  status: string;
  exactAsset: string;
  methodsAndIdentity: string;
  limitsAndCleanup: string;
  controllingSource: string;
}

export interface KeyValueField {
  label: string;
  value: string;
}

export interface HypothesisRow {
  id: string;
  priority: string;
  component: string;
  technicalStatus: string;
  novelty: string;
  eligibility: string;
  lastEvidence: string;
  nextAction: string;
  dossierPath: string;
  hasDossier: boolean;
  pocPath: string;
  hasPoc: boolean;
  runCount: number;
}

export interface FindingRow {
  id: string;
  title: string;
  author: string;
  findingStatus: string;
  severity: string;
  novelty: string;
  eligibility: string;
  submissionStatus: string;
  programResponse: string;
  programRef: string;
  dossier: string;
}

export interface EvidenceRun {
  runId: string;
  hypothesisId: string;
  createdAtUtc: string;
  executionStatus: string;
  authRecordId: string;
  activityClass: string;
  environmentType: string;
  manifestPath: string;
  artifactCount: number;
  artifacts: string[];
  immutable: boolean;
  expectedResult: string;
  observedResult: string;
}

export interface AttackSurfaceRow {
  component: string;
  entryPoint: string;
  rolesAndBoundary: string;
  assetInvariant: string;
  conditions: string;
  environments: string;
  candidateIds: string;
}

export interface SessionEntry {
  heading: string;
  bullets: KeyValueField[];
}

export interface FileNode {
  name: string;
  path: string;
  isDir: boolean;
  size?: number;
  children?: FileNode[];
}

export interface WorkspaceSummary {
  version: string;
  scopeStatus: string;
  scopeFields: KeyValueField[];
  authMatrix: AuthMatrixRow[];
  localTestingTechniques: KeyValueField[];
  checkpointFields: KeyValueField[];
  hypotheses: HypothesisRow[];
  nextHypothesisId: string;
  findings: FindingRow[];
  nextFindingId: string;
  evidenceRuns: EvidenceRun[];
  attackSurface: AttackSurfaceRow[];
  sessionEntries: SessionEntry[];
  fileTree: FileNode[];
}

export interface WorkspaceFileResponse {
  path: string;
  content: string;
  immutable: boolean;
  immutableReason?: string;
  updatedAt: string;
  size: number;
}

export type ActiveSection =
  | 'overview'
  | 'scope'
  | 'hypotheses'
  | 'evidence'
  | 'findings'
  | 'files';
