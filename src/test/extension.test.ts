import * as assert from 'assert';
import * as vscode from 'vscode';

const FORMAT_OPTIONS: vscode.FormattingOptions = {
    tabSize: 4,
    insertSpaces: true
};

async function openApexDocument(content: string): Promise<vscode.TextEditor> {
    const document = await vscode.workspace.openTextDocument({
        language: 'apex',
        content
    });
    return vscode.window.showTextDocument(document);
}

async function applyEdits(editor: vscode.TextEditor, edits: vscode.TextEdit[] | undefined): Promise<void> {
    if (!edits || edits.length === 0) {
        return;
    }
    const applied = await editor.edit(builder => {
        for (const edit of edits) {
            builder.replace(edit.range, edit.newText);
        }
    });
    assert.ok(applied, 'formatter edits should apply');
}

suite('Extension Test Suite', () => {
    suiteSetup(async () => {
        const extension = vscode.extensions.getExtension('VishalSkywalker.apex-helper');
        assert.ok(extension, 'apex-helper extension should be present');
        await extension.activate();
    });

    test('formats an Apex document', async () => {
        const editor = await openApexDocument([
            'public class Foo {',
            'void bar() {',
            'Integer x = 1;',
            '}',
            '}',
            ''
        ].join('\n'));

        const edits = await vscode.commands.executeCommand<vscode.TextEdit[]>(
            'vscode.executeFormatDocumentProvider',
            editor.document.uri,
            FORMAT_OPTIONS
        );
        await applyEdits(editor, edits);

        assert.strictEqual(editor.document.getText(), [
            'public class Foo {',
            '    void bar() {',
            '        Integer x = 1;',
            '    }',
            '}',
            ''
        ].join('\n'));
    });

    test('formats only the selected Apex range', async () => {
        const editor = await openApexDocument([
            'public class Foo {',
            '    void bar() {',
            'if (true) {',
            'doSomething();',
            '}',
            '        Integer x = 1;',
            '    }',
            '}',
            ''
        ].join('\n'));

        const edits = await vscode.commands.executeCommand<vscode.TextEdit[]>(
            'vscode.executeFormatRangeProvider',
            editor.document.uri,
            new vscode.Range(2, 0, 4, editor.document.lineAt(4).text.length),
            FORMAT_OPTIONS
        );
        await applyEdits(editor, edits);

        assert.strictEqual(editor.document.getText(), [
            'public class Foo {',
            '    void bar() {',
            '        if (true) {',
            '            doSomething();',
            '        }',
            '        Integer x = 1;',
            '    }',
            '}',
            ''
        ].join('\n'));
    });
});
