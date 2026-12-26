# Contributing

Thank you for helping. You do not need to be an expert.

## Good first contributions

| Contribution | How |
|---|---|
| A fact is wrong or old | Issue form "Wrong or outdated fact", or a pull request with an official source |
| You tested a module on a TV | Issue form "TV test report". Failures are as useful as successes |
| A bug in a module or script | Issue form "Bug" |
| A new topic | Issue form "Idea" first, then [Adding a skill](docs/ADDING_A_SKILL.md) |

## Set-up

You need Node.js 22 or later.

```bash
git clone https://github.com/devprahalad/tv-app-skills.git
```

```bash
cd tv-app-skills && npm ci && npm test
```

For the browser tests, once:

```bash
npm install --no-save playwright && npx playwright install chromium
```

```bash
npm run test:browser
```

If you have Claude Code:

```bash
claude plugin validate --strict .
```

## Rules

1. **Sources.** Each fact about a platform links to the documentation of Samsung, LG or a standard. If it comes from your own test, name model, firmware and date.
2. **Your own words.** Do not copy documentation, SDK files or other projects.
3. **Nothing confidential.** No code or names of customers, no certificates, keys, license URLs or documents under NDA.
4. **No invented APIs.** If you are not sure, write that it is not verified.
5. **ES5** for browser code, without dependencies. The tests check it.
6. **Test first** for modules: a test that fails, then the change.
7. **Skills are measured.** If you change what a skill says, run its cases: `claude plugin eval . --tag remote-focus --runs 2 --no-publish`. This uses your Claude account and costs money.

## Pull requests

- One topic for each pull request
- `npm test` passes
- Add a line to `CHANGELOG.md` under "Unreleased"
- Fill in the template, also the part about what you could not test

By contributing you agree that your work is published under the [MIT License](LICENSE), and that you have the right to publish it.

Be kind: see the [Code of Conduct](CODE_OF_CONDUCT.md).
