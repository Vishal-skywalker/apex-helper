import * as vscode from 'vscode';
import { formatApex, formatApexRange, indentUnitFromEditor } from './formatter/apex-formatter';

function indentUnitFor(document: vscode.TextDocument, options?: vscode.FormattingOptions): string {
    if (options) {
        return indentUnitFromEditor(options.insertSpaces, options.tabSize);
    }

    const editor = vscode.window.visibleTextEditors.find(item => item.document === document)
        ?? vscode.window.activeTextEditor;
    if (editor?.document === document) {
        const insertSpaces = editor.options.insertSpaces !== false;
        const tabSize = typeof editor.options.tabSize === 'number' ? editor.options.tabSize : 4;
        return indentUnitFromEditor(insertSpaces, tabSize);
    }

    return '    ';
}

function fullDocumentRange(document: vscode.TextDocument): vscode.Range {
    const lastLine = document.lineAt(document.lineCount - 1);
    return new vscode.Range(new vscode.Position(0, 0), lastLine.range.end);
}

export function formatDocument(
    document: vscode.TextDocument,
    options?: vscode.FormattingOptions
): vscode.TextEdit[] {
    try {
        const formatted = formatApex(document.getText(), {
            indentUnit: indentUnitFor(document, options)
        });
        if (formatted === document.getText()) {
            return [];
        }
        return [vscode.TextEdit.replace(fullDocumentRange(document), formatted)];
    } catch (error) {
        console.log('Apex format error', error);
        return [];
    }
}

export function formatDocumentRange(
    document: vscode.TextDocument,
    range: vscode.Range,
    options?: vscode.FormattingOptions
): vscode.TextEdit[] {
    try {
        let startLine = range.start.line;
        let endLine = range.end.line;
        if (range.end.character === 0 && endLine > startLine) {
            endLine -= 1;
        }

        const source = document.getText();
        const formattedRange = formatApexRange(source, startLine, endLine, {
            indentUnit: indentUnitFor(document, options)
        });
        const replaceRange = new vscode.Range(
            new vscode.Position(startLine, 0),
            document.lineAt(endLine).range.end
        );
        const original = document.getText(replaceRange);
        if (formattedRange === original) {
            return [];
        }
        return [vscode.TextEdit.replace(replaceRange, formattedRange)];
    } catch (error) {
        console.log('Apex range format error', error);
        return [];
    }
}

export default formatDocument;
