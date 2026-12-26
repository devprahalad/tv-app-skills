# Samsung Apps TV Seller Office

Last verified: 2026-12-26.

## Before the first upload

- [ ] Seller account and, if a team works on the app, a seller group
- [ ] Partner status, if you want to launch outside the United States, host the app on a server or use partner APIs. The request needs the address of a Samsung Content Manager; ask for it through 1:1 Q&A
- [ ] Author certificate created and backed up
- [ ] Application title that is not used by another app
- [ ] Privacy policy URL, support address
- [ ] Test accounts

## Images

| Image | Size | Format | Limit |
|---|---|---|---|
| Icon, logo layer | 1920 x 1080 | PNG with transparency | 300 KB |
| Icon, background layer | 1920 x 1080 | PNG or JPG | 300 KB |
| Icon | 512 x 423 | PNG | 300 KB |
| Background of the detail page | 1920 x 1080 | JPG | 2 MB |
| Four screenshots | 1920 x 1080 | JPG | 500 KB each |

With in-app purchases, one screenshot must show the price: use number 4. Number 3 is not visible on some models. Do not show content you have no rights for.

## App UI description

A PowerPoint file based on Samsung's template. Testers use it to understand the app, so an incomplete one delays the review. It should contain:

- structure of the app and all pages with screenshots
- what each remote key does on each page
- how to reach login, purchase, playback, settings and parental control
- behaviour that depends on country, account or model
- changes since the last version

## Countries and legal documents

| Region or case | Needed |
|---|---|
| Outside the United States | Partner seller |
| EU | company registration number (Digital Services Act) |
| EU except Bulgaria | declaration of conformity, European Accessibility Act |
| Korea, Brazil | rating certificate for the content; adult content has further limits |
| United States | captions and spoken interface as required by the FCC, if the rules apply to you |
| All | age rating questionnaire |

This is not legal advice. Ask a lawyer whether a law applies to your service.

## Test accounts

- At least one per model group, all with full access and enough credit
- No limit on devices or simultaneous streams
- Services limited to one country: allow the testers' addresses, or describe with Samsung how they can test
- No two-factor login through a phone the tester does not have

## Statuses

| Status | Meaning |
|---|---|
| Submitted | waiting |
| Testing | being tested |
| Rejected | formal problem: information, documents, package |
| Fail | tested, defects found |
| Waiting Launch | passed, waiting for its date |
| Dropped | withdrawn |

## After a defect report

1. Read the severity. Defects of class A and critical ones stop the release.
2. Repeat it on the same model group and firmware. Watch the video of the tester, if there is one.
3. Fix it, and look for the same cause on other pages.
4. Test the complete list again, not only the fix.
5. If you cannot repeat it, or it is intended behaviour, answer with facts: model, firmware, steps, video.
6. A version that was rejected or failed can be submitted again with the same number. A released version cannot.

Common defects: Back closes the app without question on the first page, a page that cannot be left with Back, black screen after losing the network, playback does not continue
after returning from another app, screen saver during playback or none during pause, focus disappears after a dialog, launch over 10 seconds.

## Updates

- Higher version, same author certificate, same Tizen ID.
- `required_version` decides which TVs can receive the package. If you raise it, older TVs keep the old version.
- An update can be optional or mandatory. Use mandatory only when the old version cannot work any more.
- Phased rollout: 3 %, after two weeks 10 %, after another week 100 %. You can hold it or ask for 100 % earlier. It is not used for the first release or for model groups up to 2020.
- Your backend must support the old and the new version for weeks.
- Watch crash and playback errors by version during the 3 % step.

## Sources

- https://developer.samsung.com/tv-seller-office/application-publication-process.html
- https://developer.samsung.com/tv-seller-office/checklists-for-distribution/launch-checklist.html
- https://developer.samsung.com/tv-seller-office/checklists-for-distribution/application-ui-description.html
- https://developer.samsung.com/tv-seller-office/checklists-for-distribution/age-rating.html
- https://developer.samsung.com/tv-seller-office/guides/applications/entering-application-information.html
- https://developer.samsung.com/tv-seller-office/guides/applications/distributing-application.html
- https://developer.samsung.com/tv-seller-office/guides/applications/resolving-defect.html
- https://developer.samsung.com/tv-seller-office/guides/membership/becoming-partner.html
- https://developer.samsung.com/tv-seller-office/faq/application-update.html
