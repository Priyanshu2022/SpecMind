import * as vscode from 'vscode';
import * as path from 'path';
import { SpecUpdate } from '../types';

export class SpecWriter {

  private static getSpecFolder(): string {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) throw new Error('No workspace open');
    const config = vscode.workspace.getConfiguration('specmind');
    const folderName = config.get<string>('specContextFolder', '.speccontext');
    return path.join(workspaceFolder.uri.fsPath, folderName);
  }

  static async applyUpdates(updates: SpecUpdate[]): Promise<string[]> {
    const updatedFiles: string[] = [];

    for (const update of updates) {
      try {
        await this.applyUpdate(update);
        updatedFiles.push(update.fileName);
      } catch (err) {
        vscode.window.showErrorMessage(`SpecMind: Failed to update ${update.fileName}: ${err}`);
      }
    }

    return updatedFiles;
  }

  static async applyUpdate(update: SpecUpdate): Promise<void> {
    const specFolder = this.getSpecFolder();
    const filePath = path.join(specFolder, update.fileName);
    const uri = vscode.Uri.file(filePath);

    let existingContent = '';
    try {
      const bytes = await vscode.workspace.fs.readFile(uri);
      existingContent = Buffer.from(bytes).toString('utf8');
    } catch {
      // File doesn't exist — create fresh
    }

    let newContent: string;

    if (update.operation === 'replace' || existingContent.trim() === '') {
      newContent = update.content;
    } else if (update.operation === 'append') {
      newContent = existingContent.trimEnd() + '\n\n' + update.content;
    } else {
      // Smart merge — update operation
      newContent = this.smartMerge(existingContent, update.content);
    }

    // Add timestamp comment at top if first time
    if (!existingContent.includes('<!-- SpecMind')) {
      const header = `<!-- SpecMind auto-generated — do not edit manually -->\n<!-- Last updated: ${new Date().toISOString()} -->\n\n`;
      newContent = header + newContent;
    } else {
      // Update timestamp
      newContent = newContent.replace(
        /<!-- Last updated: .+ -->/,
        `<!-- Last updated: ${new Date().toISOString()} -->`
      );
    }

    await vscode.workspace.fs.writeFile(uri, Buffer.from(newContent, 'utf8'));
  }

  // Smart merge: if a section heading already exists, update it.
  // If it doesn't exist, append it.
  private static smartMerge(existing: string, newContent: string): string {
    const newSections = this.extractSections(newContent);
    let result = existing;

    for (const section of newSections) {
      const headingPattern = new RegExp(
        `(##?\\s+${this.escapeRegex(section.heading)}[\\s\\S]*?)(?=\\n##? |$)`,
        'g'
      );

      if (headingPattern.test(result)) {
        // Replace existing section
        result = result.replace(headingPattern, section.fullText);
      } else {
        // Append new section
        result = result.trimEnd() + '\n\n' + section.fullText;
      }
    }

    return result;
  }

  private static extractSections(content: string): Array<{ heading: string; fullText: string }> {
    const sections: Array<{ heading: string; fullText: string }> = [];
    const lines = content.split('\n');
    let currentHeading = '';
    let currentLines: string[] = [];

    for (const line of lines) {
      if (line.match(/^##? /)) {
        if (currentHeading) {
          sections.push({ heading: currentHeading, fullText: currentLines.join('\n') });
        }
        currentHeading = line.replace(/^##? /, '');
        currentLines = [line];
      } else {
        currentLines.push(line);
      }
    }

    if (currentHeading) {
      sections.push({ heading: currentHeading, fullText: currentLines.join('\n') });
    }

    return sections;
  }

  private static escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
