# Versioning

The project uses [Semantic Versioning](https://semver.org). For documentation this means:

| Change | Version |
|---|---|
| Rule removed or its meaning changed, module interface changed, skill renamed | major |
| New skill, new module, new rule, new platform version | minor |
| Corrected fact, better wording, fixed bug, new source | patch |

One number is used for `package.json`, the plugin manifest, all skills and the Git tag. A test compares them.

`last-verified` in each skill is the date on which its facts were compared with the official documentation. It changes only after a real comparison.

## When to verify again

- each spring, when the new TV models appear
- when Samsung or LG announce a change in their stores
- at least every six months

## Release

1. Update `last-verified` where you checked, the changelog and `docs/releases/`.
2. Set the version:
   ```bash
   npm version 1.1.0 --no-git-tag-version
   ```
   Then set the same number in `.claude-plugin/plugin.json` and in each `SKILL.md`.
3. Run all tests and `claude plugin eval .`.
4. Commit, tag, push and publish as described in [PUBLISHING.md](PUBLISHING.md#later-releases).
