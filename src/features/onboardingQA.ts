import * as vscode from 'vscode';
import { ClaudeClient } from '../claude/client';
import { SpecReader } from '../core/specReader';

export class OnboardingQA {

  static async ask(
    question: string,
    context: vscode.ExtensionContext
  ): Promise<string> {
    const specContext = await SpecReader.readAll();
    return ClaudeClient.askOnboarding(question, specContext, context);
  }

  static async openQuickAsk(context: vscode.ExtensionContext): Promise<void> {
    const question = await vscode.window.showInputBox({
      prompt: 'Ask a question about your codebase (answered from spec)',
      placeHolder: 'What does the auth service do?',
      ignoreFocusOut: true,
    });

    if (!question) return;

    vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: 'SpecMind: Searching spec...' },
      async () => {
        try {
          const answer = await this.ask(question, context);
          const panel = vscode.window.createWebviewPanel(
            'specmindAnswer',
            'SpecMind Answer',
            vscode.ViewColumn.Beside,
            { enableScripts: false }
          );
          panel.webview.html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: var(--vscode-font-family); padding: 20px; line-height: 1.6; }
    h2 { font-size: 14px; color: var(--vscode-descriptionForeground); }
    pre { background: var(--vscode-editor-background); padding: 10px; border-radius: 4px; }
  </style>
</head>
<body>
  <h2>Q: ${question}</h2>
  <div>${answer.replace(/\n/g, '<br>')}</div>
</body>
</html>`;
        } catch (err: any) {
          vscode.window.showErrorMessage(`SpecMind: ${err.message}`);
        }
      }
    );
  }
}
