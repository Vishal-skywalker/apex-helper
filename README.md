# Apex Helper - Formatter

A VS Code extension for Salesforce developers. It formats Apex documents and selections, and it inserts class or method comment headers.

## Features

- **Format document.** Use the default Format Document command on an Apex file.
- **Format selection.** Select Apex code and use the default Format Selection command.
- **Add comments.** Select a class or method, then run `Add Comments (Apex Helper)` from the Command Palette or the editor context menu.

Formatting follows the editor indent settings. It keeps comments, strings, SOQL/SOSL queries, annotations, and continued statements aligned with the surrounding Apex structure.

### Class comments

Select the whole class and run `Add Comments (Apex Helper)`. The extension inserts a header like this:

```apex
/**
 * @description add your description here
 * @Date current date
 */
```

### Method comments

Select the whole method and run `Add Comments (Apex Helper)`. The extension inserts a header like this:

```apex
/**
 * @description add your description here
 * @Date current date
 * @param Date birthDate
 * @param String subsidiary
 * @return String Returns null if age is valid
 */
```

## Install

- [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=VishalSkywalker.apex-helper)
- [Open VSX](https://open-vsx.org/extension/VishalSkywalker/apex-helper)

The extension activates for the `apex` language on `.cls`, `.apex`, and `.trigger` files. Some editors open `.cls` files as TeX because LaTeX also uses that extension. If formatting does not run, set the language mode to **apex**, or add this workspace setting:

```json
{
  "files.associations": {
    "*.cls": "apex"
  }
}
```

Apex Helper is the default formatter for Apex files. You can still choose it explicitly:

```json
{
  "[apex]": {
    "editor.defaultFormatter": "VishalSkywalker.apex-helper"
  }
}
```

## Usage

| Action | How to run |
| --- | --- |
| Format the current file | Format Document |
| Format the selected lines | Select the code, then Format Selection |
| Add a class or method comment | Select the class or method, then run **Add Comments (Apex Helper)** |

On Windows and Linux, Format Document is `Shift+Alt+F`. On macOS, it is `Shift+Option+F`.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, tests, and pull request notes. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

This project is licensed under the [MIT License](LICENSE).
