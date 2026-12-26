# Manual tests on a real TV

Last verified: 2026-12-26. Written for this project from the topics of both vendors' checklists. It does not replace them:
[Samsung development checklist](https://developer.samsung.com/smarttv/develop/development-checklist/common.html),
[LG self-checklist](https://webostv.developer.lge.com/distribute/app-self-checklist).

Run it on the oldest and the newest supported model. Write down model, firmware, app version, result.

## Start and end

- [ ] The first page appears within 10 seconds of the click on the icon (Samsung limit), also after switching the TV off completely
- [ ] A loading sign is visible during the start
- [ ] Back on the first page: Samsung shows your question about leaving; LG shows what the back button guide says for that version
- [ ] "Yes" closes the app, "No" keeps the page and the focus
- [ ] Samsung: a long press on Back and the Exit key leave the app without a dialog
- [ ] Start, leave and start again ten times
- [ ] Remove the app and install it again: no old login or data (Samsung)

## Remote

- [ ] Every element can be reached with the arrows, and the focus is always visible
- [ ] Back from every page and dialog leads one step up
- [ ] After Back, the focus is on the element that was used before
- [ ] Holding an arrow for five seconds: no jump, no lost focus, no delay after release
- [ ] Fast, random keys for a minute: no error
- [ ] LG: everything works with the pointer and the wheel; switching between pointer and arrows does not lose the focus
- [ ] Keys without a function do nothing

## Text and login

- [ ] The keyboard opens, "Done" and "Cancel" work, Back closes the keyboard first
- [ ] Wrong password, empty fields and an expired session show clear messages
- [ ] Login continues after a restart of the TV, logout removes all data of the user

## Playback

- [ ] Start, pause, resume, seek, end, next episode
- [ ] Time, title and controls are correct and disappear by themselves
- [ ] Subtitles and audio languages can be changed and are in time with the picture
- [ ] No screen saver during playback; it appears during a long pause
- [ ] Picture has the right shape, also for 4:3 and 21:9
- [ ] Protected content plays on each supported year
- [ ] An error shows a message and a way back

## Interruptions

- [ ] Home, another app, back again: playback continues or the app is in a sensible state
- [ ] The same after one hour
- [ ] Change of source (HDMI) and back
- [ ] TV off and on during playback
- [ ] Volume, mute, voice assistant and settings menu above the app

## Network

- [ ] Start without network: message with "Try again", and it works after reconnecting
- [ ] Remove the network on each page and during playback: message, no black screen
- [ ] Slow network (1 Mbit/s): loading signs, no wrong order of results

## Content and legal

- [ ] Texts are complete in every language, nothing is cut
- [ ] Privacy policy and terms can be opened in the app
- [ ] Parental control cannot be bypassed with Back or a deep link
- [ ] Prices and trial conditions are correct for the country
- [ ] No test data, no debug panel

## Accessibility

- [ ] Samsung Voice Guide or LG Audio Guidance reads the focused element
- [ ] The focus is visible without relying on colour alone
- [ ] Text can be read from three metres

## Long run

- [ ] Eight hours of playback with changes of content
- [ ] 50 times: details page, player, back. No slowdown
