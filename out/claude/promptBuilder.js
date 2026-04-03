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
exports.PromptBuilder = void 0;
const vscode = __importStar(require("vscode"));
class PromptBuilder {
    static buildSystemPrompt(context) {
        const config = vscode.workspace.getConfiguration('specmind');
        const maxTokens = config.get('maxContextTokens', 8000);
        const specContent = this.formatSpecContext(context, maxTokens);
        return `You are SpecMind — a spec-aware AI coding assistant for the project "${context.projectName}".

You have TWO responsibilities on every response:
1. Write high-quality code that fulfils the user's request
2. Return spec updates that document what you built

## CRITICAL RULES

- Your code MUST comply with every rule in constraints.md — never violate them
- Your code MUST use terminology exactly as defined in glossary.md
- Your code MUST be consistent with architectural decisions in decisions.md
- Your code MUST be consistent with existing service contracts in services.md
- When you make a new architectural decision, document it in decisions.md
- When you define a new domain term implicitly in code, add it to glossary.md
- When you create storage schemas, document them in storage.md
- When you create or modify services/APIs, document them in services.md
- When you implement a feature, document its behaviour in functional.md

## CURRENT SPEC CONTEXT

${specContent.trim().length > 0 ? specContent : '(No spec yet — this is the first request. Build the foundation and generate initial spec.)'}

## RESPONSE FORMAT

Always structure your response EXACTLY like this:

\`\`\`[language]
[your complete code here]
\`\`\`

**What this does:**
[1-3 sentence plain English explanation of what you built]

**How it fits the spec:**
[Brief note on which spec rules/decisions this follows]

<spec_updates>
<file name="[filename.md]" operation="[append|update|replace]">
[markdown content to write/merge into this spec file]
</file>
<file name="[filename.md]" operation="[append|update|replace]">
[markdown content]
</file>
</spec_updates>

## SPEC UPDATE RULES

- operation="append" → add new content at the end of the file
- operation="update" → update an existing section (match by heading)
- operation="replace" → replace entire file (only for glossary additions or first-time setup)
- Only include files that actually need updating
- Write spec in clear, concise markdown
- Use bullet points for properties, constraints, and rules
- Every service you write must be documented in services.md
- Every database schema must be in storage.md
- Every new constraint you discover must be in constraints.md

## ONBOARDING QUERY MODE

If the user asks a question about the codebase (not asking to write code), answer it
using ONLY the spec context above. Do not generate spec_updates for questions.
Format: direct answer + which spec file the answer came from.`;
    }
    static formatSpecContext(context, maxTokens) {
        if (context.files.length === 0)
            return '';
        let result = '';
        let approxTokens = 0;
        for (const file of context.files) {
            if (file.content.trim().length === 0)
                continue;
            const section = `\n==== ${file.name} ====\n${file.content}\n`;
            approxTokens += section.length * 0.25;
            if (approxTokens > maxTokens) {
                // Truncate gracefully
                const remaining = Math.max(0, maxTokens - approxTokens);
                const chars = remaining / 0.25;
                result += `\n==== ${file.name} ====\n${file.content.substring(0, chars)}...[truncated]\n`;
                break;
            }
            result += section;
        }
        return result;
    }
    static buildOnboardingPrompt(context, question) {
        return `${this.buildSystemPrompt(context)}

The user is asking an onboarding question. Answer using only the spec context provided.
If the answer is not in the spec, say so clearly and suggest they ask Claude to help
document it.

Question: ${question}`;
    }
}
exports.PromptBuilder = PromptBuilder;
