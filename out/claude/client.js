"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClaudeClient = void 0;
const promptBuilder_1 = require("./promptBuilder");
const responseParser_1 = require("./responseParser");
const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-6';
class ClaudeClient {
    static async send(userMessage, specContext, conversationHistory, extensionContext) {
        const apiKey = await extensionContext.secrets.get('claudeApiKey');
        if (!apiKey) {
            throw new Error('Claude API key not set. Run "SpecMind: Set Claude API Key" command.');
        }
        const systemPrompt = promptBuilder_1.PromptBuilder.buildSystemPrompt(specContext);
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
        const data = await response.json();
        const rawText = data.content[0].text;
        return responseParser_1.ResponseParser.parse(rawText);
    }
    static async askOnboarding(question, specContext, extensionContext) {
        const apiKey = await extensionContext.secrets.get('claudeApiKey');
        if (!apiKey)
            throw new Error('API key not set');
        const systemPrompt = promptBuilder_1.PromptBuilder.buildOnboardingPrompt(specContext, question);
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
        const data = await response.json();
        return data.content[0].text;
    }
}
exports.ClaudeClient = ClaudeClient;
