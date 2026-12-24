export type ApexFormatOptions = {
    indentUnit?: string;
};

type ScanState = {
    inBlockComment: boolean;
    inString: "'" | '"' | null;
    escape: boolean;
    brace: number;
    paren: number;
    bracket: number;
    query: number;
    continuation: boolean;
    commentIndent: string;
    inAnnotation: boolean;
    braceKinds: Array<'block' | 'init'>;
};

type LineInfo = {
    leadingClosers: number;
    startsWithOpenBrace: boolean;
    keyword: string;
    code: string;
};

const CONTINUATION_BREAK_KEYWORDS = /^(else|catch|finally|when)\b/;

export function indentUnitFromEditor(insertSpaces: boolean | undefined, tabSize: number | undefined): string {
    if (insertSpaces === false) {
        return '\t';
    }
    const size = typeof tabSize === 'number' && tabSize > 0 ? tabSize : 4;
    return ' '.repeat(size);
}

export function formatApex(source: string, options: ApexFormatOptions = {}): string {
    if (source.length === 0) {
        return source;
    }

    const indentUnit = options.indentUnit ?? '    ';
    const { lines, eol, endsWithNewline, starts } = splitSource(source);
    const formatted = formatLines(lines, source, starts, indentUnit);
    const text = formatted.join(eol);
    return endsWithNewline ? text + eol : text;
}

export function formatApexRange(
    source: string,
    startLine: number,
    endLine: number,
    options: ApexFormatOptions = {}
): string {
    if (source.length === 0) {
        return source;
    }

    const indentUnit = options.indentUnit ?? '    ';
    const { lines, eol, starts } = splitSource(source);
    const formatted = formatLines(lines, source, starts, indentUnit);
    const start = Math.max(0, startLine);
    const end = Math.min(formatted.length - 1, endLine);
    if (formatted.length === 0 || start > end) {
        return '';
    }
    return formatted.slice(start, end + 1).join(eol);
}

function splitSource(source: string): {
    lines: string[];
    eol: string;
    endsWithNewline: boolean;
    starts: number[];
} {
    const eol = source.includes('\r\n') ? '\r\n' : source.includes('\n') ? '\n' : source.includes('\r') ? '\r' : '\n';
    const endsWithNewline = /(?:\r\n|\n|\r)$/.test(source);
    const lines: string[] = [];
    const starts: number[] = [];
    let index = 0;

    while (index <= source.length) {
        starts.push(index);
        const nextLf = source.indexOf('\n', index);
        const nextCr = source.indexOf('\r', index);
        let next = -1;
        let breakLen = 0;

        if (nextLf === -1 && nextCr === -1) {
            lines.push(source.slice(index));
            break;
        }

        if (nextCr !== -1 && (nextLf === -1 || nextCr < nextLf)) {
            next = nextCr;
            breakLen = source[nextCr + 1] === '\n' ? 2 : 1;
        } else {
            next = nextLf;
            breakLen = 1;
        }

        lines.push(source.slice(index, next));
        index = next + breakLen;
        if (index === source.length) {
            break;
        }
    }

    if (endsWithNewline && lines.length > 0 && lines[lines.length - 1] === '' && starts[starts.length - 1] === source.length) {
        lines.pop();
        starts.pop();
    }

    return { lines, eol, endsWithNewline, starts };
}

function formatLines(lines: string[], source: string, starts: number[], indentUnit: string): string[] {
    const state = createState();
    return lines.map((line, index) => formatLine(line, state, source, starts[index] ?? 0, indentUnit));
}

function createState(): ScanState {
    return {
        inBlockComment: false,
        inString: null,
        escape: false,
        brace: 0,
        paren: 0,
        bracket: 0,
        query: 0,
        continuation: false,
        commentIndent: '',
        inAnnotation: false,
        braceKinds: []
    };
}

