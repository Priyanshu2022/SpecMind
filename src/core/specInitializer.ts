import * as vscode from 'vscode';
import * as path from 'path';
import { SPEC_FILES, SPEC_FILE_DESCRIPTIONS } from '../types';

const INITIAL_CONTENT: Record<string, string> = {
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

export class SpecInitializer {

  static async initialize(): Promise<void> {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      vscode.window.showErrorMessage('SpecMind: No workspace folder open');
      return;
    }

    const config = vscode.workspace.getConfiguration('specmind');
    const folderName = config.get<string>('specContextFolder', '.speccontext');
    const specFolder = path.join(workspaceFolder.uri.fsPath, folderName);
    const specFolderUri = vscode.Uri.file(specFolder);

    // Create folder
    try {
      await vscode.workspace.fs.createDirectory(specFolderUri);
    } catch {
      // Already exists
    }

    // Create each spec file
    let created = 0;
    for (const fileName of Object.values(SPEC_FILES)) {
      const filePath = path.join(specFolder, fileName);
      const fileUri = vscode.Uri.file(filePath);

      try {
        await vscode.workspace.fs.stat(fileUri);
        // File already exists — skip
      } catch {
        // Doesn't exist — create it
        const content = INITIAL_CONTENT[fileName] || `# ${fileName}\n\n`;
        await vscode.workspace.fs.writeFile(fileUri, Buffer.from(content, 'utf8'));
        created++;
      }
    }

    // Create .gitignore entry suggestion
    vscode.window.showInformationMessage(
      `SpecMind: Initialized ${created} spec files in .speccontext/`,
      'Open Spec Folder'
    ).then(action => {
      if (action === 'Open Spec Folder') {
        vscode.commands.executeCommand('vscode.openFolder', specFolderUri);
      }
    });
  }
}
