import * as vscode from 'vscode';
import * as path from 'path';
import { SpecFile, SpecContext, SpecSection, SPEC_FILES } from '../types';

export class SpecReader {

  private static getSpecFolder(): string | undefined {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) return undefined;
    const config = vscode.workspace.getConfiguration('specmind');
    const folderName = config.get<string>('specContextFolder', '.speccontext');
    return path.join(workspaceFolder.uri.fsPath, folderName);
  }

  static async readAll(): Promise<SpecContext> {
    const specFolder = this.getSpecFolder();
    if (!specFolder) {
      return { files: [], totalLines: 0, lastUpdated: new Date(), projectName: 'Unknown' };
    }

    const files: SpecFile[] = [];

    for (const fileName of Object.values(SPEC_FILES)) {
      const filePath = path.join(specFolder, fileName);
      try {
        const uri = vscode.Uri.file(filePath);
        const bytes = await vscode.workspace.fs.readFile(uri);
        const content = Buffer.from(bytes).toString('utf8');
        const stat = await vscode.workspace.fs.stat(uri);

        files.push({
          name: fileName,
          path: filePath,
          content,
          lastUpdated: new Date(stat.mtime),
          sections: this.parseSections(content),
        });
      } catch {
        // File doesn't exist yet — skip it
      }
    }

    const totalLines = files.reduce((sum, f) => sum + f.content.split('\n').length, 0);
    const projectName = vscode.workspace.workspaceFolders?.[0]?.name ?? 'Project';

    return { files, totalLines, lastUpdated: new Date(), projectName };
  }

  static async readFile(fileName: string): Promise<SpecFile | null> {
    const specFolder = this.getSpecFolder();
    if (!specFolder) return null;

    const filePath = path.join(specFolder, fileName);
    try {
      const uri = vscode.Uri.file(filePath);
      const bytes = await vscode.workspace.fs.readFile(uri);
      const content = Buffer.from(bytes).toString('utf8');
      const stat = await vscode.workspace.fs.stat(uri);
      return {
        name: fileName,
        path: filePath,
        content,
        lastUpdated: new Date(stat.mtime),
        sections: this.parseSections(content),
      };
    } catch {
      return null;
    }
  }

  static parseSections(content: string): SpecSection[] {
    const lines = content.split('\n');
    const sections: SpecSection[] = [];
    let currentHeading = '';
    let currentLineStart = 0;
    let currentLines: string[] = [];

    lines.forEach((line, index) => {
      if (line.startsWith('## ') || line.startsWith('# ')) {
        if (currentHeading) {
          sections.push({
            heading: currentHeading,
            content: currentLines.join('\n'),
            lineStart: currentLineStart,
            lineEnd: index - 1,
          });
        }
        currentHeading = line.replace(/^#+\s/, '');
        currentLineStart = index;
        currentLines = [];
      } else {
        currentLines.push(line);
      }
    });

    if (currentHeading) {
      sections.push({
        heading: currentHeading,
        content: currentLines.join('\n'),
        lineStart: currentLineStart,
        lineEnd: lines.length - 1,
      });
    }

    return sections;
  }

  static async specFolderExists(): Promise<boolean> {
    const specFolder = this.getSpecFolder();
    if (!specFolder) return false;
    try {
      await vscode.workspace.fs.stat(vscode.Uri.file(specFolder));
      return true;
    } catch {
      return false;
    }
  }

  static formatForPrompt(context: SpecContext, maxTokens: number = 8000): string {
    let result = '';
    let approxTokens = 0;
    const tokensPerChar = 0.25;

    for (const file of context.files) {
      if (file.content.trim().length === 0) continue;
      const section = `\n==== ${file.name} ====\n${file.content}\n`;
      approxTokens += section.length * tokensPerChar;
      if (approxTokens > maxTokens) {
        result += `\n==== ${file.name} ====\n[truncated — file too large]\n`;
        continue;
      }
      result += section;
    }
    return result;
  }
}
