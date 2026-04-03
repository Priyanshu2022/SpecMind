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
exports.SpecExplorerProvider = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const specReader_1 = require("../core/specReader");
const types_1 = require("../types");
class SpecExplorerProvider {
    constructor() {
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
    }
    refresh() {
        this._onDidChangeTreeData.fire(undefined);
    }
    getTreeItem(element) {
        return element;
    }
    async getChildren(element) {
        if (!element) {
            // Root — show spec files
            const context = await specReader_1.SpecReader.readAll();
            const items = [];
            // Summary item
            items.push(new SpecTreeItem(`📊 ${context.files.length} files · ${context.totalLines} lines`, vscode.TreeItemCollapsibleState.None, 'summary'));
            for (const file of context.files) {
                const hasContent = file.sections.length > 0;
                const desc = types_1.SPEC_FILE_DESCRIPTIONS[file.name] || '';
                const item = new SpecTreeItem(file.name, hasContent
                    ? vscode.TreeItemCollapsibleState.Collapsed
                    : vscode.TreeItemCollapsibleState.None, 'specFile', file.path);
                item.description = `${file.sections.length} sections`;
                item.tooltip = desc;
                item.iconPath = new vscode.ThemeIcon(hasContent ? 'book' : 'circle-outline');
                item.command = {
                    command: 'specmind.openSpecFile',
                    title: 'Open Spec File',
                    arguments: [file.name],
                };
                items.push(item);
            }
            return items;
        }
        // Children — show sections of a spec file
        if (element.type === 'specFile' && element.filePath) {
            const specFile = await specReader_1.SpecReader.readFile(path.basename(element.filePath));
            if (!specFile)
                return [];
            return specFile.sections.map(section => {
                const item = new SpecTreeItem(section.heading, vscode.TreeItemCollapsibleState.None, 'section');
                item.iconPath = new vscode.ThemeIcon('symbol-field');
                item.tooltip = section.content.substring(0, 200);
                return item;
            });
        }
        return [];
    }
}
exports.SpecExplorerProvider = SpecExplorerProvider;
class SpecTreeItem extends vscode.TreeItem {
    constructor(label, collapsibleState, type, filePath) {
        super(label, collapsibleState);
        this.label = label;
        this.collapsibleState = collapsibleState;
        this.type = type;
        this.filePath = filePath;
        this.contextValue = type;
    }
}
