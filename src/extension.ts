import * as vscode from 'vscode';
import { formatDocument, formatDocumentRange } from './format-apex';
import addComment from './add-comments';

export function activate(context: vscode.ExtensionContext) {
	context.subscriptions.push(
		vscode.languages.registerDocumentFormattingEditProvider('apex', {
			provideDocumentFormattingEdits(document, options) {
				return formatDocument(document, options);
			}
		}),
		vscode.languages.registerDocumentRangeFormattingEditProvider('apex', {
			provideDocumentRangeFormattingEdits(document, range, options) {
				return formatDocumentRange(document, range, options);
			}
		}),
		vscode.commands.registerCommand('apex-helper.addComments', addComment)
	);
}

export function deactivate() { }
