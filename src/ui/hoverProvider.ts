import * as vscode from 'vscode';
import { SpecReader } from '../core/specReader';

export class SpecHoverProvider implements vscode.HoverProvider {

  async provideHover(
    document: vscode.TextDocument,
    position: vscode.Position
  ): Promise<vscode.Hover | null> {

    const context = await SpecReader.readAll();
    if (context.files.length === 0) return null;

    const wordRange = document.getWordRangeAtPosition(position);
    if (!wordRange) return null;

    const word = document.getText(wordRange);

    // Check glossary first
    const glossary = context.files.find(f => f.name === 'glossary.md');
    if (glossary) {
      const termMatch = this.findTermInGlossary(word, glossary.content);
      if (termMatch) {
        const md = new vscode.MarkdownString();
        md.appendMarkdown(`**📖 SpecMind Glossary**\n\n${termMatch}`);
        return new vscode.Hover(md, wordRange);
      }
    }

    // Check services for function/method names
    const services = context.files.find(f => f.name === 'services.md');
    if (services) {
      const serviceMatch = this.findInSpec(word, services.content);
      if (serviceMatch) {
        const md = new vscode.MarkdownString();
        md.appendMarkdown(`**📋 SpecMind — services.md**\n\n${serviceMatch}`);
        return new vscode.Hover(md, wordRange);
      }
    }

    return null;
  }

  private findTermInGlossary(term: string, content: string): string | null {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].toLowerCase().includes(term.toLowerCase()) && lines[i].startsWith('##')) {
        const definition = lines.slice(i, i + 5).join('\n');
        return definition;
      }
    }
    return null;
  }

  private findInSpec(term: string, content: string): string | null {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].toLowerCase().includes(term.toLowerCase())) {
        const start = Math.max(0, i - 1);
        const end = Math.min(lines.length, i + 4);
        return lines.slice(start, end).join('\n');
      }
    }
    return null;
  }
}
