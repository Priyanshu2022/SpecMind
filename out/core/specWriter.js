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
exports.SpecWriter = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
class SpecWriter {
    static getSpecFolder() {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder)
            throw new Error('No workspace open');
        const config = vscode.workspace.getConfiguration('specmind');
        const folderName = config.get('specContextFolder', '.speccontext');
        return path.join(workspaceFolder.uri.fsPath, folderName);
    }
    static async applyUpdates(updates) {
        const updatedFiles = [];
        for (const update of updates) {
            try {
                await this.applyUpdate(update);
                updatedFiles.push(update.fileName);
            }
            catch (err) {
                vscode.window.showErrorMessage(`SpecMind: Failed to update ${update.fileName}: ${err}`);
            }
        }
        return updatedFiles;
    }
    static async applyUpdate(update) {
        const specFolder = this.getSpecFolder();
        const filePath = path.join(specFolder, update.fileName);
        const uri = vscode.Uri.file(filePath);
        let existingContent = '';
        try {
            const bytes = await vscode.workspace.fs.readFile(uri);
            existingContent = Buffer.from(bytes).toString('utf8');
        }
        catch {
            // File doesn't exist — create fresh
        }
        let newContent;
        if (update.operation === 'replace' || existingContent.trim() === '') {
            newContent = update.content;
        }
        else if (update.operation === 'append') {
            newContent = existingContent.trimEnd() + '\n\n' + update.content;
        }
        else {
            // Smart merge — update operation
            newContent = this.smartMerge(existingContent, update.content);
        }
        // Add timestamp comment at top if first time
        if (!existingContent.includes('<!-- SpecMind')) {
            const header = `<!-- SpecMind auto-generated — do not edit manually -->\n<!-- Last updated: ${new Date().toISOString()} -->\n\n`;
            newContent = header + newContent;
        }
        else {
            // Update timestamp
            newContent = newContent.replace(/<!-- Last updated: .+ -->/, `<!-- Last updated: ${new Date().toISOString()} -->`);
        }
        await vscode.workspace.fs.writeFile(uri, Buffer.from(newContent, 'utf8'));
    }
    // Smart merge: if a section heading already exists, update it.
    // If it doesn't exist, append it.
    static smartMerge(existing, newContent) {
        const newSections = this.extractSections(newContent);
        let result = existing;
        for (const section of newSections) {
            const headingPattern = new RegExp(`(##?\\s+${this.escapeRegex(section.heading)}[\\s\\S]*?)(?=\\n##? |$)`, 'g');
            if (headingPattern.test(result)) {
                // Replace existing section
                result = result.replace(headingPattern, section.fullText);
            }
            else {
                // Append new section
                result = result.trimEnd() + '\n\n' + section.fullText;
            }
        }
        return result;
    }
    static extractSections(content) {
        const sections = [];
        const lines = content.split('\n');
        let currentHeading = '';
        let currentLines = [];
        for (const line of lines) {
            if (line.match(/^##? /)) {
                if (currentHeading) {
                    sections.push({ heading: currentHeading, fullText: currentLines.join('\n') });
                }
                currentHeading = line.replace(/^##? /, '');
                currentLines = [line];
            }
            else {
                currentLines.push(line);
            }
        }
        if (currentHeading) {
            sections.push({ heading: currentHeading, fullText: currentLines.join('\n') });
        }
        return sections;
    }
    static escapeRegex(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
}
exports.SpecWriter = SpecWriter;
