# LG Seller Lounge

Last verified: 2026-12-26. Some forms are visible only after signing in to Seller Lounge. They could not be checked for this document.

## What you submit

- [ ] IPK file, with `requiredACG` in `appinfo.json`
- [ ] Icons: 80 x 80 (`icon`) and 130 x 130 (`largeIcon`) in the package, 400 x 400 for the store
- [ ] Screenshots of the real app, as described in the form
- [ ] UX scenario document (LG's template)
- [ ] Self-checklist (LG's template), filled in with real test results
- [ ] Description, category, countries, age rating, support contact, privacy policy
- [ ] Test account, if there is a login

## The three stages

1. **Submission.** You upload everything.
2. **Testing.** Pretest of the information, function test, content test.
3. **Approval.** The app appears in the store.

A change after approval goes through the same stages. An app that is changed without approval can be removed.

## Self-checklist

- Answer each point with what you tested and on which TV.
- Use "N/A" only when the app does not have the function at all, and write why.
- LG updates the template. Download it again for each submission.

### Mandatory for the user interface

- Every selectable element works with the four arrows, OK and Back.
- Every selectable element also works with the pointer of the Magic Remote.
- Every selectable element shows clearly that it is selected.
- Back on the first page opens the Home screen on webOS TV 23, 24 and 25. For other versions see the back button guide.

### Recommended

- Design for 1920 x 1080. Buttons at least 75 x 75 pixels, text at least 20 pixels.
- Show progress while content loads. No empty black page.
- The wheel moves lists in the usual direction.
- Playback can be controlled on screen: many LG remotes have no play or pause key.
- One key for play and pause switches between both.

### Content

LG checks for sexual content, violence, discrimination, drugs, gambling and insults to nations or religions.

### Privacy and secrets

LG looks for passwords, private keys, credentials and tokens in the source code and in file names. Load them from your server after login.

## UX scenario

Describe for each page: purpose, how to reach it, what each key does, what the tester should see. Include login, playback, purchase, error messages, Back on the first page
and leaving the app.

## Updates

- The version in `appinfo.json` has three numbers without leading zeros and must be higher than the last one.
- The ID stays the same for ever.
- Test the installation over the old version, not only a new installation.

## Developer Mode is not the store

A Developer Mode session ends after some time, and the TV then removes the apps. Extend it in the Developer Mode app. This has nothing to do with the published app.

## Sources

- https://webostv.developer.lge.com/distribute/app-approval-process
- https://webostv.developer.lge.com/distribute/app-self-checklist
- https://webostv.developer.lge.com/distribute/app-ecosystem
- https://webostv.developer.lge.com/develop/references/appinfo-json
- https://webostv.developer.lge.com/develop/guides/back-button
- https://webostv.developer.lge.com/develop/getting-started/developer-mode-app
