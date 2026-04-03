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
exports.SpecHoverProvider = void 0;
const vscode = __importStar(require("vscode"));
const specReader_1 = require("../core/specReader");
class SpecHoverProvider {
    async provideHover(document, position) {
        const context = await specReader_1.SpecReader.readAll();
        if (context.files.length === 0)
            return null;
        const wordRange = document.getWordRangeAtPosition(position);
        if (!wordRange)
            return null;
        const word = document.getText(wordRange);
        // Check glossary first
        const glossary = context.files.find(f => f.name === 'glossary.md');
        if (glossary) {
            const termMatch = this.findTermInGlossary(word, glossary.content);
            if (termMatch) {
                const md = new vscode.MarkdownString();
                md.appendMarkdown(`**📖 SpecMind Glossary**\n\n${termMatch}`);
                return new vscode.Hover(md, wordRange);
            }
        }
        // Check services for function/method names
        const services = context.files.find(f => f.name === 'services.md');
        if (services) {
            const serviceMatch = this.findInSpec(word, services.content);
            if (serviceMatch) {
                const md = new vscode.MarkdownString();
                md.appendMarkdown(`**📋 SpecMind — services.md**\n\n${serviceMatch}`);
                return new vscode.Hover(md, wordRange);
            }
        }
        return null;
    }
    findTermInGlossary(term, content) {
        const lines = content.split('\n');
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].toLowerCase().includes(term.toLowerCase()) && lines[i].startsWith('##')) {
                const definition = lines.slice(i, i + 5).join('\n');
                return definition;
            }
        }
        return null;
    }
    findInSpec(term, content) {
        const lines = content.split('\n');
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].toLowerCase().includes(term.toLowerCase())) {
                const start = Math.max(0, i - 1);
                const end = Math.min(lines.length, i + 4);
                return lines.slice(start, end).join('\n');
            }
        }
        return null;
    }
}
exports.SpecHoverProvider = SpecHoverProvider;
