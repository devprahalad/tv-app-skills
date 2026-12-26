# Analyzer design

This is a plan for version 2. **Nothing described here exists yet.** The skills already use the rule IDs, so that the analyzer can check the same rules later.

## Commands

| Command | Checks |
|---|---|
| `tv-skills analyze [dir]` | everything below |
| `tv-skills check-focus` | TVS-RF rules |
| `tv-skills check-player` | TVS-PB rules |
| `tv-skills check-compatibility --target tizen-3.0,webos-4.0` | TVS-LG rules for these versions |
| `tv-skills check-store --platform samsung` | TVS-ST rules, manifests, package content |

## Result

```json
{
  "schemaVersion": 1,
  "findings": [
    {
      "rule": "TVS-RF-001",
      "severity": "error",
      "confidence": "certain",
      "file": "src/keys.js",
      "line": 12,
      "message": "The Samsung Exit key is registered.",
      "source": "https://developer.samsung.com/smarttv/develop/faq/user-interaction.html"
    }
  ],
  "notChecked": [
    { "rule": "TVS-PB-002", "reason": "needs a running app" }
  ]
}
```

`notChecked` is part of the result on purpose. A tool that is silent about its limits looks like a certificate.

## Which rules can be checked?

| Method | Examples |
|---|---|
| Certain, from files | Exit is registered, `type="module"`, bundle is not ES5, privilege is missing, `requiredACG` is missing, wrong version format, secrets |
| Likely, from the syntax tree | no `visibilitychange` near a player, `keydown` listener without `removeEventListener`, only one of the two Back codes |
| Not from files | focus order, playback behaviour, memory, speed |

Likely findings are warnings, never errors.

## Structure

```text
packages/core    rules as functions: (project) => findings; no output, no file access
packages/cli     arguments, files, output as text, JSON or SARIF
packages/mcp     the same rules as MCP tools (version 3)
```

- One file per rule: ID, severity, source, `check()`, and examples that must and must not match. The examples are the tests.
- Data such as "which engine has which feature" is one JSON file. The tables in the skills are generated from it, so they cannot differ.
- Parser: acorn for JavaScript. TypeScript and JSX are checked in the bundle, because the bundle is what runs on the TV.
- The project is only read. No network access, no telemetry.

## Before work starts

- Reports from at least three real projects about which rules find real errors
- A list of code that must not be reported
- Less than 5 % wrong errors on these projects
