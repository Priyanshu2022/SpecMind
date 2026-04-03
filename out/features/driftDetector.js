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
exports.DriftDetector = void 0;
const vscode = __importStar(require("vscode"));
const specReader_1 = require("../core/specReader");
class DriftDetector {
    static async checkCurrentFile(context) {
        const editor = vscode.window.activeTextEditor;
        if (!editor)
            return [];
        const document = editor.document;
        const code = document.getText();
        const fileName = document.fileName;
        const specContext = await specReader_1.SpecReader.readAll();
        if (specContext.files.length === 0)
            return [];
        vscode.window.showInformationMessage('SpecMind: Running drift check...');
        try {
            const apiKey = await context.secrets.get('claudeApiKey');
            if (!apiKey)
                throw new Error('API key not set');
            const prompt = `Analyze this code for spec drift.

SPEC CONTEXT:
${specReader_1.SpecReader.formatForPrompt(specContext)}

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
            const data = await response.json();
            const text = data.content[0].text.trim();
            const warnings = JSON.parse(text);
            this.applyDiagnostics(document, warnings);
            return warnings;
        }
        catch (err) {
            vscode.window.showErrorMessage(`SpecMind drift check failed: ${err.message}`);
            return [];
        }
    }
    static applyDiagnostics(document, warnings) {
        const diagnostics = warnings.map(w => {
            const line = Math.max(0, (w.line || 1) - 1);
            const range = document.lineAt(line).range;
            const diagnostic = new vscode.Diagnostic(range, `[SpecMind] ${w.message} (${w.specReference})`, w.severity === 'error'
                ? vscode.DiagnosticSeverity.Error
                : vscode.DiagnosticSeverity.Warning);
            diagnostic.source = 'SpecMind';
            return diagnostic;
        });
        this.diagnostics.set(document.uri, diagnostics);
        vscode.window.showInformationMessage(`SpecMind: Drift check complete — ${warnings.length} issue(s) found`);
    }
    static clearDiagnostics() {
        this.diagnostics.clear();
    }
}
exports.DriftDetector = DriftDetector;
DriftDetector.diagnostics = vscode.languages.createDiagnosticCollection('specmind-drift');
