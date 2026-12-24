import * as assert from 'assert';
import { formatApex, formatApexRange } from '../formatter/apex-formatter';

function format(source: string, indentUnit = '    '): string {
    return formatApex(source, { indentUnit });
}

suite('Apex formatter', () => {
    test('indents classes, methods, and nested blocks', () => {
        const input = [
            'public class Foo {',
            'void bar() {',
            'if (true) {',
            'doSomething();',
            '}',
            '}',
            '}',
            ''
        ].join('\n');

        const expected = [
            'public class Foo {',
            '    void bar() {',
            '        if (true) {',
            '            doSomething();',
            '        }',
            '    }',
            '}',
            ''
        ].join('\n');

        assert.strictEqual(format(input), expected);
    });

    test('ignores braces inside strings and comments', () => {
        const input = [
            'public class Foo {',
            'void bar() {',
            'String s = \'{ not a brace }\';',
            '// }',
            '/* { */',
            'Integer x = 1; // }',
            '}',
            '}',
            ''
        ].join('\n');

        const expected = [
            'public class Foo {',
            '    void bar() {',
            '        String s = \'{ not a brace }\';',
            '        // }',
            '        /* { */',
            '        Integer x = 1; // }',
            '    }',
            '}',
            ''
        ].join('\n');

        assert.strictEqual(format(input), expected);
    });

    test('keeps same-line blocks and map literals balanced', () => {
        const input = [
            'public class Foo {',
            'void bar() {',
            'if (true) { doSomething(); }',
            'Map<String, Object> m = new Map<String, Object>{\'a\' => 1};',
            'Integer x = 1;',
            '}',
            '}',
            ''
        ].join('\n');

        const expected = [
            'public class Foo {',
            '    void bar() {',
            '        if (true) { doSomething(); }',
            '        Map<String, Object> m = new Map<String, Object>{\'a\' => 1};',
            '        Integer x = 1;',
            '    }',
            '}',
            ''
        ].join('\n');

        assert.strictEqual(format(input), expected);
    });

    test('indents multiline SOQL and SOSL without treating list indexes as queries', () => {
        const input = [
            'public class Foo {',
            'void bar() {',
            'List<Account> accs = [',
            'SELECT Id, Name',
            'FROM Account',
            'WHERE Name != null',
            '];',
            'List<List<SObject>> found = [FIND \'test\' IN ALL FIELDS RETURNING Account(Id)];',
            'Account first = accs[0];',
            '}',
            '}',
            ''
        ].join('\n');

        const expected = [
            'public class Foo {',
            '    void bar() {',
            '        List<Account> accs = [',
            '            SELECT Id, Name',
            '            FROM Account',
            '            WHERE Name != null',
            '        ];',
            '        List<List<SObject>> found = [FIND \'test\' IN ALL FIELDS RETURNING Account(Id)];',
            '        Account first = accs[0];',
            '    }',
            '}',
            ''
        ].join('\n');

        assert.strictEqual(format(input), expected);
    });

    test('indents continued parameter lists and chained calls', () => {
        const input = [
            'public class Foo {',
            'public void bar(',
            'String a,',
            'String b',
            ') {',
            'foo()',
            '.bar()',
            '.baz();',
            '}',
            '}',
            ''
        ].join('\n');

        const expected = [
            'public class Foo {',
            '    public void bar(',
            '        String a,',
            '        String b',
            '    ) {',
            '        foo()',
            '            .bar()',
            '            .baz();',
            '    }',
            '}',
            ''
        ].join('\n');

        assert.strictEqual(format(input), expected);
    });

    test('handles unbraced control flow, annotations, and switch', () => {
        const input = [
            'public class Foo {',
            '@AuraEnabled',
            'public String name;',
            'void bar() {',
            'if (a)',
            'b = 1;',
            'else',
            'b = 2;',
            'switch on status {',
            'when \'Open\' {',
            'System.debug(\'open\');',
            '}',
            'when else {',
            'System.debug(\'other\');',
            '}',
            '}',
            '}',
            '}',
            ''
        ].join('\n');

        const expected = [
            'public class Foo {',
            '    @AuraEnabled',
            '    public String name;',
            '    void bar() {',
            '        if (a)',
            '            b = 1;',
            '        else',
            '            b = 2;',
            '        switch on status {',
            '            when \'Open\' {',
            '                System.debug(\'open\');',
            '            }',
            '            when else {',
            '                System.debug(\'other\');',
            '            }',
            '        }',
            '    }',
            '}',
            ''
        ].join('\n');

        assert.strictEqual(format(input), expected);
    });

    test('preserves leading blank lines and formats block comments', () => {
        const input = [
            '',
            'public class Foo {',
            '/* {',
            'still comment',
            '*/',
            'void bar() {',
            'Integer x = 1;',
            '}',
            '}',
            ''
        ].join('\n');

        const expected = [
            '',
            'public class Foo {',
            '    /* {',
            '        still comment',
            '    */',
            '    void bar() {',
            '        Integer x = 1;',
            '    }',
            '}',
            ''
        ].join('\n');

        assert.strictEqual(format(input), expected);
    });

    test('formats triggers and respects tab indentation', () => {
        const input = [
            'trigger AccountTrigger on Account (before insert) {',
            'for (Account a : Trigger.new) {',
            'a.Name = a.Name;',
            '}',
            '}',
            ''
        ].join('\n');

        const expected = [
            'trigger AccountTrigger on Account (before insert) {',
            '\tfor (Account a : Trigger.new) {',
            '\t\ta.Name = a.Name;',
            '\t}',
            '}',
            ''
        ].join('\n');

        assert.strictEqual(format(input, '\t'), expected);
    });

    test('formats only the requested range using surrounding indent', () => {
        const input = [
            'public class Foo {',
            'void bar() {',
            'if (true) {',
            'doSomething();',
            'Integer x = 1;',
            '}',
            '}',
            '}',
            ''
        ].join('\n');

        const expected = [
            '            doSomething();',
            '            Integer x = 1;'
        ].join('\n');

        assert.strictEqual(formatApexRange(input, 3, 4), expected);
    });

    test('keeps collection items and annotation bodies aligned', () => {
        const input = [
            'public class Foo {',
            '@InvocableMethod(',
            'label=\'Do\'',
            ')',
            'public static void go() {',
            'List<String> items = new List<String>{',
            '\'a\',',
            '\'b\'',
            '};',
            '}',
            '}',
            ''
        ].join('\n');

        const expected = [
            'public class Foo {',
            '    @InvocableMethod(',
            '        label=\'Do\'',
            '    )',
            '    public static void go() {',
            '        List<String> items = new List<String>{',
            '            \'a\',',
            '            \'b\'',
            '        };',
            '    }',
            '}',
            ''
        ].join('\n');

        assert.strictEqual(format(input), expected);
    });

    test('is idempotent on already formatted Apex', () => {
        const input = [
            'public class Foo {',
            '    void bar() {',
            '        try {',
            '            insert new Account(Name = \'A\');',
            '        } catch (Exception e) {',
            '            System.debug(e);',
            '        }',
            '    }',
            '}',
            ''
        ].join('\n');

        assert.strictEqual(format(input), input);
    });
});
