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
exports.ChatPanel = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const client_1 = require("../claude/client");
const specReader_1 = require("../core/specReader");
const specWriter_1 = require("../core/specWriter");
class ChatPanel {
    constructor(panel, context) {
        this._conversationHistory = [];
        this._disposables = [];
        this._panel = panel;
        this._extensionContext = context;
        this._panel.webview.html = this._getHtmlContent();
        this._setWebviewMessageListener();
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
    }
    static render(context) {
        if (ChatPanel.currentPanel) {
            ChatPanel.currentPanel._panel.reveal(vscode.ViewColumn.Two);
            return;
        }
        const panel = vscode.window.createWebviewPanel('specmindChat', 'SpecMind', vscode.ViewColumn.Two, {
            enableScripts: true,
            retainContextWhenHidden: true,
            localResourceRoots: [
                vscode.Uri.joinPath(context.extensionUri, 'media')
            ],
        });
        ChatPanel.currentPanel = new ChatPanel(panel, context);
    }
    _setWebviewMessageListener() {
        this._panel.webview.onDidReceiveMessage(async (message) => {
            switch (message.type) {
                case 'sendMessage':
                    await this._handleUserMessage(message.text);
                    break;
                case 'clearHistory':
                    this._conversationHistory = [];
                    this._panel.webview.postMessage({ type: 'cleared' });
                    break;
                case 'openSpecFile':
                    await this._openSpecFile(message.fileName);
                    break;
            }
        }, undefined, this._disposables);
    }
    async _handleUserMessage(userText) {
        // Show loading
        this._panel.webview.postMessage({ type: 'thinking', text: 'Reading spec context...' });
        try {
            // Read current spec
            const specContext = await specReader_1.SpecReader.readAll();
            const specFiles = specContext.files.length;
            const specLines = specContext.totalLines;
            this._panel.webview.postMessage({
                type: 'thinking',
                text: `Loaded ${specFiles} spec files (${specLines} lines). Asking Claude...`,
            });
            // Add to history
            this._conversationHistory.push({
                role: 'user',
                content: userText,
                timestamp: new Date(),
            });
            // Ask Claude
            const response = await client_1.ClaudeClient.send(userText, specContext, this._conversationHistory.slice(-10), // last 10 messages for context
            this._extensionContext);
            // Add assistant response to history
            this._conversationHistory.push({
                role: 'assistant',
                content: response.explanation + (response.code ? `\n\`\`\`${response.language}\n${response.code}\n\`\`\`` : ''),
                timestamp: new Date(),
                specUpdates: response.specUpdates,
                code: response.code,
            });
            // Send response to webview
            this._panel.webview.postMessage({
                type: 'response',
                code: response.code,
                language: response.language,
                explanation: response.explanation,
                specUpdates: response.specUpdates.map(u => u.fileName),
                filesAffected: response.filesAffected,
            });
            // Auto-update spec files if enabled
            const config = vscode.workspace.getConfiguration('specmind');
            if (config.get('autoUpdateSpec', true) && response.specUpdates.length > 0) {
                const updatedFiles = await specWriter_1.SpecWriter.applyUpdates(response.specUpdates);
                this._panel.webview.postMessage({
                    type: 'specUpdated',
                    files: updatedFiles,
                });
                // Notify spec explorer to refresh
                vscode.commands.executeCommand('specmind.refreshSpec');
            }
        }
        catch (err) {
            this._panel.webview.postMessage({
                type: 'error',
                message: err.message,
            });
        }
    }
    async _openSpecFile(fileName) {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder)
            return;
        const filePath = path.join(workspaceFolder.uri.fsPath, '.speccontext', fileName);
        const doc = await vscode.workspace.openTextDocument(filePath);
        await vscode.window.showTextDocument(doc, vscode.ViewColumn.Three);
    }
    _getHtmlContent() {
        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SpecMind</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: var(--vscode-font-family);
      font-size: var(--vscode-font-size);
      color: var(--vscode-foreground);
      background: var(--vscode-editor-background);
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
    }
    #header {
      padding: 10px 14px;
      background: var(--vscode-titleBar-activeBackground);
      border-bottom: 1px solid var(--vscode-widget-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    #header h2 { font-size: 13px; font-weight: 600; }
    #spec-status {
      font-size: 11px;
      color: var(--vscode-descriptionForeground);
    }
    #messages {
      flex: 1;
      overflow-y: auto;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .message {
      padding: 10px 12px;
      border-radius: 6px;
      max-width: 100%;
      word-wrap: break-word;
    }
    .message.user {
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
      align-self: flex-end;
      max-width: 80%;
    }
    .message.assistant {
      background: var(--vscode-editor-inactiveSelectionBackground);
      align-self: flex-start;
      width: 100%;
    }
    .message.thinking {
      background: transparent;
      color: var(--vscode-descriptionForeground);
      font-style: italic;
      font-size: 12px;
      padding: 4px 0;
    }
    .message.error {
      background: var(--vscode-inputValidation-errorBackground);
      border: 1px solid var(--vscode-inputValidation-errorBorder);
    }
    .code-block {
      background: var(--vscode-editor-background);
      border: 1px solid var(--vscode-widget-border);
      border-radius: 4px;
      padding: 10px;
      margin-top: 8px;
      font-family: var(--vscode-editor-font-family);
      font-size: 12px;
      overflow-x: auto;
      white-space: pre;
    }
    .spec-updated-banner {
      background: var(--vscode-diffEditor-insertedTextBackground);
      border: 1px solid var(--vscode-gitDecoration-addedResourceForeground);
      border-radius: 4px;
      padding: 6px 10px;
      margin-top: 8px;
      font-size: 11px;
    }
    .spec-file-link {
      color: var(--vscode-textLink-foreground);
      cursor: pointer;
      text-decoration: underline;
      margin-right: 8px;
    }
    #input-area {
      padding: 10px 14px;
      border-top: 1px solid var(--vscode-widget-border);
      display: flex;
      gap: 8px;
      align-items: flex-end;
    }
    #user-input {
      flex: 1;
      background: var(--vscode-input-background);
      color: var(--vscode-input-foreground);
      border: 1px solid var(--vscode-input-border);
      border-radius: 4px;
      padding: 8px 10px;
      font-family: var(--vscode-font-family);
      font-size: var(--vscode-font-size);
      resize: none;
      min-height: 38px;
      max-height: 120px;
      outline: none;
    }
    #user-input:focus { border-color: var(--vscode-focusBorder); }
    #send-btn {
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
      border: none;
      border-radius: 4px;
      padding: 8px 14px;
      cursor: pointer;
      font-size: 13px;
      height: 38px;
    }
    #send-btn:hover { background: var(--vscode-button-hoverBackground); }
    #send-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .explanation { margin-bottom: 8px; line-height: 1.5; }
    .lang-tag {
      font-size: 10px;
      color: var(--vscode-descriptionForeground);
      margin-bottom: 4px;
    }
    #clear-btn {
      background: transparent;
      color: var(--vscode-descriptionForeground);
      border: 1px solid var(--vscode-widget-border);
      border-radius: 4px;
      padding: 4px 8px;
      cursor: pointer;
      font-size: 11px;
    }
  </style>
