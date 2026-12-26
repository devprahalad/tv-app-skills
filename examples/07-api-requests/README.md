# API requests

Module: [http-client.js](../../skills/legacy-tv-support/assets/http-client.js)

## Problem

A request without a time limit leaves a loading animation on the screen for ever. When the token expires, ten requests ask for a new one at the same time.

## Implementation

```js
var http = TVSkills.createHttpClient({
  getToken: function () { return session.accessToken; },
  refreshToken: function (done) {
    renewSession(function (error, token) { session.accessToken = token; done(error); });
  }
});

var request = http.request({ url: 'https://api.example.com/home', timeoutMs: 10000 }, function (error, response) {
  if (!error) { renderHome(response.data); return; }
  switch (error.type) {
    case 'network': showRetry('No connection'); break;
    case 'timeout': showRetry('The server does not answer'); break;
    case 'auth': openLogin(); break;
    default: showRetry('Something went wrong (' + (error.status || error.type) + ')');
  }
});

// When the user leaves the page before the answer arrives:
function leavePage() { request.abort(); }
```

## Explanation

- `XMLHttpRequest` exists on every TV. `fetch` is missing on Samsung 2015 and 2016 and on LG up to webOS TV 3.x.
- Requests that change nothing (GET) are repeated after network errors and 5xx answers, with growing delays. POST is not, because an order could be placed twice.
- After a 401, one single refresh runs. All other requests wait for it and then continue with the new token.
- After `abort()` the callback is not called, so a closed page is never drawn again.

## Platform compatibility

| Platform | Notes |
|---|---|
| Samsung Tizen TV | 2.3 and later. Add the server to `<access>` in `config.xml` and use the privilege `internet` |
| LG webOS TV | 1.x and later |
| TLS | TLS 1.2 on all. Samsung before 2017 has no SNI: [runtime-detection.md](../../skills/legacy-tv-support/references/runtime-detection.md) |

## Common mistakes

- No timeout. On a TV with weak Wi-Fi, requests can stay open for minutes.
- Storing tokens or API keys in the source code. The package can be opened by anyone.
- Repeating POST automatically.
- Showing the user the text of an exception.

## Testing

1. Remove the network during a request.
2. Let the server wait for 30 seconds.
3. Answer with 401 to several parallel requests: exactly one refresh.
4. Leave the page during a request.

## Verification status

Module: unit tests with a simulated `XMLHttpRequest`. Not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://developer.samsung.com/smarttv/develop/faq/networking-and-connectivity.html
- https://developer.samsung.com/smarttv/develop/faq/security.html
- https://webostv.developer.lge.com/develop/specifications/tls
