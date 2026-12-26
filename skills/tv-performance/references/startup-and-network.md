# Start-up and network

Last verified: 2026-12-26.

## Budget

Samsung's certification limit is 10 seconds from the click on the icon to the first page, with 5 seconds as the ideal. Measure on the oldest supported TV with normal
Wi-Fi, after switching the TV off completely.

| Phase | Target | How |
|---|---|---|
| Package to first pixel | under 2 s | splash markup and its CSS inside `index.html`, no framework needed |
| Script load and parse | under 2 s | one small first bundle; player, search and settings later |
| Data for the first screen | under 1.5 s | one request instead of a chain |
| First rail visible and focused | rest | only the visible cards |

The targets are guidance. Only the 10 seconds are a rule.

## Shorten the chain

Slow: configuration, then login, then profile, then menu, then rails, then images. Each step waits for the previous one.

- Start the first request in an inline script in `<head>`, before the framework loads.
- Combine configuration, session and first rails in one endpoint of your backend.
- Show the last known home page from `localStorage` at once, then update it. Check that a user is still signed in before you show personal data.
- Ask for permissions, device data and analytics after the first screen.

```html
<script>
window.homeRequest = { done: false, callbacks: [] };
(function () {
  var xhr = new XMLHttpRequest();
  xhr.open('GET', 'https://api.example.com/tv/home', true);
  xhr.timeout = 10000;
  xhr.onloadend = function () {
    window.homeRequest.done = true;
    window.homeRequest.text = xhr.status === 200 ? xhr.responseText : null;
    window.homeRequest.callbacks.forEach(function (callback) { callback(window.homeRequest.text); });
  };
  xhr.send();
})();
</script>
```

## Scripts

- Parsing is slow on TVs. 1 MB of JavaScript can take seconds on a TV from 2016. Remove unused libraries first: date libraries, icon sets, complete utility
  libraries.
- Load the player code when a details page opens, not at start.
- Keep static files in the package. Local files need no connection. A hosted app needs correct cache headers with file names that contain a hash.
- Source maps do not belong in the package.

## Prelaunch (Samsung)

Samsung can start frequently used apps in the background with
`<tizen:metadata key="http://samsung.com/tv/metadata/prelaunch.support" value="true"/>`. During prelaunch `document.hidden` is `true`: do not play video or sound, do not
count a visit, and wait for `visibilitychange`.

## Images and requests in use

- At most 4 to 6 parallel image downloads. More make the visible images later.
- The focused row first. `image-loader.js` starts the newest request first.
- Abort requests of closed pages.
- Send analytics in groups, when nothing else happens.
- Give every request a timeout. `http-client.js` in the legacy-tv-support skill has one.

## Offline and slow networks

- Show a message with "Try again" when the start fails. An endless loading animation fails certification tests on network loss.
- Check the connection again on `visibilitychange`. The network may have changed while the app was hidden.

## Sources

- https://developer.samsung.com/smarttv/develop/guides/application-performance-improvement/launch-time-optimization.html
- https://developer.samsung.com/smarttv/develop/development-checklist/mandatory-features.html
- https://developer.samsung.com/smarttv/develop/guides/fundamentals/checking-network-status.html
- https://developer.samsung.com/smarttv/develop/guides/fundamentals/multitasking.html
