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
exports.SpecReader = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const types_1 = require("../types");
class SpecReader {
    static getSpecFolder() {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder)
            return undefined;
        const config = vscode.workspace.getConfiguration('specmind');
        const folderName = config.get('specContextFolder', '.speccontext');
        return path.join(workspaceFolder.uri.fsPath, folderName);
    }
    static async readAll() {
        const specFolder = this.getSpecFolder();
        if (!specFolder) {
            return { files: [], totalLines: 0, lastUpdated: new Date(), projectName: 'Unknown' };
        }
        const files = [];
        for (const fileName of Object.values(types_1.SPEC_FILES)) {
            const filePath = path.join(specFolder, fileName);
            try {
                const uri = vscode.Uri.file(filePath);
                const bytes = await vscode.workspace.fs.readFile(uri);
                const content = Buffer.from(bytes).toString('utf8');
                const stat = await vscode.workspace.fs.stat(uri);
                files.push({
                    name: fileName,
                    path: filePath,
                    content,
                    lastUpdated: new Date(stat.mtime),
                    sections: this.parseSections(content),
                });
            }
            catch {
                // File doesn't exist yet — skip it
            }
        }
        const totalLines = files.reduce((sum, f) => sum + f.content.split('\n').length, 0);
        const projectName = vscode.workspace.workspaceFolders?.[0]?.name ?? 'Project';
        return { files, totalLines, lastUpdated: new Date(), projectName };
    }
    static async readFile(fileName) {
        const specFolder = this.getSpecFolder();
        if (!specFolder)
            return null;
        const filePath = path.join(specFolder, fileName);
        try {
            const uri = vscode.Uri.file(filePath);
            const bytes = await vscode.workspace.fs.readFile(uri);
            const content = Buffer.from(bytes).toString('utf8');
            const stat = await vscode.workspace.fs.stat(uri);
            return {
                name: fileName,
                path: filePath,
                content,
                lastUpdated: new Date(stat.mtime),
                sections: this.parseSections(content),
            };
        }
        catch {
            return null;
        }
    }
    static parseSections(content) {
        const lines = content.split('\n');
        const sections = [];
        let currentHeading = '';
        let currentLineStart = 0;
        let currentLines = [];
        lines.forEach((line, index) => {
            if (line.startsWith('## ') || line.startsWith('# ')) {
                if (currentHeading) {
                    sections.push({
                        heading: currentHeading,
                        content: currentLines.join('\n'),
                        lineStart: currentLineStart,
                        lineEnd: index - 1,
                    });
                }
                currentHeading = line.replace(/^#+\s/, '');
                currentLineStart = index;
                currentLines = [];
            }
            else {
                currentLines.push(line);
            }
        });
        if (currentHeading) {
            sections.push({
                heading: currentHeading,
                content: currentLines.join('\n'),
                lineStart: currentLineStart,
                lineEnd: lines.length - 1,
            });
        }
        return sections;
    }
    static async specFolderExists() {
        const specFolder = this.getSpecFolder();
        if (!specFolder)
            return false;
        try {
            await vscode.workspace.fs.stat(vscode.Uri.file(specFolder));
            return true;
        }
        catch {
            return false;
        }
    }
    static formatForPrompt(context, maxTokens = 8000) {
        let result = '';
        let approxTokens = 0;
        const tokensPerChar = 0.25;
        for (const file of context.files) {
            if (file.content.trim().length === 0)
                continue;
            const section = `\n==== ${file.name} ====\n${file.content}\n`;
            approxTokens += section.length * tokensPerChar;
            if (approxTokens > maxTokens) {
                result += `\n==== ${file.name} ====\n[truncated — file too large]\n`;
                continue;
            }
            result += section;
        }
        return result;
    }
}
exports.SpecReader = SpecReader;
