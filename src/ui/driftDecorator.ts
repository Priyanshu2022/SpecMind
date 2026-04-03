import * as vscode from 'vscode';

const driftDecorationType = vscode.window.createTextEditorDecorationType({
  backgroundColor: { id: 'diffEditor.insertedTextBackground' },
  border: '1px solid',
  borderColor: { id: 'editorWarning.foreground' },
  overviewRulerColor: { id: 'editorWarning.foreground' },
  overviewRulerLane: vscode.OverviewRulerLane.Right,
});

export class DriftDecorator {
  static apply(editor: vscode.TextEditor, lines: number[]): void {
    const decorations: vscode.DecorationOptions[] = lines.map(line => ({
      range: editor.document.lineAt(Math.max(0, line - 1)).range,
      hoverMessage: 'SpecMind: Potential drift from spec',
    }));
    editor.setDecorations(driftDecorationType, decorations);
  }

  static clear(editor: vscode.TextEditor): void {
    editor.setDecorations(driftDecorationType, []);
  }
}
