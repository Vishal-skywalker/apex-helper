# Contributing

Thanks for helping improve Apex Helper. Please read the [Code of Conduct](CODE_OF_CONDUCT.md) before participating.

## Setup

1. Fork and clone the repository.
2. Install dependencies:

```bash
npm install
```

3. Compile the extension:

```bash
npm run compile
```

4. Open the project in VS Code and press `F5` to launch an Extension Development Host.

## Development

| Task | Command |
| --- | --- |
| Compile | `npm run compile` |
| Watch for changes | `npm run watch` |
| Lint | `npm run lint` |
| Run tests | `npm test` |

The formatter lives in `src/formatter/apex-formatter.ts`. Document and selection formatting are registered in `src/format-apex.ts`. Comment insertion lives in `src/add-comments.ts`.

Add or update tests in `src/test` when you change formatting or comment behavior. Keep pull requests focused, and describe the Apex case the change covers.

## Pull requests

1. Create a branch from `master`.
2. Make your change and run `npm run lint` and `npm test`.
3. Open a pull request against `master`.
4. Explain what changed and how you tested it.

Repository maintainers publish a release by updating only the version in `package.json` and `package-lock.json`. Leave version bumps to maintainers unless a maintainer asks you to include one.

## Reporting issues

Open a [GitHub issue](https://github.com/Vishal-skywalker/apex-helper/issues) with:

- The Apex sample that formats incorrectly, or the steps to reproduce the problem
- The expected result and the actual result
- Your editor and extension version

For conduct concerns, use the reporting instructions in the [Code of Conduct](CODE_OF_CONDUCT.md).
