# Architecture

## Goals

1. One source for every fact and every line of code.
2. An agent loads only what the task needs.
3. Everything that can be checked by a machine is checked by a machine.
4. A later analyzer can use the same rules.

## Folders

```text
skills/<name>/
  SKILL.md          facts, modules, approach, rules (under 500 lines)
  references/*.md   details, opened when needed
  assets/*.js       ES5 modules to copy into an app
.claude-plugin/     manifest for Claude Code; Codex reads it too
.agents/skills/     links to skills/, for agents that look there
examples/           twelve examples and the demo app; they use the modules
templates/          manifests for both platforms, template for a new skill
evals/              tasks with graders that measure whether a skill helps
scripts/            installer, link check, demo build
tests/              unit, repo and browser tests
```

## Decisions

**`skills/` is the only place with skill content.** Claude Code, Codex and Cursor look in different folders. Copies would drift apart, so the repository has links, and the
installer copies at installation time. A test fails if a second `SKILL.md` appears.

**Three levels of loading.** The agent always sees the description, about 170 tokens for each skill. It loads `SKILL.md` (2,000 to 3,500 tokens) when the task fits, and a reference
only when `SKILL.md` sends it there. References do not link to further references that are needed to understand them.

**Descriptions contain symptoms, not content.** They list what a developer types: error messages, API names, "black screen". If a description explained the solution, an agent
could follow this summary and skip the skill.

**Facts first.** Every `SKILL.md` starts with facts that a model got wrong in tests or that contradict common web knowledge. Things that a model already knows are left out.

**Modules instead of snippets.** A snippet in a document cannot be tested well. The modules have tests, and the documents show only how to connect them. Code blocks that are meant to
work as printed are executed by the browser tests.

**ES5 without a build step.** The oldest supported engine is WebKit from 2014. A file that runs there runs everywhere, in every framework.

**Dependencies are passed in.** `webapis`, `tizen`, timers and `XMLHttpRequest` can be replaced, so the behaviour is tested without a TV. The stand-in for AVPlay rejects calls in wrong
states, as the documentation describes.

**Rules have stable IDs** (`TVS-RF-001`). Reviews, issues and the later analyzer can refer to them. An ID is never used again for another rule.

| Prefix | Skill |
|---|---|
| TVS-RF | remote-focus |
| TVS-PB | playback-drm |
| TVS-LG | legacy-tv-support |
| TVS-PF | tv-performance |
| TVS-ST | store-checklist |

## Quality checks

| Check | Where |
|---|---|
| Behaviour of the modules | `tests/unit` |
| Metadata, structure, links, ES5, versions, secrets, installer | `tests/repo` |
| Layout, focus, printed code, demo app | `tests/browser` |
| Plugin format | `claude plugin validate --strict` |
| Usefulness of the skills | `evals`, by hand before a release |
| Web links | weekly workflow |
