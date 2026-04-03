import * as vscode from 'vscode';
import * as path from 'path';
import { SpecReader } from '../core/specReader';
import { SPEC_FILE_DESCRIPTIONS } from '../types';

export class SpecExplorerProvider implements vscode.TreeDataProvider<SpecTreeItem> {

  private _onDidChangeTreeData = new vscode.EventEmitter<SpecTreeItem | undefined>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  refresh(): void {
    this._onDidChangeTreeData.fire(undefined);
  }

  getTreeItem(element: SpecTreeItem): vscode.TreeItem {
    return element;
  }

  async getChildren(element?: SpecTreeItem): Promise<SpecTreeItem[]> {
    if (!element) {
      // Root — show spec files
      const context = await SpecReader.readAll();
      const items: SpecTreeItem[] = [];

      // Summary item
      items.push(new SpecTreeItem(
        `📊 ${context.files.length} files · ${context.totalLines} lines`,
        vscode.TreeItemCollapsibleState.None,
        'summary'
      ));

      for (const file of context.files) {
        const hasContent = file.sections.length > 0;
        const desc = SPEC_FILE_DESCRIPTIONS[file.name as keyof typeof SPEC_FILE_DESCRIPTIONS] || '';
        const item = new SpecTreeItem(
          file.name,
          hasContent
            ? vscode.TreeItemCollapsibleState.Collapsed
            : vscode.TreeItemCollapsibleState.None,
          'specFile',
          file.path
        );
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
      const specFile = await SpecReader.readFile(path.basename(element.filePath));
      if (!specFile) return [];

      return specFile.sections.map(section => {
        const item = new SpecTreeItem(
          section.heading,
          vscode.TreeItemCollapsibleState.None,
          'section'
        );
        item.iconPath = new vscode.ThemeIcon('symbol-field');
        item.tooltip = section.content.substring(0, 200);
        return item;
      });
    }

    return [];
  }
}

class SpecTreeItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    public readonly type: 'summary' | 'specFile' | 'section',
    public readonly filePath?: string
  ) {
    super(label, collapsibleState);
    this.contextValue = type;
  }
}
