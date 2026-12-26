---
name: store-checklist
description: Use when packaging, signing, submitting, updating or fixing a rejected Samsung Tizen TV or LG webOS TV app - Samsung TV Seller Office, LG Seller Lounge, config.xml, appinfo.json, .wgt, .ipk, author or distributor certificate, privileges, icons and screenshots, UI description, UX scenario, self-checklist, test account, privacy policy, certification defect, install error 118 or 205, version number, phased rollout, or release planning.
license: MIT
compatibility: Samsung Apps TV Seller Office and LG Seller Lounge processes as documented in December 2026. Not affiliated with either company.
metadata:
  author: Prahalad Singh Ranawat
  version: "1.0.0"
  last-verified: "2026-12-26"
---

# Store checklist

**The vendor's documentation is the authority.** Store rules change without notice. Use this skill to prepare and to find gaps. Before the submission, open the
linked pages and the forms in the seller portal and compare them. Tell the user when a rule could not be checked again.

Never state that an app "will pass". You can only report what was checked and what was not.

## Facts that are easy to get wrong

| Fact | Source |
|---|---|
| Samsung: a **Public** seller can launch only in the **United States**. Other countries need Partner status, which takes a request and an approval. | [Seller Office][s-info] |
| Samsung: an update must be signed with the **same author certificate** as the previous version. A lost certificate means the app cannot be updated. | [Launch checklist][s-launch] |
| Samsung: at least one test account **per model group**, with access to everything and without a device limit. | [Seller Office][s-info] |
| Samsung: a changed package needs a higher version. The title in `config.xml` must equal the title of the default language in Seller Office. | [Launch checklist][s-launch] |
| Samsung: packages with partner or platform privileges you do not have fail in the automatic pre-test. | [Launch checklist][s-launch] |
| Samsung: apps for the EU (except Bulgaria) need a declaration of conformity for the European Accessibility Act, and a company registration number for the DSA. | [Seller Office][s-info] |
| LG: **the self-checklist is mandatory.** Missing or thin answers lead to rejection without a test. A wrong "N/A" does too. | [LG checklist][l-check] |
| LG: from **webOS TV 27** every app needs `"requiredACG"` in `appinfo.json`, also apps without Luna calls (`[]`). Seller Lounge rejects the upload without it. webOS TV 26 already enforces the list if it is there. | [ACG guide][l-acg] |
| LG: the app ID can never be changed after the first submission. | [appinfo.json][l-appinfo] |
| LG: Back on the first page must lead to the Home screen on webOS TV 23 to 25. | [LG checklist][l-check] |
| LG: every change needs a new approval, also a small one. | [LG approval][l-appr] |

## Work through a submission

1. **Collect the facts:** platforms, model years, countries, seller type, login, payments, advertising, age rating, DRM, hosted or packaged. Ask for what is missing.
2. **Read the manifests** in the project and check them against [references/packaging-and-signing.md](references/packaging-and-signing.md).
3. **Check the code** with the list below. Report file and line for each finding.
4. **Go through the platform list:** [references/samsung.md](references/samsung.md) or [references/lg.md](references/lg.md).
5. **Give the user the manual tests** from [references/test-cases.md](references/test-cases.md). They need a real TV.
6. **Report in three groups:** passed with evidence, failed, not checked and why.

## Checks in the code

| Check | Search for |
|---|---|
| Back works on every page and in every dialog | `10009`, `461`, handler for the first page |
| Samsung: Exit key is not registered | `registerKey('Exit')` |
| Playback stops or is suspended when hidden | `visibilitychange`, `suspend`, `restore` |
| Network loss shows a message | `addNetworkStateChangeListener`, `offline`, connection manager |
| Samsung: screen saver off only during playback | `setScreenSaver` |
| Every used API has its privilege, and no privilege is unused | `tizen.`, `webapis.`, `<tizen:privilege` |
| LG: each `luna://` call has its group in `requiredACG` | `luna://`, `webOS.service.request` |
| No secrets in the package | `password`, `passwd`, `token`, `BEGIN RSA PRIVATE KEY`, `.p12`, `.pem` |
| No test servers, debug panels or `console.log` of user data | `staging`, `localhost`, `debugger` |
| Only `https` addresses | `http://` outside of privilege and namespace names |

LG scans packages for variables such as `password`, `credential` or `token` with a literal value, and for files with such names. Rename harmless ones, for example a
translation key called `password`.

## Timeline

Do not promise a date. Plan backwards from the launch and leave time for at least one rejected round. Partner approval, age ratings and accessibility documents can take
longer than the technical work, so start with them. Samsung's rollout of an update happens in steps, described in [references/samsung.md](references/samsung.md).

## Rules

| ID | Rule |
|---|---|
| TVS-ST-001 | The author certificate and its password are stored in two safe places outside the repository. |
| TVS-ST-002 | Every upload has a higher version than the one before. |
| TVS-ST-003 | The app declares exactly the privileges it uses. |
| TVS-ST-004 | The package contains no secrets, source maps, tests or certificates. |
| TVS-ST-005 | Icons, screenshots and texts show the submitted version. |
| TVS-ST-006 | Test accounts work from the tester's country and stay valid for the whole review. |
| TVS-ST-007 | The submitted file is the tested file. Do not build again after the test. |
| TVS-ST-008 | A privacy policy exists if the app collects personal data, and it describes what the app really does. |

## References

- [references/samsung.md](references/samsung.md) - Seller Office, images, countries, statuses, rejected apps, updates
- [references/lg.md](references/lg.md) - Seller Lounge, documents, UX rules, updates
- [references/packaging-and-signing.md](references/packaging-and-signing.md) - manifests, certificates, commands, install errors
- [references/test-cases.md](references/test-cases.md) - manual test list for a real TV

[s-info]: https://developer.samsung.com/tv-seller-office/guides/applications/entering-application-information.html
[s-launch]: https://developer.samsung.com/tv-seller-office/checklists-for-distribution/launch-checklist.html
[l-check]: https://webostv.developer.lge.com/distribute/app-self-checklist
[l-appr]: https://webostv.developer.lge.com/distribute/app-approval-process
[l-acg]: https://webostv.developer.lge.com/develop/guides/acg-guide
[l-appinfo]: https://webostv.developer.lge.com/develop/references/appinfo-json
