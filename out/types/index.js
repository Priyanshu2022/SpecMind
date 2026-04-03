"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SPEC_FILE_DESCRIPTIONS = exports.SPEC_FILES = void 0;
exports.SPEC_FILES = {
    FUNCTIONAL: 'functional.md',
    SERVICES: 'services.md',
    STORAGE: 'storage.md',
    CONSTRAINTS: 'constraints.md',
    DECISIONS: 'decisions.md',
    ERRORS: 'errors.md',
    GLOSSARY: 'glossary.md',
};
exports.SPEC_FILE_DESCRIPTIONS = {
    'functional.md': 'Features, user flows, business rules — WHAT the system does',
    'services.md': 'APIs, contracts, service dependencies — HOW services communicate',
    'storage.md': 'Schemas, relationships, access patterns — WHERE data lives',
    'constraints.md': 'Rules that must never be broken — security, compliance, limits',
    'decisions.md': 'Architectural decisions with reasoning — WHY choices were made',
    'errors.md': 'Error types, meanings, handling patterns — WHAT can go wrong',
    'glossary.md': 'Domain terms defined precisely — WHAT words mean in this codebase',
};
