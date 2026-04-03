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
exports.CoverageReport = void 0;
const vscode = __importStar(require("vscode"));
const specReader_1 = require("../core/specReader");
class CoverageReport {
    static async generate(context) {
        const specContext = await specReader_1.SpecReader.readAll();
        if (specContext.files.length === 0) {
            return {
                totalRequirements: 0,
                implementedRequirements: 0,
                testedRequirements: 0,
                coveragePercent: 0,
                uncoveredItems: [],
            };
        }
        const apiKey = await context.secrets.get('claudeApiKey');
        if (!apiKey)
            throw new Error('API key not set');
        const prompt = `Analyze this spec and estimate coverage.

SPEC:
${specReader_1.SpecReader.formatForPrompt(specContext)}

Return JSON:
{
  "totalRequirements": <number>,
  "implementedRequirements": <number>,
  "testedRequirements": <number>,
  "coveragePercent": <number>,
  "uncoveredItems": ["<item1>", "<item2>"]
}
Return ONLY JSON.`;
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
            },
            body: JSON.stringify({
                model: 'claude-sonnet-4-6',
                max_tokens: 1000,
                messages: [{ role: 'user', content: prompt }],
            }),
        });
        const data = await response.json();
        return JSON.parse(data.content[0].text.trim());
    }
    static showReport(coverage) {
        const panel = vscode.window.createWebviewPanel('specmindCoverage', 'SpecMind Coverage Report', vscode.ViewColumn.One, { enableScripts: false });
        panel.webview.html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: var(--vscode-font-family); padding: 20px; }
    h1 { font-size: 18px; }
    .stat { margin: 10px 0; }
    .bar { height: 16px; background: var(--vscode-progressBar-background); border-radius: 4px; }
    ul { margin-top: 10px; }
  </style>
</head>
<body>
  <h1>SpecMind Coverage Report</h1>
  <div class="stat">Total Requirements: <strong>${coverage.totalRequirements}</strong></div>
  <div class="stat">Implemented: <strong>${coverage.implementedRequirements}</strong></div>
  <div class="stat">Tested: <strong>${coverage.testedRequirements}</strong></div>
  <div class="stat">Coverage: <strong>${coverage.coveragePercent}%</strong></div>
  <div class="bar" style="width:${coverage.coveragePercent}%"></div>
  <h2 style="margin-top:20px">Uncovered Items</h2>
  <ul>${coverage.uncoveredItems.map(i => `<li>${i}</li>`).join('')}</ul>
</body>
</html>`;
    }
}
exports.CoverageReport = CoverageReport;
