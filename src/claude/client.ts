import * as vscode from 'vscode';
import { SpecContext, ClaudeResponse, ChatMessage } from '../types';
import { PromptBuilder } from './promptBuilder';
import { ResponseParser } from './responseParser';

const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-6';

export class ClaudeClient {

  static async send(
    userMessage: string,
    specContext: SpecContext,
    conversationHistory: ChatMessage[],
    extensionContext: vscode.ExtensionContext
  ): Promise<ClaudeResponse> {

    const apiKey = await extensionContext.secrets.get('claudeApiKey');
    if (!apiKey) {
      throw new Error('Claude API key not set. Run "SpecMind: Set Claude API Key" command.');
    }

    const systemPrompt = PromptBuilder.buildSystemPrompt(specContext);

    // Build messages array from history
    const messages = [
      ...conversationHistory.map(msg => ({
        role: msg.role,
        content: msg.content,
      })),
      { role: 'user', content: userMessage },
    ];

    const response = await fetch(CLAUDE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 8000,
        system: systemPrompt,
        messages,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Claude API error: ${response.status} — ${error}`);
    }

    const data = await response.json() as any;
    const rawText = data.content[0].text;
    return ResponseParser.parse(rawText);
  }

  static async askOnboarding(
    question: string,
    specContext: SpecContext,
    extensionContext: vscode.ExtensionContext
  ): Promise<string> {

    const apiKey = await extensionContext.secrets.get('claudeApiKey');
    if (!apiKey) throw new Error('API key not set');

    const systemPrompt = PromptBuilder.buildOnboardingPrompt(specContext, question);

    const response = await fetch(CLAUDE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 2000,
        messages: [{ role: 'user', content: question }],
        system: systemPrompt,
      }),
    });

    const data = await response.json() as any;
    return data.content[0].text;
  }
}
