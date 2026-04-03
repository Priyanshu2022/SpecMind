import * as vscode from 'vscode';
import { SpecReader } from '../core/specReader';
import { SpecCoverage } from '../types';

export class CoverageReport {

  static async generate(context: vscode.ExtensionContext): Promise<SpecCoverage> {
    const specContext = await SpecReader.readAll();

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
    if (!apiKey) throw new Error('API key not set');

    const prompt = `Analyze this spec and estimate coverage.

SPEC:
${SpecReader.formatForPrompt(specContext)}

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

    const data = await response.json() as any;
    return JSON.parse(data.content[0].text.trim()) as SpecCoverage;
  }

  static showReport(coverage: SpecCoverage): void {
    const panel = vscode.window.createWebviewPanel(
      'specmindCoverage',
      'SpecMind Coverage Report',
      vscode.ViewColumn.One,
      { enableScripts: false }
    );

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
