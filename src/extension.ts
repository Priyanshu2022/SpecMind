import * as vscode from 'vscode';
import { ChatPanel } from './ui/chatPanel';
import { SpecExplorerProvider } from './ui/specExplorer';
import { SpecHoverProvider } from './ui/hoverProvider';
import { SpecInitializer } from './core/specInitializer';
import { DriftDetector } from './features/driftDetector';
import { SpecReader } from './core/specReader';

export async function activate(context: vscode.ExtensionContext): Promise<void> {

  // ── Register Commands ───────────────────────────────────────────────

  // Open Chat Panel
  context.subscriptions.push(
    vscode.commands.registerCommand('specmind.openChat', () => {
      ChatPanel.render(context);
    })
  );

  // Initialize Spec
  context.subscriptions.push(
    vscode.commands.registerCommand('specmind.initSpec', async () => {
      await SpecInitializer.initialize();
      vscode.commands.executeCommand('specmind.refreshSpec');
    })
  );

  // Set API Key
  context.subscriptions.push(
    vscode.commands.registerCommand('specmind.setApiKey', async () => {
      const key = await vscode.window.showInputBox({
        prompt: 'Enter your Anthropic Claude API Key',
        password: true,
        placeHolder: 'sk-ant-...',
        ignoreFocusOut: true,
      });
      if (key) {
        await context.secrets.store('claudeApiKey', key);
        vscode.window.showInformationMessage('SpecMind: API key saved securely ✅');
      }
    })
  );

  // Run Drift Check
  context.subscriptions.push(
    vscode.commands.registerCommand('specmind.runDriftCheck', async () => {
      await DriftDetector.checkCurrentFile(context);
    })
  );

  // Open Spec File
  context.subscriptions.push(
    vscode.commands.registerCommand('specmind.openSpecFile', async (fileName: string) => {
      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
      if (!workspaceFolder) return;
      const filePath = vscode.Uri.joinPath(
        workspaceFolder.uri, '.speccontext', fileName
      );
      try {
        const doc = await vscode.workspace.openTextDocument(filePath);
        await vscode.window.showTextDocument(doc);
      } catch {
        vscode.window.showErrorMessage(`SpecMind: Could not open ${fileName}`);
      }
    })
  );

  // ── Register Spec Explorer ──────────────────────────────────────────

  const specExplorer = new SpecExplorerProvider();

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('specmindExplorer', specExplorer)
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('specmind.refreshSpec', () => {
      specExplorer.refresh();
    })
  );

  // ── Register Hover Provider ─────────────────────────────────────────

  context.subscriptions.push(
    vscode.languages.registerHoverProvider(
      ['typescript', 'javascript', 'java', 'go', 'python', 'rust'],
      new SpecHoverProvider()
    )
  );

  // ── Auto-init on first open ─────────────────────────────────────────

  const specExists = await SpecReader.specFolderExists();

  if (!specExists) {
    const action = await vscode.window.showInformationMessage(
      'SpecMind: No .speccontext folder found. Initialize spec for this project?',
      'Initialize',
      'Not Now'
    );
    if (action === 'Initialize') {
      await SpecInitializer.initialize();
      specExplorer.refresh();
    }
  } else {
    specExplorer.refresh();
  }

  // ── Status Bar ──────────────────────────────────────────────────────

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.text = '$(book) SpecMind';
  statusBar.command = 'specmind.openChat';
  statusBar.tooltip = 'Open SpecMind Chat';
  statusBar.show();
  context.subscriptions.push(statusBar);

  // Update status bar with spec info
  const specContext = await SpecReader.readAll();
  if (specContext.files.length > 0) {
    statusBar.text = `$(book) SpecMind · ${specContext.totalLines} lines`;
  }
}

export function deactivate(): void {}
