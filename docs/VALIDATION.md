# Validation of version 1.0.0

Date: 2026-12-26. Computer: Linux, Node.js 22.24.0. **No part of this project has been tested on a real TV yet.**

## Passed

| Check | Result |
|---|---|
| Unit tests of the 17 modules, `npm run test:unit` | 177 of 177 passed |
| Repository tests, `npm run test:repo`: metadata, links, ES5 syntax and APIs, manifests, installer, secrets | 195 passed, 2 skipped on purpose: `polyfills.js` and `capabilities.js` have to mention newer APIs |
| The same tests with Node.js 24 | passed |
| Browser tests, `npm run test:browser`: modules, printed code, demo app at 1920 × 1080 in Chromium | 20 of 20 passed |
| `claude plugin validate --strict .`, Claude Code 2.1.358 | passed |
| Claude Code: add marketplace, install plugin, list skills | five skills found |
| Codex CLI 0.180.0: add marketplace, install plugin, find skills | five skills found |
| Codex CLI 0.180.0: find skills in this repository and in a project after `install-skills.js` | five skills found |
| webOS demo: `ares-package` from LG's CLI 3.2.6 | IPK created |
| `config.xml` is well-formed XML, `xmllint` | passed |
| Web links to Samsung and LG documentation | all reachable |

## Do the skills help?

Measured with `claude plugin eval . --runs 2`. Model for answers and grading: Claude Sonnet. Each task ran twice with the plugin and twice without it.

| Task | Without | With |
|---|---|---|
| Samsung: resume after Home | 1 of 2 | 2 of 2 |
| Samsung: seek and audio track with AVPlay | 0 of 2 | 2 of 2 |
| Samsung: black screen on an old TV | 0 of 2 | 2 of 2 |
| Which DRM for which TV | 0 of 2 | 2 of 2 |
| Samsung: DRM error after restore | 1 of 2 | 2 of 2 |
| Slow programme guide | 2 of 2 | 2 of 2 |
| Exit and Back keys | 1 of 2 | 2 of 2 |
| CSS `gap` on old TVs | 2 of 2 | 2 of 2 |
| Plan for store submission | 2 of 2 | 2 of 2 |
| LG: memory while changing channels | 0 of 2 | 2 of 2 |
| LG: start at a saved position | 1 of 2 | 2 of 2 |
| LG: manifest for webOS TV 27 | 0 of 2 | 2 of 2 |
| Request that has nothing to do with TV | 2 of 2 | 2 of 2, no skill was used |
| **All runs** | **12 of 26** | **26 of 26** |

A run counts only if it meets every criterion of the task.

Please read these numbers with care:

- Two runs are few. The results without the plugin change from run to run. In the run before this one, 13 of 24 passed without and 23 of 24 with the plugin.
- The author of the skills also wrote the tasks and the criteria. They ask for the facts that the skills teach.
- The skills were improved with these tasks. For example, the part about the Exit key was rewritten after the skill failed that task. The task about webOS TV 27 was written together with its fact.
- A model graded the answers. Nobody ran the generated code on a TV.
- Other models and other agents were not measured.

## Not possible without a TV

| What | Why it matters |
|---|---|
| Playback with AVPlay, suspend and restore | The tests use a stand-in that follows the documentation. Real firmware can differ |
| DRM with a license server | Needs a TV, a protected stream and a contract |
| Key codes, on-screen keyboards, Magic Remote | They depend on model and firmware |
| Speed and memory | Desktop numbers say nothing about a TV |
| Behaviour on engines from 2014 to 2020 | Syntax and API names are checked, but no old engine was started |
| Screen readers of the TVs | |

## Not possible without an SDK, a certificate or an account

| What | Needs |
|---|---|
| Building and signing the Tizen package | Tizen Studio and a Samsung certificate |
| Installing on an LG TV | Developer Mode and an LG account |
| Store checks | Seller accounts |

## Not verified

- Cursor: paths and format follow its documentation. Nobody opened the skills in Cursor.
- Codex: only installation and discovery were checked. `codex debug prompt-input` listed names and paths of the skills, but no descriptions, also for the skills that belong to Codex. So we
  do not know whether Codex chooses these skills by itself, and we did not measure its answers.
- Installation from GitHub: tested from a local folder. Step 4 of [PUBLISHING.md](PUBLISHING.md#4-test-like-a-new-user) checks it after publication.
- GitHub Actions: the commands of the workflow ran locally, not on GitHub.
- The demo's HLS test stream: it was not reachable from the test computer. The tests play a recorded video instead.
- Web links to sites other than Samsung and LG: the test computer could not reach most of them. The weekly workflow checks them.
- The installer on Windows and macOS.

## Failed

Nothing failed at the time of the release.

## Repeat the checks

```bash
npm ci && npm test
```

```bash
npm install --no-save playwright && npx playwright install chromium && npm run test:browser
```

```bash
claude plugin validate --strict .
```

```bash
claude plugin eval . --runs 2 --model sonnet --judge-model sonnet --no-publish
```

The last command uses your Claude account. Our run took under three minutes and cost about 8 US dollars.
