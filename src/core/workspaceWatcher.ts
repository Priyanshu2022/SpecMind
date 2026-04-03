import * as vscode from 'vscode';

export class WorkspaceWatcher {
  private _watcher: vscode.FileSystemWatcher | undefined;
  private _onSpecChanged: vscode.EventEmitter<string> = new vscode.EventEmitter<string>();

  readonly onSpecChanged: vscode.Event<string> = this._onSpecChanged.event;

  start(specFolder: string): void {
    const pattern = new vscode.RelativePattern(specFolder, '**/*.md');
    this._watcher = vscode.workspace.createFileSystemWatcher(pattern);

    this._watcher.onDidChange(uri => this._onSpecChanged.fire(uri.fsPath));
    this._watcher.onDidCreate(uri => this._onSpecChanged.fire(uri.fsPath));
    this._watcher.onDidDelete(uri => this._onSpecChanged.fire(uri.fsPath));
  }

  dispose(): void {
    this._watcher?.dispose();
    this._onSpecChanged.dispose();
  }
}
