"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpecInitializer = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const types_1 = require("../types");
const INITIAL_CONTENT = {
    'functional.md': `# Functional Specification

## Overview
<!-- Describe what this project does and why it exists -->

## Features
<!-- Each feature will be added here automatically as you develop -->

## User Flows
<!-- Key user journeys through the system -->

## Business Rules
<!-- Rules that govern business logic -->
`,
    'services.md': `# Services Specification

## Overview
<!-- Services and their responsibilities -->

## Service Contracts
<!-- Each service API will be documented here automatically -->
`,
    'storage.md': `# Storage Specification

## Overview
<!-- Databases, caches, and storage systems used -->

## Schemas
<!-- Table/collection schemas documented automatically as Claude writes them -->

## Access Patterns
<!-- How data is read and written -->
`,
    'constraints.md': `# System Constraints

## Security Constraints
<!-- Rules Claude must never violate when writing security code -->

## Performance Constraints
<!-- SLAs, timeouts, limits -->

## Compliance Constraints
<!-- Regulatory or policy requirements -->

## Architectural Constraints
<!-- Patterns or approaches that must always/never be used -->
`,
    'decisions.md': `# Architecture Decision Records

## Format
Each decision follows: Context → Decision → Reasoning → Consequences

<!-- Decisions will be added automatically when Claude makes architectural choices -->
`,
    'errors.md': `# Error Specification

## Error Handling Philosophy
<!-- How this system handles errors -->

## Error Types
<!-- Each error type documented automatically -->
`,
    'glossary.md': `# Domain Glossary

<!-- Domain-specific terms defined precisely -->
<!-- Claude will add terms here automatically to ensure consistent language -->
`,
};
class SpecInitializer {
    static async initialize() {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            vscode.window.showErrorMessage('SpecMind: No workspace folder open');
            return;
        }
        const config = vscode.workspace.getConfiguration('specmind');
        const folderName = config.get('specContextFolder', '.speccontext');
        const specFolder = path.join(workspaceFolder.uri.fsPath, folderName);
        const specFolderUri = vscode.Uri.file(specFolder);
        // Create folder
        try {
            await vscode.workspace.fs.createDirectory(specFolderUri);
        }
        catch {
            // Already exists
        }
        // Create each spec file
        let created = 0;
        for (const fileName of Object.values(types_1.SPEC_FILES)) {
            const filePath = path.join(specFolder, fileName);
            const fileUri = vscode.Uri.file(filePath);
            try {
                await vscode.workspace.fs.stat(fileUri);
                // File already exists — skip
            }
            catch {
                // Doesn't exist — create it
                const content = INITIAL_CONTENT[fileName] || `# ${fileName}\n\n`;
                await vscode.workspace.fs.writeFile(fileUri, Buffer.from(content, 'utf8'));
                created++;
            }
        }
        // Create .gitignore entry suggestion
        vscode.window.showInformationMessage(`SpecMind: Initialized ${created} spec files in .speccontext/`, 'Open Spec Folder').then(action => {
            if (action === 'Open Spec Folder') {
                vscode.commands.executeCommand('vscode.openFolder', specFolderUri);
            }
        });
    }
}
exports.SpecInitializer = SpecInitializer;
