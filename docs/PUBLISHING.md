# Publishing

Commands for Ubuntu. Run them one after the other. Replace nothing except where it is written.

## 1. Tools

```bash
sudo apt update && sudo apt install -y git gh
```

Node.js 22 or later is needed for the tests: `node --version`. If it is older, install a current version from [nodejs.org](https://nodejs.org).

```bash
gh auth login
```

Choose GitHub.com, HTTPS and "Login with a web browser".

## 2. First publication

### Option A: from a Git bundle, with the complete history

A bundle is one file that contains a Git repository.

```bash
git clone -b main tv-app-skills-v1.0.0.bundle tv-app-skills
```

```bash
cd tv-app-skills && git remote remove origin
```

### Option B: from a folder without Git

```bash
cd tv-app-skills && git init -b main
```

### Identity, for this project only

```bash
git config user.name "Prahalad Singh Ranawat"
```

```bash
git config user.email "dev.prahaladsingh@gmail.com"
```

The e-mail address becomes public with the first push.

### Check before you publish

```bash
npm ci && npm test
```

```bash
git status --short
```

Look at the list. No certificates, `.env` files or customer files may be in it.

### Commit and tag (option B only)

```bash
git add -A && git commit -m "Release 1.0.0"
```

```bash
git tag -a v1.0.0 -m "TV App Skills 1.0.0"
```

### Create the repository on GitHub

```bash
gh repo create devprahalad/tv-app-skills --public --description "Agent skills for Samsung Tizen TV and LG webOS TV apps: remote focus, playback and DRM, legacy TVs, performance, store submission. For Claude Code, Codex and Cursor."
```

### Push

```bash
git remote add origin https://github.com/devprahalad/tv-app-skills.git
```

```bash
git push -u origin main
```

```bash
git push origin v1.0.0
```

### Wait for the checks

```bash
gh run watch
```

If a job fails, repair it before you create the release.

### Create the release

```bash
gh release create v1.0.0 --title "TV App Skills 1.0.0" --notes-file docs/releases/v1.0.0.md
```

## 3. Settings, once

Topics:

```bash
gh repo edit devprahalad/tv-app-skills --add-topic agent-skills,claude-code,codex,cursor,smart-tv,tizen,tizen-tv,webos,webos-tv,samsung-tv,lg-tv,ott,avplay,drm,epg,spatial-navigation,hls,javascript
```

Labels that the issue forms use:

```bash
gh label create fact --description "A fact is wrong or outdated" --color D1495B
```

```bash
gh label create tv-test --description "Report from a real TV" --color 3FA7A3
```

```bash
gh label create idea --description "New topic, module or example" --color F2C14E
```

Private security reports:

```bash
gh api -X PUT repos/devprahalad/tv-app-skills/private-vulnerability-reporting
```

In the browser: under Settings, Branches, protect `main` and require the checks of the workflow "Validate".

## 4. Test like a new user

```bash
claude plugin marketplace add devprahalad/tv-app-skills
```

```bash
claude plugin install tv-app-skills@tv-app-skills
```

```bash
claude plugin details tv-app-skills
```

The last command must list five skills.

## Later releases

Prepare the version as described in [VERSIONING.md](VERSIONING.md#release). The commands below are for version 1.1.0.

```bash
npm test && npm run test:browser && claude plugin validate --strict .
```

```bash
git add -A && git commit -m "Release 1.1.0" && git tag -a v1.1.0 -m "TV App Skills 1.1.0"
```

```bash
git push origin main v1.1.0
```

```bash
gh release create v1.1.0 --title "TV App Skills 1.1.0" --notes-file docs/releases/v1.1.0.md
```

Never move a tag that is already published. Publish a new patch version instead.