</head>
<body>
  <div id="header">
    <h2>📋 SpecMind</h2>
    <div style="display:flex;align-items:center;gap:8px;">
      <span id="spec-status">Loading spec...</span>
      <button id="clear-btn" onclick="clearHistory()">Clear</button>
    </div>
  </div>

  <div id="messages">
    <div class="message thinking">
      SpecMind loaded. Ask me to write code — I'll update your spec automatically.
    </div>
  </div>

  <div id="input-area">
    <textarea
      id="user-input"
      placeholder="Ask Claude to write code, or ask a question about your codebase..."
      rows="1"
    ></textarea>
    <button id="send-btn" onclick="sendMessage()">Send</button>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    let isLoading = false;

    // Auto-resize textarea
    document.getElementById('user-input').addEventListener('input', function() {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 120) + 'px';
    });

    // Enter to send (Shift+Enter for newline)
    document.getElementById('user-input').addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    function sendMessage() {
      if (isLoading) return;
      const input = document.getElementById('user-input');
      const text = input.value.trim();
      if (!text) return;

      addMessage('user', text);
      input.value = '';
      input.style.height = 'auto';
      setLoading(true);

      vscode.postMessage({ type: 'sendMessage', text });
    }

    function clearHistory() {
      document.getElementById('messages').innerHTML = '';
      vscode.postMessage({ type: 'clearHistory' });
    }

    function openSpecFile(fileName) {
      vscode.postMessage({ type: 'openSpecFile', fileName });
    }

    function addMessage(role, content) {
      const messages = document.getElementById('messages');
      const div = document.createElement('div');
      div.className = 'message ' + role;
      div.textContent = content;
      messages.appendChild(div);
      messages.scrollTop = messages.scrollHeight;
      return div;
    }

    function setLoading(loading) {
      isLoading = loading;
      document.getElementById('send-btn').disabled = loading;
    }

    window.addEventListener('message', event => {
      const message = event.data;
      const messages = document.getElementById('messages');

      // Remove previous thinking message
      const thinkingMsgs = messages.querySelectorAll('.thinking');
      thinkingMsgs.forEach(m => m.remove());

      switch (message.type) {
        case 'thinking': {
          const div = document.createElement('div');
          div.className = 'message thinking';
          div.textContent = '⏳ ' + message.text;
          messages.appendChild(div);
          messages.scrollTop = messages.scrollHeight;
          break;
        }

        case 'response': {
          setLoading(false);
          const div = document.createElement('div');
          div.className = 'message assistant';

          let html = '';
          if (message.explanation) {
            html += '<div class="explanation">' + escapeHtml(message.explanation) + '</div>';
          }
          if (message.code) {
            html += '<div class="lang-tag">' + (message.language || 'code') + '</div>';
            html += '<div class="code-block">' + escapeHtml(message.code) + '</div>';
          }
          div.innerHTML = html;
          messages.appendChild(div);
          messages.scrollTop = messages.scrollHeight;
          break;
        }

        case 'specUpdated': {
          const div = document.createElement('div');
          div.className = 'spec-updated-banner';
          let html = '📋 Spec updated: ';
          message.files.forEach(f => {
            html += '<span class="spec-file-link" onclick="openSpecFile(\\'' + f + '\\')">' + f + '</span>';
          });
          div.innerHTML = html;
          messages.lastElementChild?.appendChild(div);
          messages.scrollTop = messages.scrollHeight;

          // Update status
          document.getElementById('spec-status').textContent =
            message.files.length + ' files updated';
          break;
        }

        case 'error': {
          setLoading(false);
          const div = document.createElement('div');
          div.className = 'message error';
          div.textContent = '❌ ' + message.message;
          messages.appendChild(div);
          messages.scrollTop = messages.scrollHeight;
          break;
        }

        case 'cleared': {
          document.getElementById('messages').innerHTML = '';
          break;
        }
      }
    });

    function escapeHtml(text) {
      return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  </script>
</body>
</html>`;
    }
    dispose() {
        ChatPanel.currentPanel = undefined;
        this._panel.dispose();
        this._disposables.forEach(d => d.dispose());
    }
}
exports.ChatPanel = ChatPanel;
