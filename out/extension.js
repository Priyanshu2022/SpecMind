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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const chatPanel_1 = require("./ui/chatPanel");
const specExplorer_1 = require("./ui/specExplorer");
const hoverProvider_1 = require("./ui/hoverProvider");
const specInitializer_1 = require("./core/specInitializer");
const driftDetector_1 = require("./features/driftDetector");
const specReader_1 = require("./core/specReader");
async function activate(context) {
    // ── Register Commands ───────────────────────────────────────────────
    // Open Chat Panel
    context.subscriptions.push(vscode.commands.registerCommand('specmind.openChat', () => {
        chatPanel_1.ChatPanel.render(context);
    }));
    // Initialize Spec
    context.subscriptions.push(vscode.commands.registerCommand('specmind.initSpec', async () => {
        await specInitializer_1.SpecInitializer.initialize();
        vscode.commands.executeCommand('specmind.refreshSpec');
    }));
    // Set API Key
    context.subscriptions.push(vscode.commands.registerCommand('specmind.setApiKey', async () => {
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
    }));
    // Run Drift Check
    context.subscriptions.push(vscode.commands.registerCommand('specmind.runDriftCheck', async () => {
        await driftDetector_1.DriftDetector.checkCurrentFile(context);
    }));
    // Open Spec File
    context.subscriptions.push(vscode.commands.registerCommand('specmind.openSpecFile', async (fileName) => {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder)
            return;
        const filePath = vscode.Uri.joinPath(workspaceFolder.uri, '.speccontext', fileName);
        try {
            const doc = await vscode.workspace.openTextDocument(filePath);
            await vscode.window.showTextDocument(doc);
        }
        catch {
            vscode.window.showErrorMessage(`SpecMind: Could not open ${fileName}`);
        }
    }));
    // ── Register Spec Explorer ──────────────────────────────────────────
    const specExplorer = new specExplorer_1.SpecExplorerProvider();
    context.subscriptions.push(vscode.window.registerTreeDataProvider('specmindExplorer', specExplorer));
    context.subscriptions.push(vscode.commands.registerCommand('specmind.refreshSpec', () => {
        specExplorer.refresh();
    }));
    // ── Register Hover Provider ─────────────────────────────────────────
    context.subscriptions.push(vscode.languages.registerHoverProvider(['typescript', 'javascript', 'java', 'go', 'python', 'rust'], new hoverProvider_1.SpecHoverProvider()));
    // ── Auto-init on first open ─────────────────────────────────────────
    const specExists = await specReader_1.SpecReader.specFolderExists();
    if (!specExists) {
        const action = await vscode.window.showInformationMessage('SpecMind: No .speccontext folder found. Initialize spec for this project?', 'Initialize', 'Not Now');
        if (action === 'Initialize') {
            await specInitializer_1.SpecInitializer.initialize();
            specExplorer.refresh();
        }
    }
    else {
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
    const specContext = await specReader_1.SpecReader.readAll();
    if (specContext.files.length > 0) {
        statusBar.text = `$(book) SpecMind · ${specContext.totalLines} lines`;
    }
}
function deactivate() { }
