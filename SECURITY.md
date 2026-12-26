# Security

## Report a vulnerability

Do not open a public issue. Use "Report a vulnerability" in the Security tab of this repository, or write to dev.prahaladsingh@gmail.com. Describe the file, what an attacker could do,
and how to repeat it. You should get an answer within seven days.

## Supported versions

The latest release gets fixes.

## What counts

- A module or an example that makes an app unsafe, for example by leaking a token or by inserting text as HTML
- Advice in a skill that leads to unsafe code
- The installer writing outside of its target folder
- Text in a skill that could make an agent do something harmful

## What the project does

- The plugin contains Markdown and JavaScript for apps. It has no hooks and no MCP server, and it does not start programs by itself.
- The modules have no dependencies. Development needs two packages: acorn and yaml.
- The tests look for keys, certificates and unknown e-mail addresses in the repository.
- GitHub Actions have read permission only.

## If you use the skills

An agent can make mistakes, also with good instructions. Review its changes. Never give it signing certificates, DRM keys or production passwords.
