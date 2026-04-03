import * as vscode from 'vscode';
import { SpecReader } from '../core/specReader';
import { DriftWarning } from '../types';

export class DriftDetector {

  private static diagnostics = vscode.languages.createDiagnosticCollection('specmind-drift');

  static async checkCurrentFile(
    context: vscode.ExtensionContext
  ): Promise<DriftWarning[]> {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return [];

    const document = editor.document;
    const code = document.getText();
    const fileName = document.fileName;
    const specContext = await SpecReader.readAll();

    if (specContext.files.length === 0) return [];

    vscode.window.showInformationMessage('SpecMind: Running drift check...');

    try {
      const apiKey = await context.secrets.get('claudeApiKey');
      if (!apiKey) throw new Error('API key not set');

      const prompt = `Analyze this code for spec drift.

SPEC CONTEXT:
${SpecReader.formatForPrompt(specContext)}

CODE FROM FILE (${fileName}):
\`\`\`
${code.substring(0, 3000)}
\`\`\`

Find anywhere the code contradicts or misses requirements from the spec.
Return as JSON array:
[
  {
    "line": 15,
    "message": "Spec requires 404 response for missing resource, code returns 200 with null",
    "specReference": "services.md — Error Handling",
    "severity": "warning"
  }
]
Return empty array [] if no drift found. Return ONLY JSON, nothing else.`;

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 2000,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      const data = await response.json() as any;
      const text = data.content[0].text.trim();
      const warnings: DriftWarning[] = JSON.parse(text);

      this.applyDiagnostics(document, warnings);
      return warnings;

    } catch (err: any) {
      vscode.window.showErrorMessage(`SpecMind drift check failed: ${err.message}`);
      return [];
    }
  }

  private static applyDiagnostics(
    document: vscode.TextDocument,
    warnings: DriftWarning[]
  ): void {
    const diagnostics: vscode.Diagnostic[] = warnings.map(w => {
      const line = Math.max(0, (w.line || 1) - 1);
      const range = document.lineAt(line).range;
      const diagnostic = new vscode.Diagnostic(
        range,
        `[SpecMind] ${w.message} (${w.specReference})`,
        w.severity === 'error'
          ? vscode.DiagnosticSeverity.Error
          : vscode.DiagnosticSeverity.Warning
      );
      diagnostic.source = 'SpecMind';
      return diagnostic;
    });

    this.diagnostics.set(document.uri, diagnostics);
    vscode.window.showInformationMessage(
      `SpecMind: Drift check complete — ${warnings.length} issue(s) found`
    );
  }

  static clearDiagnostics(): void {
    this.diagnostics.clear();
  }
}
