# Adding a skill

A new skill needs a problem that agents solve badly today. A topic alone is not enough.

1. **Write the tasks first.** Create two or three folders in `evals/` with a realistic request and graders. Look at the existing ones.
2. **Measure without the skill.**
   ```bash
   claude plugin eval . --case my-case --runs 2 --no-publish
   ```
   If the model already solves the task, you do not need the skill. Keep a note of what was wrong.
3. **Copy the template** `templates/skill/SKILL.md` to `skills/<name>/SKILL.md`. Write what corrects the mistakes you saw. Use official sources for each fact about a platform.
4. **Put code into `assets/`**, ES5, with a unit test that failed before the code existed.
5. **Link it for other agents:**
   ```bash
   ln -s ../../skills/<name> .agents/skills/<name>
   ```
6. **Choose a rule prefix**, two letters, and add it to [ARCHITECTURE.md](ARCHITECTURE.md) and `tests/repo/skills.test.js`.
7. **Measure again.** The skill must be chosen for its tasks and not for others.
8. Run `npm test`, `npm run test:browser` and `claude plugin validate --strict .`.
9. Add a line to the README and the changelog.

## Style

- Say what to do. Add a reason if it is not obvious.
- Name platform and version: "webOS TV 3.0 and later", not "newer TVs".
- If the documentation and your experience differ, write both and mark your part.
- If something was not tested, say so.
- No text or code copied from vendor documentation or SDKs. No customer code.
- Short sentences. Many readers do not speak English as their first language.

## What belongs in a skill

| Yes | No |
|---|---|
| "AVPlay allows no call during a seek" | how promises work |
| limits of versions, with source | general advice such as "write clean code" |
| code that is hard to get right | wrappers with one line |
| what to do when something cannot be tested | marketing |
