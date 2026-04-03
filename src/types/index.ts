export interface SpecFile {
  name: string;           // e.g. "services.md"
  path: string;           // absolute path
  content: string;        // raw markdown content
  lastUpdated: Date;
  sections: SpecSection[];
}

export interface SpecSection {
  heading: string;
  content: string;
  lineStart: number;
  lineEnd: number;
}

export interface SpecContext {
  files: SpecFile[];
  totalLines: number;
  lastUpdated: Date;
  projectName: string;
}

export interface SpecUpdate {
  fileName: string;       // which spec file to update
  content: string;        // new content to merge in
  operation: 'append' | 'update' | 'replace';
}

export interface ClaudeResponse {
  code: string;
  explanation: string;
  specUpdates: SpecUpdate[];
  filesAffected: string[];
  language: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  specUpdates?: SpecUpdate[];
  code?: string;
}

export interface DriftWarning {
  file: string;
  line: number;
  message: string;
  specReference: string;
  severity: 'warning' | 'error';
}

export interface SpecCoverage {
  totalRequirements: number;
  implementedRequirements: number;
  testedRequirements: number;
  coveragePercent: number;
  uncoveredItems: string[];
}

export const SPEC_FILES = {
  FUNCTIONAL: 'functional.md',
  SERVICES: 'services.md',
  STORAGE: 'storage.md',
  CONSTRAINTS: 'constraints.md',
  DECISIONS: 'decisions.md',
  ERRORS: 'errors.md',
  GLOSSARY: 'glossary.md',
} as const;

export const SPEC_FILE_DESCRIPTIONS = {
  'functional.md': 'Features, user flows, business rules — WHAT the system does',
  'services.md': 'APIs, contracts, service dependencies — HOW services communicate',
  'storage.md': 'Schemas, relationships, access patterns — WHERE data lives',
  'constraints.md': 'Rules that must never be broken — security, compliance, limits',
  'decisions.md': 'Architectural decisions with reasoning — WHY choices were made',
  'errors.md': 'Error types, meanings, handling patterns — WHAT can go wrong',
  'glossary.md': 'Domain terms defined precisely — WHAT words mean in this codebase',
};