function formatLine(
    line: string,
    state: ScanState,
    source: string,
    lineStart: number,
    indentUnit: string
): string {
    if (state.inString) {
        scanLine(line, state, source, lineStart);
        return line;
    }

    const content = line.replace(/^[ \t]+/, '').replace(/[ \t]+$/, '');
    if (content.length === 0 && !state.inBlockComment) {
        return '';
    }

    const contentStart = lineStart + leadingWhitespaceLength(line);
    const startedInComment = state.inBlockComment;
    const info = inspectLine(content, state);
    let indent: string;

    if (startedInComment) {
        if (content.startsWith('*/')) {
            indent = state.commentIndent;
        } else if (content.startsWith('*')) {
            indent = state.commentIndent + ' ';
        } else {
            indent = state.commentIndent + indentUnit;
        }
    } else {
        indent = codeLineIndent(info, state, indentUnit);
    }

    if (opensBlockComment(content, state)) {
        state.commentIndent = indent;
    }

    const continuationBefore = state.continuation;
    scanLine(content, state, source, contentStart);
    if (info.code.startsWith('@')) {
        state.inAnnotation = true;
    }
    if (state.inAnnotation && state.paren === 0 && state.bracket === 0) {
        state.inAnnotation = false;
        state.continuation = false;
    } else if (info.code.length > 0) {
        state.continuation = isIncomplete(info.code);
    } else {
        state.continuation = continuationBefore;
    }

    return indent + content;
}

function leadingWhitespaceLength(line: string): number {
    const match = line.match(/^[ \t]*/);
    return match ? match[0].length : 0;
}

function codeLineIndent(info: LineInfo, state: ScanState, indentUnit: string): string {
    let depth = state.brace + state.paren + state.bracket + state.query;
    depth = Math.max(0, depth - info.leadingClosers);

    const insideInitializer = state.braceKinds[state.braceKinds.length - 1] === 'init';
    const canContinue = state.continuation
        && info.leadingClosers === 0
        && !info.startsWithOpenBrace
        && state.paren === 0
        && state.bracket === 0
        && state.query === 0
        && !state.inAnnotation
        && !insideInitializer
        && !CONTINUATION_BREAK_KEYWORDS.test(info.keyword);

    if (canContinue) {
        depth += 1;
    }

    return indentUnit.repeat(depth);
}

function inspectLine(content: string, state: ScanState): LineInfo {
    const mask = buildCodeMask(content, state);
    const code = mask.replace(/\s+/g, ' ').trim();
    const keywordMatch = code.match(/^[A-Za-z_][A-Za-z0-9_]*/);
    const firstCode = firstSignificant(mask);

    return {
        leadingClosers: countLeadingClosers(mask),
        startsWithOpenBrace: firstCode === '{',
        keyword: keywordMatch ? keywordMatch[0] : '',
        code
    };
}

function firstSignificant(mask: string): string {
    for (let i = 0; i < mask.length; i++) {
        if (mask[i] !== ' ' && mask[i] !== '\t') {
            return mask[i];
        }
    }
    return '';
}

function countLeadingClosers(mask: string): number {
    let count = 0;
    for (let i = 0; i < mask.length; i++) {
        const ch = mask[i];
        if (ch === ' ' || ch === '\t') {
            continue;
        }
        if (ch === '}' || ch === ')' || ch === ']') {
            count++;
            continue;
        }
        break;
    }
    return count;
}

function isIncomplete(code: string): boolean {
    if (code.startsWith('@')) {
        return false;
    }
    return !/[;{}]$/.test(code);
}

function opensBlockComment(content: string, startState: ScanState): boolean {
    const state = cloneState(startState);
    let i = 0;
    while (i < content.length) {
        const ch = content[i];
        const next = content[i + 1];
        if (state.inBlockComment) {
            if (ch === '*' && next === '/') {
                state.inBlockComment = false;
                i += 2;
                continue;
            }
            i++;
            continue;
        }
        if (state.inString) {
            consumeStringChar(state, ch);
            i++;
            continue;
        }
        if (ch === '/' && next === '/') {
            return false;
        }
        if (ch === '/' && next === '*') {
            return true;
        }
        if (ch === '\'' || ch === '"') {
            state.inString = ch;
            state.escape = false;
        }
        i++;
    }
    return false;
}

function buildCodeMask(content: string, startState: ScanState): string {
    const state = cloneState(startState);
    let mask = '';
    let i = 0;

    while (i < content.length) {
        const ch = content[i];
        const next = content[i + 1];

        if (state.inBlockComment) {
            if (ch === '*' && next === '/') {
                mask += '  ';
                state.inBlockComment = false;
                i += 2;
                continue;
            }
            mask += ' ';
            i++;
            continue;
        }

        if (state.inString) {
            mask += ' ';
            consumeStringChar(state, ch);
            i++;
            continue;
        }

        if (ch === '/' && next === '/') {
            mask += ' '.repeat(content.length - i);
            break;
        }

        if (ch === '/' && next === '*') {
            state.inBlockComment = true;
            mask += '  ';
            i += 2;
            continue;
        }

        if (ch === '\'' || ch === '"') {
            state.inString = ch;
            state.escape = false;
            mask += ' ';
            i++;
            continue;
        }

        mask += ch;
        i++;
    }

    return mask;
}

function isBlockBrace(mask: string, braceIndex: number): boolean {
    const before = mask.slice(0, braceIndex).trimEnd();
    if (before.length === 0 || before.endsWith(')')) {
        return true;
    }
    if (/\b(else|try|finally|do|get|set|when)$/.test(before)) {
        return true;
    }
    if (/\b(class|interface|trigger|switch)\b/.test(before)) {
        return true;
    }
    return false;
}

function scanLine(content: string, state: ScanState, source: string, contentStart: number): void {
    const mask = buildCodeMask(content, state);
    let i = 0;

    while (i < content.length) {
        const ch = content[i];
        const next = content[i + 1];

        if (state.inBlockComment) {
            if (ch === '*' && next === '/') {
                state.inBlockComment = false;
                i += 2;
                continue;
            }
            i++;
            continue;
        }

        if (state.inString) {
            consumeStringChar(state, ch);
            i++;
            continue;
        }

        if (ch === '/' && next === '/') {
            break;
        }

        if (ch === '/' && next === '*') {
            state.inBlockComment = true;
            i += 2;
            continue;
        }

        if (ch === '\'' || ch === '"') {
            state.inString = ch;
            state.escape = false;
            i++;
            continue;
        }

        if (ch === '{') {
            state.brace++;
            state.braceKinds.push(isBlockBrace(mask, i) ? 'block' : 'init');
        } else if (ch === '}') {
            state.brace = Math.max(0, state.brace - 1);
            state.braceKinds.pop();
        } else if (ch === '(') {
            state.paren++;
        } else if (ch === ')') {
            state.paren = Math.max(0, state.paren - 1);
        } else if (ch === '[') {
            if (isQueryStart(source, contentStart + i)) {
                state.query++;
            } else {
                state.bracket++;
            }
        } else if (ch === ']') {
            if (state.query > 0) {
                state.query--;
            } else {
                state.bracket = Math.max(0, state.bracket - 1);
            }
        }

        i++;
    }

    if (!state.inString) {
        state.escape = false;
    }
}

function consumeStringChar(state: ScanState, ch: string): void {
    if (state.escape) {
        state.escape = false;
        return;
    }
    if (ch === '\\') {
        state.escape = true;
        return;
    }
    if (ch === state.inString) {
        state.inString = null;
    }
}

function isQueryStart(source: string, bracketIndex: number): boolean {
    let i = bracketIndex + 1;
    while (i < source.length && /\s/.test(source[i])) {
        i++;
    }
    return /^(SELECT|FIND)\b/i.test(source.slice(i, i + 8));
}

function cloneState(state: ScanState): ScanState {
    return { ...state, braceKinds: state.braceKinds.slice() };
}
